import { supabaseAdmin } from '../config/supabase'
import { esc, sendMail } from './mailer'

const naira = (n: number) => `₦${Number(n).toLocaleString('en-NG', { maximumFractionDigits: 2 })}`

function shell(title: string, body: string) {
  return `
  <div style="font-family:-apple-system,Segoe UI,Helvetica,Arial,sans-serif;max-width:520px;margin:auto;background:#ffffff;color:#1a1a1a;">
    <div style="padding:24px 24px 4px;"><p style="margin:0;font-size:12px;font-weight:700;color:#888;">Playza</p></div>
    <div style="padding:8px 24px 20px;">
      <h2 style="margin:0 0 12px;font-size:18px;">${title}</h2>
      ${body}
    </div>
    <div style="padding:14px 24px;border-top:1px solid rgba(0,0,0,0.06);">
      <p style="margin:0;font-size:11px;color:#999;">Playza Games</p>
    </div>
  </div>`
}

function adminRecipients(): string[] {
  return (process.env.ADMIN_NOTIFY_EMAIL || '')
    .split(',')
    .map((e) => e.trim())
    .filter(Boolean)
}

async function getUser(userId: string) {
  const { data } = await supabaseAdmin
    .from('users')
    .select('username, email, first_name, last_name')
    .eq('id', userId)
    .maybeSingle()
  return data
}

interface WithdrawalInfo {
  reference: string
  amount: number
  bank_name: string
  account_number: string
  account_name: string
}

/** → admin team: a player just requested a withdrawal. */
export async function emailAdminsNewWithdrawal(userId: string, w: WithdrawalInfo) {
  const to = adminRecipients()
  if (to.length === 0) {
    console.warn('[withdrawal] ADMIN_NOTIFY_EMAIL is not set — no admin email sent for', w.reference)
    return
  }
  const user = await getUser(userId)
  const adminUrl = (process.env.ADMIN_URL || 'https://admin.playza.games').replace(/\/+$/, '')
  const row = (k: string, v: string) =>
    `<tr><td style="padding:6px 12px 6px 0;color:#666;font-size:13px;">${k}</td><td style="padding:6px 0;font-size:14px;font-weight:600;">${v}</td></tr>`

  await sendMail(
    to,
    `New withdrawal request: ${naira(w.amount)} from ${user?.username ?? 'a player'}`,
    shell(
      'New withdrawal request',
      `<p style="margin:0 0 12px;font-size:14px;">A player is waiting to be paid. Please process it within 24 hours.</p>
       <table style="border-collapse:collapse;">
         ${row('Amount', esc(naira(w.amount)))}
         ${row('Bank', esc(w.bank_name))}
         ${row('Account number', esc(w.account_number))}
         ${row('Account name', esc(w.account_name))}
         ${row('Player', esc(user?.username ?? ''))}
         ${row('Player email', esc(user?.email ?? ''))}
         ${row('Reference', esc(w.reference))}
       </table>
       <p style="margin:18px 0 0;font-size:14px;"><a href="${adminUrl}/withdrawals" style="color:#2563eb;font-weight:700;">Open withdrawals in admin →</a></p>
       <p style="margin:12px 0 0;font-size:12px;color:#888;">After you send the money, click “Mark as paid” so the player is notified.</p>`
    )
  )
}

/** → player: their money has been sent. */
export async function emailUserWithdrawalPaid(userId: string, w: WithdrawalInfo) {
  const user = await getUser(userId)
  if (!user?.email) return
  await sendMail(
    user.email,
    `Your Playza withdrawal of ${naira(w.amount)} has been paid`,
    shell(
      'Your withdrawal has been paid ✅',
      `<p style="margin:0 0 12px;font-size:14px;">Hi ${esc(user.username)}, we have sent <b>${esc(naira(w.amount))}</b> to your bank account:</p>
       <p style="margin:0 0 12px;font-size:14px;">${esc(w.bank_name)}<br>${esc(w.account_number)} · ${esc(w.account_name)}</p>
       <p style="margin:0 0 12px;font-size:14px;">Bank transfers are usually instant but can take a little while to show. If you don't see it after a few hours, reply to this email with reference <b>${esc(w.reference)}</b>.</p>
       <p style="margin:0;font-size:14px;">Thanks for playing on Playza!</p>`
    )
  )
}

/** → player: withdrawal rejected and refunded. */
export async function emailUserWithdrawalRejected(userId: string, w: WithdrawalInfo, reason: string) {
  const user = await getUser(userId)
  if (!user?.email) return
  await sendMail(
    user.email,
    `Your Playza withdrawal of ${naira(w.amount)} could not be processed`,
    shell(
      'Withdrawal not processed',
      `<p style="margin:0 0 12px;font-size:14px;">Hi ${esc(user.username)}, we could not process your withdrawal of <b>${esc(naira(w.amount))}</b>.</p>
       <p style="margin:0 0 12px;font-size:14px;"><b>Reason:</b> ${esc(reason)}</p>
       <p style="margin:0;font-size:14px;">The full amount has been returned to your Playza wallet. You can check your bank details and try again. Reference: ${esc(w.reference)}.</p>`
    )
  )
}