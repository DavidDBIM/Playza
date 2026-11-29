import { supabaseAdmin } from '../../config/supabase';

export async function recordH2HRevenue(gameSlug: string, amount: number) {
  if (amount <= 0) return;

  const { error } = await supabaseAdmin.rpc('increment_game_revenue', {
    p_game_slug: gameSlug,
    p_amount: amount
  });

  if (error) {
    // If RPC doesn't exist, fallback to manual update
    console.warn(`[H2HHelper] increment_game_revenue RPC failed, falling back:`, error.message);
    const { data: game } = await supabaseAdmin
      .from('games')
      .select('total_revenue')
      .eq('slug', gameSlug)
      .single();
    
    await supabaseAdmin
      .from('games')
      .update({ total_revenue: (Number(game?.total_revenue) || 0) + amount })
      .eq('slug', gameSlug);
  }
}

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
const ZERO_UUID = '00000000-0000-0000-0000-000000000000'

/**
 * Draw payout for ANY head-to-head game: every human player gets their stake
 * back minus the platform fee (the game's platform_fee_percentage, 10% by
 * default). The fee kept from the draw is recorded as platform revenue.
 *
 * - Credits with adjust_wallet_balance. The older increment_wallet_balance also
 *   bumps total_deposited, which wrongly counted refunds as deposits.
 * - One transaction per player with its own reference (the reference column is
 *   unique, so the old shared "…-DRAW-<room>" reference silently dropped the
 *   second player's history row).
 * - The transaction is inserted FIRST: if it already exists the refund was
 *   already paid, so calling this twice can never pay twice.
 * - Bots / non-user ids are skipped.
 */
export async function refundH2HDraw(opts: {
  gameSlug: string
  roomId: string
  userIds: Array<string | null | undefined>
  stake: number
  refTag: string
  // Pass the game's display name for games that don't record their own draw in game_history.
  // The row shows up in My Games as a draw with the refunded amount.
  historyName?: string
}) {
  const { gameSlug, roomId, userIds, stake, refTag, historyName } = opts
  if (!(stake > 0)) return

  const humans = Array.from(new Set(userIds.filter((id): id is string => !!id && UUID_RE.test(id) && id !== ZERO_UUID)))
  if (humans.length === 0) return

  const { data: gameInfo } = await supabaseAdmin.from('games').select('platform_fee_percentage').eq('slug', gameSlug).maybeSingle()
  const feePercent = Number(gameInfo?.platform_fee_percentage ?? 10) || 10
  const refund = Math.round(stake * (1 - feePercent / 100) * 100) / 100
  const feeKept = Math.round((stake - refund) * 100) / 100

  let paidPlayers = 0
  for (const uid of humans) {
    const { error: txErr } = await supabaseAdmin.from('transactions').insert({
      user_id: uid,
      type: 'bonus',
      amount: refund,
      status: 'successful',
      reference: `PLZ-${refTag}-DRAW-${roomId}-${uid.slice(0, 8)}`,
      meta: { reason: `Draw refund (stake minus ${feePercent}% fee)`, stake, fee: feeKept, game: gameSlug },
    })
    if (txErr) {
      if ((txErr as { code?: string }).code === '23505') continue // already refunded
      console.error(`[H2H draw] transaction insert failed for ${uid} in ${gameSlug} ${roomId}:`, txErr.message)
    }

    const { error: balErr } = await supabaseAdmin.rpc('adjust_wallet_balance', { p_user_id: uid, p_amount: refund })
    if (balErr) {
      console.error(`[H2H draw] REFUND FAILED for ${uid} in ${gameSlug} ${roomId}:`, balErr.message)
      continue
    }
    paidPlayers++

    if (historyName) {
      await supabaseAdmin.from('game_history').insert({
        user_id: uid,
        game_name: historyName,
        status: 'draw',
        winnings: refund,
        played_at: new Date().toISOString(),
      })
    }

    const { data: wallet } = await supabaseAdmin.from('wallets').select('balance').eq('user_id', uid).single()
    await supabaseAdmin
      .from('transactions')
      .update({ meta: { reason: `Draw refund (stake minus ${feePercent}% fee)`, stake, fee: feeKept, game: gameSlug, post_balance: wallet?.balance || 0 } })
      .eq('reference', `PLZ-${refTag}-DRAW-${roomId}-${uid.slice(0, 8)}`)
  }

  if (paidPlayers > 0) await recordH2HRevenue(gameSlug, feeKept * paidPlayers)
}