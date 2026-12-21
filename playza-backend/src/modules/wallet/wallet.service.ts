import { supabaseAdmin } from '../../config/supabase'
import crypto from 'crypto'
import { emailAdminsNewWithdrawal } from '../../lib/withdrawalEmails'

const PAYSTACK_BASE = 'https://api.paystack.co'

function getPaystackSecret(): string {
  const key = process.env.PAYSTACK_SECRET_KEY
  if (!key) throw new Error('Payment gateway is not configured')
  return key
}

interface PaystackResponse {
  status: boolean
  message: string
  data: any
}

async function paystackRequest(url: string, options: RequestInit = {}): Promise<PaystackResponse> {
  const response = await fetch(url, {
    ...options,
    headers: {
      Authorization: `Bearer ${getPaystackSecret()}`,
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
  })
  const result = await response.json() as PaystackResponse
  return result
}

export async function getWallet(userId: string) {
  const { data, error } = await supabaseAdmin
    .from('wallets')
    .select('balance, total_deposited, total_withdrawn')
    .eq('user_id', userId)
    .single()

  if (error) throw error
  return data
}

// ─── Deposits ────────────────────────────────────────────────────────────────
// Flow: initializeDeposit → user pays on Paystack's hosted page → Paystack
// redirects to /wallet/deposit/callback AND sends a charge.success webhook.
// Both paths call verifyDeposit(), which is idempotent: the wallet is credited
// exactly once no matter which arrives first (or if both do).

export const MIN_DEPOSIT = 100

// Keep in sync with the fee shown in playza-frontend/src/pages/Deposit.tsx
export function calculateDepositFee(amount: number): number {
  return Math.max(50, Math.ceil(amount * 0.015))
}

const PAYMENT_CHANNELS: Record<string, string[]> = {
  card: ['card'],
  transfer: ['bank_transfer', 'bank'],
}

// FRONTEND_URL is a comma-separated allow-list of sites. Send the customer back to
// the site they started from (if it's on the list), otherwise the first entry.
function resolveFrontendUrl(requestOrigin?: string): string {
  const allowed = (process.env.FRONTEND_URL || '')
    .split(',')
    .map((u) => u.trim().replace(/\/+$/, ''))
    .filter(Boolean)
  const origin = requestOrigin?.replace(/\/+$/, '')
  if (origin && allowed.includes(origin)) return origin
  if (!allowed[0]) throw new Error('FRONTEND_URL is not configured on the server')
  return allowed[0]
}

export async function initializeDeposit(
  userId: string,
  amount: number,
  email: string,
  method?: string,
  requestOrigin?: string
) {
  amount = Number(amount)
  if (!Number.isInteger(amount) || amount < MIN_DEPOSIT) {
    throw new Error(`Minimum deposit is ₦${MIN_DEPOSIT}`)
  }

  const frontendUrl = resolveFrontendUrl(requestOrigin) // fail early, before any DB write
  const fee = calculateDepositFee(amount)
  const chargeTotal = amount + fee
  const reference = `PLZ-DEP-${Date.now()}-${crypto.randomBytes(4).toString('hex').toUpperCase()}`

  // `amount` is what lands in the wallet; the fee is only charged at the gateway.
  const { error: insertError } = await supabaseAdmin.from('transactions').insert({
    user_id: userId,
    type: 'deposit',
    amount,
    status: 'pending',
    reference,
    meta: { fee, charge_total: chargeTotal, currency: 'NGN', method: method ?? null },
  })
  if (insertError) {
    console.error('[deposit] could not insert pending transaction:', insertError)
    throw new Error('Could not start deposit, please try again')
  }

  const channels = method ? PAYMENT_CHANNELS[method] : undefined

  const result = await paystackRequest(`${PAYSTACK_BASE}/transaction/initialize`, {
    method: 'POST',
    body: JSON.stringify({
      email,
      amount: chargeTotal * 100, // kobo
      reference,
      currency: 'NGN',
      ...(channels ? { channels } : {}),
      metadata: { user_id: userId, credit_amount: amount, fee },
      callback_url: `${frontendUrl}/wallet/deposit/callback`,
    }),
  })

  if (!result.status) {
    console.error('[deposit] Paystack rejected initialize:', result.message)
    await supabaseAdmin
      .from('transactions')
      .update({ status: 'failed' })
      .eq('reference', reference)
      .eq('status', 'pending')
    throw new Error(result.message || 'Could not start payment')
  }

  return {
    authorization_url: result.data.authorization_url as string,
    reference,
    amount,
    fee,
    total: chargeTotal,
  }
}

export type DepositStatus = 'successful' | 'pending' | 'failed'

/**
 * Confirms a deposit with Paystack and credits the wallet (once).
 * @param userId pass for user-initiated checks so people can only verify their
 *               own deposits; omit for the webhook.
 */
export async function verifyDeposit(
  reference: string,
  userId?: string
): Promise<{ status: DepositStatus; amount?: number }> {
  const { data: txn } = await supabaseAdmin
    .from('transactions')
    .select('id, user_id, type, status, amount, meta')
    .eq('reference', reference)
    .maybeSingle()

  if (!txn || txn.type !== 'deposit' || (userId && txn.user_id !== userId)) {
    throw new Error('Transaction not found')
  }
  if (txn.status === 'successful') return { status: 'successful', amount: Number(txn.amount) }

  const result = await paystackRequest(
    `${PAYSTACK_BASE}/transaction/verify/${encodeURIComponent(reference)}`
  )
  if (!result.status) throw new Error(result.message || 'Could not verify payment')

  const gatewayStatus = result.data?.status as string | undefined

  if (gatewayStatus === 'success') {
    // Never trust the client: confirm what was actually paid matches what we asked for.
    const expectedKobo = Math.round(Number((txn.meta as any)?.charge_total) * 100)
    if (result.data.currency !== 'NGN' || result.data.amount < expectedKobo) {
      console.error('[paystack] amount/currency mismatch', {
        reference,
        paid: result.data.amount,
        expectedKobo,
        currency: result.data.currency,
      })
      throw new Error('Payment amount mismatch, please contact support')
    }

    const { data, error } = await supabaseAdmin.rpc('complete_deposit', { p_reference: reference })
    if (error) {
      console.error('[paystack] complete_deposit failed', reference, error)
      throw new Error('Could not credit wallet, please contact support')
    }
    return { status: 'successful', amount: Number(data?.amount ?? txn.amount) }
  }

  if (gatewayStatus === 'failed') {
    await supabaseAdmin
      .from('transactions')
      .update({ status: 'failed' })
      .eq('reference', reference)
      .eq('status', 'pending')
    return { status: 'failed' }
  }

  // ongoing / pending / processing / abandoned / queued — may still complete (e.g. bank transfer)
  return { status: 'pending' }
}

export class WebhookSignatureError extends Error {}

export async function paystackWebhook(rawBody: Buffer, signature: string | undefined) {
  // The signature is an HMAC of the *exact bytes* Paystack sent, so it must be
  // computed on the raw body, not on re-serialised JSON.
  const expected = crypto.createHmac('sha512', getPaystackSecret()).update(rawBody).digest('hex')
  const given = Buffer.from(signature ?? '', 'utf8')
  const wanted = Buffer.from(expected, 'utf8')
  if (given.length !== wanted.length || !crypto.timingSafeEqual(given, wanted)) {
    throw new WebhookSignatureError('Invalid signature')
  }

  const event = JSON.parse(rawBody.toString('utf8'))
  const reference: string | undefined = event?.data?.reference

  if (event?.event === 'charge.success' && reference?.startsWith('PLZ-DEP-')) {
    await verifyDeposit(reference)
  }

  return { received: true }
}

export const MIN_WITHDRAWAL = 500

/**
 * Manual withdrawal: the money leaves the wallet now, the request is recorded as
 * "pending" with the player's saved bank details, and the admins are emailed to
 * pay it by hand (see modules/admin/withdrawals.routes.ts).
 * Bank details are loaded from the database, never trusted from the browser.
 */
export async function requestWithdrawal(userId: string, amount: number, bankAccountId: string) {
  amount = Number(amount)
  if (!Number.isFinite(amount) || Math.round(amount * 100) !== amount * 100 || amount < MIN_WITHDRAWAL) {
    throw new Error(`Minimum withdrawal is ₦${MIN_WITHDRAWAL}`)
  }

  const { data: account } = await supabaseAdmin
    .from('bank_accounts')
    .select('bank_name, bank_code, account_number, account_name')
    .eq('id', bankAccountId)
    .eq('user_id', userId)
    .maybeSingle()
  if (!account) throw new Error('Please choose a valid bank account')

  const reference = `PLZ-WIT-${Date.now()}-${crypto.randomBytes(4).toString('hex').toUpperCase()}`

  const { data, error } = await supabaseAdmin.rpc('request_withdrawal', {
    p_user_id: userId,
    p_amount: amount,
    p_reference: reference,
    p_bank_name: account.bank_name,
    p_bank_code: account.bank_code,
    p_account_number: account.account_number,
    p_account_name: account.account_name,
  })
  if (error) {
    console.error('[withdrawal] request_withdrawal failed:', error)
    throw new Error('Could not submit your withdrawal, please try again')
  }
  if (data?.result === 'insufficient') throw new Error('Insufficient balance')
  if (data?.result !== 'ok') throw new Error('Could not submit your withdrawal, please try again')

  // Tell the admins. Fire-and-forget: an email problem must never fail the request.
  void emailAdminsNewWithdrawal(userId, {
    reference,
    amount,
    bank_name: account.bank_name,
    account_number: account.account_number,
    account_name: account.account_name,
  })

  return {
    message: 'Withdrawal request submitted. You will be paid within 24 hours.',
    reference,
  }
}

export async function getTransactionHistory(userId: string, page = 1, limit = 20) {
  const from = (page - 1) * limit
  const to = from + limit - 1

  const { data, error, count } = await supabaseAdmin
    .from('transactions')
    .select('id, type, amount, status, reference, meta, created_at', { count: 'exact' })
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
    .range(from, to)

  if (error) throw error

  return {
    transactions: data,
    total: count ?? 0,
    page,
    limit,
    total_pages: Math.ceil((count ?? 0) / limit),
  }
}

export async function verifyBankAccount(accountNumber: string, bankCode: string) {
  const result = await paystackRequest(
    `${PAYSTACK_BASE}/bank/resolve?account_number=${encodeURIComponent(accountNumber)}&bank_code=${encodeURIComponent(bankCode)}`
  )
  if (!result.status) throw new Error('Could not verify account')
  return {
    account_name: result.data.account_name,
    account_number: result.data.account_number,
  }
}

export async function getBankList() {
  const result = await paystackRequest(`${PAYSTACK_BASE}/bank?country=nigeria`)
  if (!result.status) throw new Error('Could not fetch banks')
  return (result.data as any[]).map((b) => ({ name: b.name, code: b.code }))
}

export async function deductBalance(userId: string, amount: number, description: string) {
  if (amount <= 0) throw new Error('Deduction amount must be positive')

  const { data: wallet } = await supabaseAdmin
    .from('wallets')
    .select('balance')
    .eq('user_id', userId)
    .single()

  if (!wallet || wallet.balance < amount) throw new Error('Insufficient balance')

  const reference = `PLZ-PURCHASE-${Date.now()}-${crypto.randomBytes(4).toString('hex').toUpperCase()}`

  await supabaseAdmin.from('transactions').insert({
    user_id: userId,
    type: 'purchase', // Matches power-ups, bundles, etc.
    amount,
    status: 'successful',
    reference,
    meta: { description },
  })

  await supabaseAdmin.rpc('decrement_wallet_balance', {
    p_user_id: userId,
    p_amount: amount,
  })

  // Record post_balance for tracing
  const { data: updatedWallet } = await supabaseAdmin.from('wallets').select('balance').eq('user_id', userId).single();
  await supabaseAdmin
    .from('transactions')
    .update({ meta: { description, post_balance: updatedWallet?.balance || 0 } })
    .eq('reference', reference);

  return { message: 'Deduction successful', reference }
}