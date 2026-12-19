import { Router, Request, Response } from 'express'
import { requireAuth, AuthRequest } from '../../middleware/auth'
import {
  getWallet,
  initializeDeposit,
  verifyDeposit,
  requestWithdrawal,
  getTransactionHistory,
  verifyBankAccount,
  getBankList,
  paystackWebhook,
  WebhookSignatureError,
  deductBalance,
} from './wallet.service'

const router = Router()

router.post('/deduct', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const { amount, description } = req.body
    const data = await deductBalance(req.user!.id, amount, description)
    res.json({ success: true, data })
  } catch (err: any) {
    res.status(400).json({ success: false, message: err.message })
  }
})

router.get('/balance', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const data = await getWallet(req.user!.id)
    res.json({ success: true, data })
  } catch (err: any) {
    res.status(400).json({ success: false, message: err.message })
  }
})

router.post('/deposit/initialize', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const { amount, method } = req.body
    const data = await initializeDeposit(req.user!.id, amount, req.user!.email, method, req.headers.origin as string | undefined)
    res.json({ success: true, data })
  } catch (err: any) {
    res.status(400).json({ success: false, message: err.message })
  }
})

router.get('/deposit/verify/:reference', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const data = await verifyDeposit(req.params.reference, req.user!.id)
    res.json({ success: true, data })
  } catch (err: any) {
    res.status(400).json({ success: false, message: err.message })
  }
})

router.post('/withdraw', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const { amount, bank_code, account_number, account_name } = req.body
    const data = await requestWithdrawal(req.user!.id, amount, bank_code, account_number, account_name)
    res.json({ success: true, data })
  } catch (err: any) {
    res.status(400).json({ success: false, message: err.message })
  }
})

router.get('/transactions', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const page = parseInt(req.query.page as string) || 1
    const limit = parseInt(req.query.limit as string) || 20
    const data = await getTransactionHistory(req.user!.id, page, limit)
    res.json({ success: true, data })
  } catch (err: any) {
    res.status(400).json({ success: false, message: err.message })
  }
})

router.get('/banks', async (req: Request, res: Response) => {
  try {
    const data = await getBankList()
    res.json({ success: true, data })
  } catch (err: any) {
    res.status(400).json({ success: false, message: err.message })
  }
})

router.post('/verify-account', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const { account_number, bank_code } = req.body
    const data = await verifyBankAccount(account_number, bank_code)
    res.json({ success: true, data })
  } catch (err: any) {
    res.status(400).json({ success: false, message: err.message })
  }
})

// Body arrives as a raw Buffer (see express.raw in index.ts) — required for signature checks.
router.post('/webhook/paystack', async (req: Request, res: Response) => {
  try {
    const signature = req.headers['x-paystack-signature'] as string | undefined
    await paystackWebhook(req.body as Buffer, signature)
    res.sendStatus(200)
  } catch (err: any) {
    if (err instanceof WebhookSignatureError) return res.sendStatus(401)
    console.error('[paystack webhook]', err.message)
    res.sendStatus(500) // non-2xx makes Paystack retry
  }
})

export default router