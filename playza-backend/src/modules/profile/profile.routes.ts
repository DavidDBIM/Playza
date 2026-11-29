import { Router, Response } from 'express'
import { requireAuth, AuthRequest } from '../../middleware/auth'
import {
  getProfile,
  updateProfile,
  addBankAccount,
  setPrimaryBankAccount,
  removeBankAccount,
  getGameHistory,
  getGameStats,
  uploadAvatarFromBase64,
} from './profile.service'

const router = Router()

router.get('/', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const data = await getProfile(req.user!.id)
    res.json({ success: true, data })
  } catch (err: any) {
    res.status(400).json({ success: false, message: err.message })
  }
})

router.patch('/', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const userId = req.user!.id
    let { first_name, last_name, phone, avatar_url, tagline, bio, show_activity } = req.body

    // If avatar_url is a base64 data URI, upload it to Supabase Storage first
    if (avatar_url && avatar_url.startsWith('data:')) {
      try {
        avatar_url = await uploadAvatarFromBase64(userId, avatar_url)
      } catch (uploadErr: any) {
        res.status(400).json({ success: false, message: `Avatar upload failed: ${uploadErr.message}` })
        return
      }
    }

    const data = await updateProfile(userId, {
      first_name,
      last_name,
      phone,
      avatar_url,
      tagline,
      bio,
      show_activity,
    })
    res.json({ success: true, data })
  } catch (err: any) {
    res.status(400).json({ success: false, message: err.message })
  }
})

router.get('/stats', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const data = await getGameStats(req.user!.id)
    res.setHeader('Cache-Control', 'no-store')
    res.json({ success: true, data })
  } catch (err: any) {
    console.error('[Profile/Stats] Error:', err.message)
    res.status(500).json({ success: false, message: 'Could not load stats' })
  }
})

router.get('/history', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const page = parseInt(req.query.page as string) || 1
    const limit = parseInt(req.query.limit as string) || 20
    const userId = req.user!.id
    const data = await getGameHistory(userId, page, limit)
    // Prevent Cloudflare/browser from caching personal game history with stale ETags
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate')
    res.setHeader('Pragma', 'no-cache')
    res.setHeader('Expires', '0')
    res.setHeader('Surrogate-Control', 'no-store')
    res.json({ success: true, data })
  } catch (err: any) {
    console.error('[Profile/History] Error:', err.message)
    res.status(400).json({ success: false, message: err.message })
  }
})

router.get('/bank-accounts', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const { data } = await import('../../config/supabase').then(m => m.supabaseAdmin
      .from('bank_accounts')
      .select('id, bank_name, bank_code, account_number, account_name, is_primary')
      .eq('user_id', req.user!.id)
      .order('is_primary', { ascending: false })
    )
    res.json({ success: true, data: data ?? [] })
  } catch (err: any) {
    res.status(400).json({ success: false, message: err.message })
  }
})

router.post('/bank-accounts', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const { bank_name, bank_code, account_number, account_name } = req.body
    if (!bank_name || !bank_code || !account_number || !account_name) {
      res.status(400).json({ success: false, message: 'All bank account fields are required' })
      return
    }
    const data = await addBankAccount(req.user!.id, { bank_name, bank_code, account_number, account_name })
    res.status(201).json({ success: true, data })
  } catch (err: any) {
    res.status(400).json({ success: false, message: err.message })
  }
})

router.patch('/bank-accounts/:accountId/primary', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const data = await setPrimaryBankAccount(req.user!.id, req.params.accountId)
    res.json({ success: true, data })
  } catch (err: any) {
    res.status(400).json({ success: false, message: err.message })
  }
})

router.delete('/bank-accounts/:accountId', requireAuth, async (req: AuthRequest, res: Response) => {
  try {
    const data = await removeBankAccount(req.user!.id, req.params.accountId)
    res.json({ success: true, data })
  } catch (err: any) {
    res.status(400).json({ success: false, message: err.message })
  }
})

export default router