import { Router } from 'express'
import { AuthRequest, requireAdmin } from '../../middleware/auth'
import { supabaseAdmin } from '../../config/supabase'
import { logAdminAction } from './admin.service'
import { emailUserWithdrawalPaid, emailUserWithdrawalRejected } from '../../lib/withdrawalEmails'

const router = Router()

// Shape the admin page expects. `status` is pending | successful | failed.
function toRecord(t: any, user: any) {
  const m = t.meta || {}
  return {
    id: t.id,
    reference: t.reference,
    userId: t.user_id,
    username: user?.username ?? '',
    email: user?.email ?? '',
    fullName: [user?.first_name, user?.last_name].filter(Boolean).join(' '),
    amount: Number(t.amount),
    bankName: m.bank_name ?? '',
    accountNumber: m.account_number ?? '',
    accountName: m.account_name ?? '',
    status: t.status,
    reason: m.reason ?? null,
    requestedAt: t.created_at,
    processedAt: m.paid_at ?? m.rejected_at ?? null,
  }
}

async function loadWithdrawal(id: string) {
  const { data: txn } = await supabaseAdmin
    .from('transactions')
    .select('id, user_id, amount, status, reference, meta, created_at')
    .eq('id', id)
    .eq('type', 'withdrawal')
    .maybeSingle()
  return txn
}

// GET /admin/withdrawals?status=pending|successful|failed|all&page=1&limit=20&search=
router.get('/', requireAdmin, async (req: AuthRequest, res) => {
  try {
    const page = Math.max(1, parseInt(req.query.page as string) || 1)
    const limit = Math.min(100, parseInt(req.query.limit as string) || 20)
    const status = (req.query.status as string) || 'all'
    const search = ((req.query.search as string) || '').trim().toLowerCase()

    let q = supabaseAdmin
      .from('transactions')
      .select('id, user_id, amount, status, reference, meta, created_at', { count: 'exact' })
      .eq('type', 'withdrawal')
      .order('created_at', { ascending: status === 'pending' }) // oldest pending first
    if (['pending', 'successful', 'failed'].includes(status)) q = q.eq('status', status)

    const from = (page - 1) * limit
    const { data: rows, error, count } = await q.range(from, from + limit - 1)
    if (error) throw error

    const userIds = [...new Set((rows ?? []).map((r) => r.user_id))]
    const { data: users } = userIds.length
      ? await supabaseAdmin.from('users').select('id, username, email, first_name, last_name').in('id', userIds)
      : { data: [] as any[] }
    const byId = new Map((users ?? []).map((u: any) => [u.id, u]))

    let withdrawals = (rows ?? []).map((r) => toRecord(r, byId.get(r.user_id)))
    if (search) {
      withdrawals = withdrawals.filter((w) =>
        [w.username, w.email, w.reference, w.accountName, w.accountNumber, w.bankName]
          .some((v) => String(v).toLowerCase().includes(search))
      )
    }

    // Summary cards (cheap: only withdrawal rows)
    const { data: all } = await supabaseAdmin
      .from('transactions')
      .select('amount, status, created_at, meta')
      .eq('type', 'withdrawal')
    const startOfToday = new Date(); startOfToday.setHours(0, 0, 0, 0)
    const sum = (list: any[]) => list.reduce((s, t) => s + Number(t.amount), 0)
    const pending = (all ?? []).filter((t) => t.status === 'pending')
    const paid = (all ?? []).filter((t) => t.status === 'successful')
    const stats = {
      pendingCount: pending.length,
      pendingTotal: sum(pending),
      paidToday: sum(paid.filter((t) => t.meta?.paid_at && new Date(t.meta.paid_at) >= startOfToday)),
      totalPaid: sum(paid),
      rejectedCount: (all ?? []).filter((t) => t.status === 'failed').length,
    }

    res.json({
      success: true,
      data: { withdrawals, total: count ?? 0, page, limit, stats },
    })
  } catch (err: any) {
    res.status(400).json({ success: false, message: err.message })
  }
})

// POST /admin/withdrawals/:id/paid — you have sent the money; notify the player.
router.post('/:id/paid', requireAdmin, async (req: AuthRequest, res) => {
  try {
    const txn = await loadWithdrawal(req.params.id)
    if (!txn) return res.status(404).json({ success: false, message: 'Withdrawal not found' })

    const { data, error } = await supabaseAdmin.rpc('complete_withdrawal', {
      p_reference: txn.reference,
      p_admin_id: req.user!.id,
    })
    if (error) throw error
    if (data?.result === 'already_paid') return res.json({ success: true, message: 'Already marked as paid' })
    if (data?.result !== 'paid') {
      return res.status(400).json({ success: false, message: `Cannot mark as paid (${data?.result}${data?.status ? `: ${data.status}` : ''})` })
    }

    const m = txn.meta || {}
    void emailUserWithdrawalPaid(txn.user_id, {
      reference: txn.reference,
      amount: Number(txn.amount),
      bank_name: m.bank_name,
      account_number: m.account_number,
      account_name: m.account_name,
    })
    await logAdminAction(req.user!.id, 'WITHDRAWAL_PAID', txn.user_id, { reference: txn.reference, amount: txn.amount }, req)

    res.json({ success: true, message: 'Marked as paid. The player has been emailed.' })
  } catch (err: any) {
    res.status(400).json({ success: false, message: err.message })
  }
})

// POST /admin/withdrawals/:id/reject { reason } — refunds the wallet and emails the player.
router.post('/:id/reject', requireAdmin, async (req: AuthRequest, res) => {
  try {
    const reason = String(req.body?.reason || '').trim()
    if (!reason) return res.status(400).json({ success: false, message: 'Please give a reason' })

    const txn = await loadWithdrawal(req.params.id)
    if (!txn) return res.status(404).json({ success: false, message: 'Withdrawal not found' })

    const { data, error } = await supabaseAdmin.rpc('reject_withdrawal', {
      p_reference: txn.reference,
      p_reason: reason,
      p_admin_id: req.user!.id,
    })
    if (error) throw error
    if (data?.result !== 'rejected') {
      return res.status(400).json({ success: false, message: `Cannot reject (${data?.result}${data?.status ? `: ${data.status}` : ''})` })
    }

    const m = txn.meta || {}
    void emailUserWithdrawalRejected(
      txn.user_id,
      {
        reference: txn.reference,
        amount: Number(txn.amount),
        bank_name: m.bank_name,
        account_number: m.account_number,
        account_name: m.account_name,
      },
      reason
    )
    await logAdminAction(req.user!.id, 'WITHDRAWAL_REJECTED', txn.user_id, { reference: txn.reference, amount: txn.amount, reason }, req)

    res.json({ success: true, message: 'Rejected and refunded. The player has been emailed.' })
  } catch (err: any) {
    res.status(400).json({ success: false, message: err.message })
  }
})

export default router