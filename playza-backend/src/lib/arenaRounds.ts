import { supabaseAdmin as supabase } from '../config/supabase'
import { finalizeSessionAndPayout } from '../modules/gamesession/gamesession.service'

/**
 * Daily Arena rounds
 * ------------------
 * Every live "Arena" game runs on a fixed daily schedule:
 *
 *   round opens ──── 22 hours of play ──── round closes → top scorers are paid
 *                                          └─ short break, then the next round opens
 *
 * This job runs every minute and:
 *   1. opens rounds whose start time has arrived,
 *   2. closes + pays out rounds whose end time has passed,
 *   3. creates the current and next round for every live Arena game,
 *   4. deletes old leaderboards (we do not keep past rounds' scores).
 *
 * Tune it with env vars on the backend (all optional):
 *   ARENA_START_HOUR_WAT    hour of the day (Lagos time, 0-23) a round opens. Default 0 (midnight)
 *   ARENA_ROUND_HOURS       how long a round lasts. Default 22
 *   ARENA_DEFAULT_ENTRY_FEE entry fee for a game that has no session to copy from. Default 100
 */

const HOUR = 60 * 60 * 1000
const WAT_OFFSET = 1 * HOUR // Africa/Lagos is UTC+1 all year (no daylight saving)

const ROUND_HOURS = Math.min(23.5, Math.max(1, Number(process.env.ARENA_ROUND_HOURS) || 22))
const START_HOUR_WAT = Math.min(23, Math.max(0, Number(process.env.ARENA_START_HOUR_WAT) || 0))
const DEFAULT_ENTRY_FEE = Number(process.env.ARENA_DEFAULT_ENTRY_FEE) || 100
const KEEP_LEADERBOARD_HOURS = 6 // grace period after payout, in case a payout needs auditing

interface Window { start: Date; end: Date }

/** The round that is open right now (if any) and the next one to open. */
export function getRoundWindows(now = new Date()): { current: Window | null; next: Window } {
  // Midnight (Lagos) of "today", expressed in UTC milliseconds
  const watNow = new Date(now.getTime() + WAT_OFFSET)
  const todayStartUtc =
    Date.UTC(watNow.getUTCFullYear(), watNow.getUTCMonth(), watNow.getUTCDate(), START_HOUR_WAT) - WAT_OFFSET

  const windows: Window[] = [-1, 0, 1].map((offset) => {
    const start = todayStartUtc + offset * 24 * HOUR
    return { start: new Date(start), end: new Date(start + ROUND_HOURS * HOUR) }
  })

  const t = now.getTime()
  const current = windows.find((w) => w.start.getTime() <= t && t < w.end.getTime()) ?? null
  const next = windows.find((w) => w.start.getTime() > t)!
  return { current, next }
}

async function ensureSession(game: any, window: Window, now: Date) {
  const startIso = window.start.toISOString()

  const { data: existing } = await supabase
    .from('game_sessions')
    .select('id')
    .eq('game_id', game.id)
    .eq('start_time', startIso)
    .limit(1)
  if (existing && existing.length > 0) return

  // Copy the setup (entry fee, max players, winners) from the game's latest round
  const { data: template } = await supabase
    .from('game_sessions')
    .select('title, entry_fee, max_players, winners_count')
    .eq('game_id', game.id)
    .order('start_time', { ascending: false })
    .limit(1)
    .maybeSingle()

  const isOpenNow = window.start.getTime() <= now.getTime()
  const { error } = await supabase.from('game_sessions').insert({
    game_id: game.id,
    title: template?.title || `${game.title} Daily Arena`,
    type: 'daily',
    entry_fee: template?.entry_fee ?? DEFAULT_ENTRY_FEE,
    max_players: template?.max_players ?? 100000,
    winners_count: template?.winners_count ?? 1,
    start_time: startIso,
    end_time: window.end.toISOString(),
    status: isOpenNow ? 'active' : 'upcoming',
    pool_amount: 0,
  })
  // 23505 = unique violation: another instance created it a moment ago, which is fine
  if (error && error.code !== '23505') {
    console.error(`[arena] could not create round for ${game.slug}:`, error.message)
  }
}

let running = false

export async function runArenaRoundsJob() {
  if (running) return // never overlap with a previous run that is still paying out
  running = true
  try {
    const now = new Date()
    const nowIso = now.toISOString()

    // 1. Open rounds whose time has come
    await supabase
      .from('game_sessions')
      .update({ status: 'active' })
      .eq('status', 'upcoming')
      .lte('start_time', nowIso)
      .gt('end_time', nowIso)

    // 2. Close finished rounds and pay the winners
    const { data: due, error: dueErr } = await supabase
      .from('game_sessions')
      .select('id')
      .in('status', ['active', 'upcoming'])
      .lte('end_time', nowIso)
    if (dueErr) console.error('[arena] could not look up finished rounds:', dueErr.message)
    for (const s of due ?? []) {
      console.log(`[arena] closing round ${s.id}`)
      try {
        await finalizeSessionAndPayout(s.id)
      } catch (err) {
        console.error(`[arena] payout failed for round ${s.id} — needs a manual look:`, err)
      }
    }

    // 3. Make sure every live Arena game has the current + next round
    const { current, next } = getRoundWindows(now)
    const { data: games } = await supabase
      .from('games')
      .select('id, slug, title')
      .eq('is_active', true)
      .eq('mode', 'Arena')
    for (const game of games ?? []) {
      if (current) await ensureSession(game, current, now)
      await ensureSession(game, next, now)
    }

    // 4. Forget old leaderboards (winnings stay in wallets, transactions and game history)
    const cutoff = new Date(now.getTime() - KEEP_LEADERBOARD_HOURS * HOUR).toISOString()
    const { data: old } = await supabase
      .from('game_sessions')
      .select('id')
      .eq('status', 'completed')
      .lt('end_time', cutoff)
    const oldIds = (old ?? []).map((s) => s.id)
    if (oldIds.length > 0) {
      await supabase.from('game_leaderboard').delete().in('session_id', oldIds)
      await supabase.from('play_rounds').delete().in('session_id', oldIds)
    }
  } catch (err) {
    console.error('[arena] job error:', err)
  } finally {
    running = false
  }
}