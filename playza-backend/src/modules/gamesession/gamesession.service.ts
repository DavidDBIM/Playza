import { supabaseAdmin as supabase } from '../../config/supabase'

export async function getAllGames() {
  // Single query — joins sessions and counts players in one shot
  // instead of N+1 queries (1 per game for sessions + 1 per game for players)
  const { data: games, error } = await supabase
    .from('games')
    .select(`
      *,
      game_sessions (
        id,
        status,
        pool_amount
      )
    `)
    .order('created_at', { ascending: false })

  if (error) throw error

  // All session IDs in one array for a single player-count query
  const allSessionIds = (games ?? []).flatMap(g =>
    (g.game_sessions ?? []).map((s: any) => s.id)
  )

  // One query to get all player entries across all sessions
  let playerEntries: { session_id: string; user_id: string }[] = []
  if (allSessionIds.length > 0) {
    const { data } = await supabase
      .from('game_leaderboard')
      .select('session_id, user_id')
      .in('session_id', allSessionIds)
    playerEntries = data ?? []
  }

  // Group player entries by session_id for O(1) lookup
  const playersBySession = new Map<string, Set<string>>()
  for (const entry of playerEntries) {
    if (!playersBySession.has(entry.session_id)) {
      playersBySession.set(entry.session_id, new Set())
    }
    playersBySession.get(entry.session_id)!.add(entry.user_id)
  }

  return (games ?? []).map(game => {
    const sessions: any[] = game.game_sessions ?? []
    const sessionIds = sessions.map((s: any) => s.id)

    // Unique players across all sessions of this game
    const uniquePlayerIds = new Set<string>()
    for (const sid of sessionIds) {
      playersBySession.get(sid)?.forEach(uid => uniquePlayerIds.add(uid))
    }

    // Revenue from finalized pool amounts
    const platformFeePercent = Number(game.platform_fee_percentage || 10)
    const totalRevenue = sessions.reduce((acc: number, s: any) => {
      return acc + Number(s.pool_amount || 0) * (platformFeePercent / 100)
    }, 0)

    return {
      ...game,
      unique_players: uniquePlayerIds.size,
      total_revenue: totalRevenue,
      sessions,
    }
  })
}

export async function retireGame(gameId: string, status: boolean) {
  const { data, error } = await supabase
    .from('games')
    .update({ is_active: status })
    .eq('id', gameId)
    .select()
    .single()

  if (error) throw error
  return data
}

export async function createGameWithSessions(gameData: any, sessions: any[]) {
  // 1. Create the Game
  const { data: game, error: gameErr } = await supabase
    .from('games')
    .insert({
      title: gameData.title,
      slug: gameData.slug,
      category: gameData.category,
      thumbnail_url: gameData.thumbnailUrl,
      iframe_url: gameData.iframeUrl,
      difficulty: gameData.difficulty,
      mode: gameData.mode,
      duration_seconds: gameData.durationInSeconds,
      platform_fee_percentage: gameData.platformFeePercentage,
      how_to_play: gameData.howToPlay,
      is_active: gameData.isActive,
      // Store the capabilities JSONB column as-is from the admin form
      capabilities: gameData.capabilities ?? null,
    })
    .select()
    .single()

  if (gameErr) throw gameErr

  // 2. Create associated Sessions if any
  if (sessions && sessions.length > 0) {
    const sessionsToInsert = sessions.map(s => ({
      game_id: game.id,
      title: s.title,
      type: s.type,
      entry_fee: s.entryFee,
      max_players: s.maxPlayers,
      winners_count: s.winnersCount || 1,
      start_time: s.startTime,
      end_time: s.endTime,
      status: 'upcoming'
    }))

    const { error: sessErr } = await supabase
      .from('game_sessions')
      .insert(sessionsToInsert)

    if (sessErr) throw sessErr
  }

  return game
}

/**
 * Update an existing game's metadata and capabilities.
 * Called by the admin panel via PUT /gamesession/games/:id
 */
export async function updateGame(gameId: string, payload: any) {
  const gameData = payload.gameData || payload;
  const sessions = payload.sessions || [];
  
  // Construct update object carefully to avoid sending invalid keys
  const updatePayload: any = {
    title: gameData.title,
    slug: gameData.slug,
    category: gameData.category,
    thumbnail_url: gameData.thumbnailUrl || gameData.thumbnail_url,
    iframe_url: gameData.iframeUrl || gameData.iframe_url,
    difficulty: gameData.difficulty,
    mode: gameData.mode,
    is_active: gameData.isActive !== undefined ? gameData.isActive : (gameData.is_active ?? true),
  }

  if (gameData.durationInSeconds !== undefined) updatePayload.duration_seconds = Number(gameData.durationInSeconds)
  if (gameData.platformFeePercentage !== undefined) updatePayload.platform_fee_percentage = Number(gameData.platformFeePercentage)
  
  const howToPlay = gameData.howToPlay || gameData.how_to_play
  if (howToPlay) updatePayload.how_to_play = howToPlay

  if (gameData.capabilities !== undefined) updatePayload.capabilities = gameData.capabilities

  // Detect if gameId is a UUID or a Slug
  const isUUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(gameId);
  
  let query = supabase.from('games').update(updatePayload);
  
  if (isUUID) {
    query = query.eq('id', gameId);
  } else {
    query = query.eq('slug', gameId);
  }

  const { data, error } = await query.select().maybeSingle();

  if (error) {
    console.error(`[updateGame] Database Error:`, error);
    throw new Error(`DB Error [${error.code}]: ${error.message}${error.details ? ' - ' + error.details : ''}`);
  }

  if (!data) {
    // Fallback: If UUID didn't work, maybe it was a slug after all (or vice versa)
    const fallbackQuery = supabase.from('games').update(updatePayload);
    if (isUUID) {
      fallbackQuery.eq('slug', gameId);
    } else {
      fallbackQuery.eq('id', gameId);
    }
    const { data: fallbackData, error: fallbackError } = await fallbackQuery.select().maybeSingle();
    
    if (fallbackError) throw fallbackError;
    if (!fallbackData) {
      throw new Error(`Game not found with identifier: ${gameId}`);
    }
    // Update the local gameId for session processing
    gameId = fallbackData.id;
  } else {
    // Ensure gameId is the actual UUID for session processing
    gameId = data.id;
  }
  
  // Process sessions if provided
  if (sessions && Array.isArray(sessions)) {
    for (const s of sessions) {
      const sessionPayload = {
        title: s.title,
        type: s.type,
        entry_fee: Number(s.entryFee || 0),
        max_players: Number(s.maxPlayers || 0),
        winners_count: Number(s.winnersCount || 1),
        start_time: s.startTime,
        end_time: s.endTime,
      };

      if (s.id) {
        // Only update if not active/completed
        if (s.status !== 'active' && s.status !== 'completed' && s.status !== 'finished') {
          await supabase.from('game_sessions')
            .update(sessionPayload)
            .eq('id', s.id);
        }
      } else {
        await supabase.from('game_sessions').insert({
          ...sessionPayload,
          game_id: gameId,
          status: 'upcoming'
        });
      }
    }
  }
  
  return data
}

export async function updateSessionStatus(sessionId: string, status: string) {
  const { data, error } = await supabase
    .from('game_sessions')
    .update({ status })
    .eq('id', sessionId)
    .select()
    .single()

  if (error) throw error
  return { success: true, session: data }
}

export async function getActiveSession(gameSlug: string) {
  // First find the game
  const { data: game, error: gameErr } = await supabase
    .from('games')
    .select('id')
    .eq('slug', gameSlug)
    .eq('is_active', true)
    .single()

  if (gameErr || !game) return null

  const now = new Date().toISOString()

  // -- AUTOMATIC TRANSITION --
  // Look for upcoming sessions that should have started and flip them to active
  const { data: shouldBeActive } = await supabase
    .from('game_sessions')
    .select('id')
    .eq('game_id', game.id)
    .eq('status', 'upcoming')
    .lte('start_time', now)
    .gte('end_time', now)
  
  if (shouldBeActive && shouldBeActive.length > 0) {
    await supabase
      .from('game_sessions')
      .update({ status: 'active' })
      .in('id', shouldBeActive.map(s => s.id))
  }

  // Find active session
  const { data: session, error: sessErr } = await supabase
    .from('game_sessions')
    .select('*, games(*)')
    .eq('game_id', game.id)
    .lte('start_time', now)
    .gte('end_time', now)
    .eq('status', 'active')
    .single()

  if (sessErr) return null
  return session
}

export async function joinSession(userId: string, sessionId: string) {
  // 1. Get session details
  const { data: session, error: sessErr } = await supabase
    .from('game_sessions')
    .select('entry_fee, status, end_time, games(slug, title)')
    .eq('id', sessionId)
    .single()

  if (sessErr || !session) throw new Error("Session not found")
  
  // -- 10-MINUTE ENTRY LOCK --
  const now = new Date()
  const endTime = new Date(session.end_time)
  const entryDeadline = new Date(endTime.getTime() - 10 * 60 * 1000) // 10 mins before end

  if (now > entryDeadline) {
    throw new Error("Entries for this session are now closed (Closed 10 mins before end)")
  }

  if (session.status !== 'active' && session.status !== 'upcoming') {
    throw new Error("Session is not available for joining")
  }

  // 2. Handle Wallet Deduction
  const { data: wallet } = await supabase
    .from('wallets')
    .select('balance')
    .eq('user_id', userId)
    .single()

  if (!wallet || wallet.balance < session.entry_fee) {
    throw new Error("Insufficient funds to join tournament")
  }

  // 3. Update wallet and create entry (Transactionally)
  await supabase.rpc('decrement_wallet_balance', {
    p_user_id: userId,
    p_amount: session.entry_fee
  })
  
  // Record post_balance for tracing
  const { data: updatedWallet } = await supabase.from('wallets').select('balance').eq('user_id', userId).single();

  const gameData: any = Array.isArray(session.games) ? session.games[0] : session.games;
  await supabase.from('transactions').insert({
    user_id: userId,
    type: 'game_entry',
    amount: session.entry_fee,
    status: 'successful',
    reference: `PLZ-ARENA-ENTRY-${gameData?.slug || 'GAME'}-${sessionId}-${userId}-${Date.now()}`,
    meta: { 
      session_id: sessionId, 
      game_slug: gameData?.slug, 
      game_name: gameData?.title,
      post_balance: updatedWallet?.balance || 0
    }
  })

  // 4. Update session pool
  const { data: currentSession } = await supabase.from('game_sessions').select('pool_amount').eq('id', sessionId).single()
  await supabase.from('game_sessions').update({ 
    pool_amount: (Number(currentSession?.pool_amount || 0) + session.entry_fee)
  }).eq('id', sessionId)

  // 5. Check if already joined
  const { data: existing } = await supabase
    .from('game_leaderboard')
    .select('id')
    .eq('session_id', sessionId)
    .eq('user_id', userId)
    .single()

  if (existing) return { success: true, message: "Re-entered arena" }

  // 6. Create leaderboard entry with round_start_time for anti-cheat
  const { data: entry, error: entErr } = await supabase
    .from('game_leaderboard')
    .insert({
      session_id: sessionId,
      user_id: userId,
      best_score: 0,
      attempts: 0,
      status: 'playing',
      updated_at: now.toISOString() // This will act as our "last play" marker
    })
    .select()
    .single()

  if (entErr) throw entErr

  return { success: true, entry }
}

export async function startRound(userId: string, sessionId: string) {
  const now = new Date()

  // 1. Verify session is active and user has joined
  const { data: entry } = await supabase
    .from('game_leaderboard')
    .select('*')
    .eq('session_id', sessionId)
    .eq('user_id', userId)
    .single()

  if (!entry) throw new Error("Join the session before starting a round")

  // The round must be open right now (stops pre-joined players from scoring early)
  const { data: openCheck } = await supabase
    .from('game_sessions')
    .select('start_time, end_time')
    .eq('id', sessionId)
    .single()
  if (!openCheck) throw new Error("Session not found")
  if (now < new Date(openCheck.start_time)) throw new Error("This round has not started yet")
  if (now >= new Date(openCheck.end_time)) throw new Error("This round has ended")
  // -- ANTI-CHEAT: ABORTED ROUND DETECTION --
  // If the user reloaded the page or closed the browser during a previous round,
  // it will still be marked as 'active'. We must burn it and penalize their attempts.
  const { data: abandonedRounds } = await supabase
    .from('play_rounds')
    .select('id')
    .eq('session_id', sessionId)
    .eq('user_id', userId)
    .eq('status', 'active')

  if (abandonedRounds && abandonedRounds.length > 0) {
    // Mark them as aborted
    await supabase.from('play_rounds').update({ status: 'aborted' }).in('id', abandonedRounds.map(r => r.id))
    
    // Increment attempts for the abandoned rounds so they can't hide their failures
    await supabase
      .from('game_leaderboard')
      .update({
        attempts: entry.attempts + abandonedRounds.length,
        updated_at: now.toISOString()
      })
      .eq('id', entry.id)
  }

  // 2. Create a play round record
  const { data: round, error } = await supabase
    .from('play_rounds')
    .insert({
      session_id: sessionId,
      user_id: userId,
      status: 'active',
      start_time: now.toISOString()
    })
    .select()
    .single()

  if (error) throw error

  return { success: true, roundId: round.id }
}

export async function submitSessionScore(userId: string, sessionId: string, score: number, roundId?: string) {
  const now = new Date()

  // 1. Get session and entry details (including game slug for dynamic anti-cheat)
  const { data: session, error: sErr } = await supabase
    .from('game_sessions')
    .select('end_time, status, games(slug, category)')
    .eq('id', sessionId)
    .single()
  const { data: entry, error: eErr } = await supabase
    .from('game_leaderboard')
    .select('*, users(username, avatar_url)')
    .eq('session_id', sessionId)
    .eq('user_id', userId)
    .single()


  if (sErr || !session) throw new Error("Session not found or invalid");
  if (eErr || !entry) throw new Error("Leaderboard entry not found for this user");

  // -- TOURNAMENT CLOSED CHECK --
  if (now > new Date(session.end_time)) {
    throw new Error("Tournament has ended. Score not accepted.");
  }

  // -- ROUND HANDSHAKE CHECK --
  if (!roundId) {
    throw new Error("Missing round validation token")
  }

  const { data: round } = await supabase
    .from('play_rounds')
    .select('*')
    .eq('id', roundId)
    .eq('user_id', userId)
    .eq('status', 'active')
    .single()

  if (!round) {
    throw new Error("Invalid or expired round token")
  }

  // -- ANTI-CHEAT: DYNAMIC VELOCITY VALIDATION --
  const roundStartTime = new Date(round.start_time).getTime()
  const elapsedSeconds = (now.getTime() - roundStartTime) / 1000

  const gamesData = session.games as any;
  const slug = (Array.isArray(gamesData) ? gamesData[0]?.slug : gamesData?.slug) || "";
  let isSuspicious = false;

  if (slug.includes("puzzle") || slug.includes("2048")) {
    // Puzzle games are slow. 1000 pts in < 10s is impossible.
    if (score > 1000 && elapsedSeconds < 10) isSuspicious = true;
  } else if (slug.includes("bubble")) {
    // Bubble Shooter: 150 shots. Max 2000 pts/shot. 
    // Even a pro takes ~0.7s per shot.
    // 5000 pts in < 5s is impossible.
    if (score > 5000 && elapsedSeconds < 5) isSuspicious = true;
    if (score > 350000) isSuspicious = true; // Hard cap on theoretical maximum
  } else {
    // Generic fallback: Relaxed threshold (100,000 pts in < 5s) 
    // This prevents false positives in high-scoring games like Stack Ball.
    if (score > 100000 && elapsedSeconds < 5) isSuspicious = true;
  }

  if (isSuspicious) {
    throw new Error(`Suspicious score velocity (${score} in ${elapsedSeconds.toFixed(1)}s). Score rejected.`)
  }

  // 2. Update score if higher
  let newBest = entry.best_score
  if (score > entry.best_score) {
    newBest = score
    const { error: upErr } = await supabase
      .from('game_leaderboard')
      .update({
        best_score: score,
        attempts: entry.attempts + 1,
        updated_at: now.toISOString()
      })
      .eq('id', entry.id)
    if (upErr) throw new Error(`Failed to update high score: ${upErr.message}`);
  } else {
    const { error: upErr } = await supabase
      .from('game_leaderboard')
      .update({
        attempts: entry.attempts + 1,
        updated_at: now.toISOString()
      })
      .eq('id', entry.id)
    if (upErr) throw new Error(`Failed to update attempts: ${upErr.message}`);
  }

  // 3. Mark round as submitted
  await supabase.from('play_rounds').update({ status: 'submitted' }).eq('id', roundId)

  // 4. Trigger Realtime Broadcast for Live Leaderboard
  await supabase.channel(`session_${sessionId}`).send({
    type: 'broadcast',
    event: 'LEADERBOARD_UPDATE',
    payload: { 
      userId, 
      username: entry.users?.username,
      avatarUrl: entry.users?.avatar_url,
      newScore: newBest,
      isHighScore: score > entry.best_score
    }
  })


  // 5. Get new rank
  const { count } = await supabase
    .from('game_leaderboard')
    .select('*', { count: 'exact', head: true })
    .eq('session_id', sessionId)
    .gt('best_score', newBest)

  return { 
    success: true, 
    rank: (count || 0) + 1,
    isHighScore: score > entry.best_score,
    previousBest: entry.best_score
  }
}


function calculateDistributionCurve(totalPlayers: number): number[] {
  let winnerCount = 1;
  if (totalPlayers >= 100) winnerCount = Math.floor(totalPlayers * 0.2);
  else if (totalPlayers >= 31) winnerCount = 10;
  else if (totalPlayers >= 16) winnerCount = 5;
  else if (totalPlayers >= 6) winnerCount = 3;
  else winnerCount = 1;

  winnerCount = Math.min(winnerCount, totalPlayers);

  if (winnerCount === 1) return [1.0];
  if (winnerCount === 3) return [0.5, 0.3, 0.2];
  if (winnerCount === 5) return [0.4, 0.25, 0.15, 0.1, 0.1];
  if (winnerCount === 10) return [0.30, 0.20, 0.12, 0.10, 0.08, 0.06, 0.05, 0.04, 0.03, 0.02];

  const distribution: number[] = [0.25, 0.15, 0.10];
  const remainingPool = 0.50;
  const remainingWinners = winnerCount - 3;
  
  if (remainingWinners > 0) {
    const weights = [];
    let weightSum = 0;
    // Flatten the curve (Log factor of 4) so the lowest rank gets a higher share
    const k = Math.log(4) / remainingWinners;
    for (let i = 0; i < remainingWinners; i++) {
      const w = Math.exp(-k * i);
      weights.push(w);
      weightSum += w;
    }
    for (let i = 0; i < remainingWinners; i++) {
      distribution.push((weights[i] / weightSum) * remainingPool);
    }
  }

  const sum = distribution.reduce((a,b) => a+b, 0);
  return distribution.map(d => Number((d / sum).toFixed(4)));
}

/**
 * Dynamic Payout disbursement logic
 */
export async function finalizeSessionAndPayout(sessionId: string) {
  // 0. Claim the session. Only ONE caller (the cron job or an admin click) can flip it
  //    to 'calculating', so winners can never be paid twice.
  const { data: claimed } = await supabase
    .from('game_sessions')
    .update({ status: 'calculating' })
    .eq('id', sessionId)
    .in('status', ['active', 'upcoming'])
    .select('id')
    .maybeSingle()
  if (!claimed) return { success: false, message: "Session is already being finalized or is completed" }

  // 1. Get session details
  const { data: session } = await supabase.from('game_sessions').select('*, games(platform_fee_percentage, title, slug)').eq('id', sessionId).single()
  if (!session) return { success: false, message: "Invalid session status" }

  // 2. Get ALL participants
  const { data: participants } = await supabase
    .from('game_leaderboard')
    .select('*, users(username)')
    .eq('session_id', sessionId)
    .order('best_score', { ascending: false })

  if (!participants || participants.length === 0) {
    await supabase.from('game_sessions').update({ status: 'completed' }).eq('id', sessionId)
    return { success: true, message: "No participants to payout" }
  }

  // Filter those who actually scored
  const validPlayers = participants.filter(p => p.best_score > 0);

  if (validPlayers.length === 0) {
    await supabase.from('game_sessions').update({ status: 'completed' }).eq('id', sessionId)
    await supabase.from('game_leaderboard').update({ status: 'finished' }).eq('session_id', sessionId)
    return { success: true, message: "No valid scores" }
  }

  // 3. Dynamic Curve based on Pool Size (to match frontend)
  const grossPool = Number(session.pool_amount || 0)
  const entryFee = Number(session.entry_fee || 100);
  const effectivePlayerCount = entryFee > 0 ? Math.max(1, Math.floor(grossPool / entryFee)) : 1;
  const distribution = calculateDistributionCurve(effectivePlayerCount);
  
  const winnersCount = distribution.length;
  const winners = validPlayers.slice(0, winnersCount);
  const losers = participants.slice(winnersCount);

  // 4. Calculate Net Prize Pool
  const feePercent = Number(session.games?.platform_fee_percentage || 10)
  const netPool = grossPool * (1 - feePercent / 100)

  // 5. Payout Winners
  for (let i = 0; i < winners.length; i++) {
    const winner = winners[i]
    if (winner.payout_status === 'paid') continue // already paid, never pay twice
    const share = distribution[i] || 0
    const payoutAmount = parseFloat((netPool * share).toFixed(2))

    if (payoutAmount > 0) {
      await supabase.rpc('increment_wallet_balance', {
        p_user_id: winner.user_id,
        p_amount: payoutAmount
      })

      // Record post_balance for tracing
      const { data: updatedWallet } = await supabase.from('wallets').select('balance').eq('user_id', winner.user_id).single();

      const gameData: any = Array.isArray(session.games) ? session.games[0] : session.games;
      const { error: txError } = await supabase.from('transactions').insert({
        user_id: winner.user_id,
        type: 'winnings',
        amount: payoutAmount,
        status: 'successful',
        reference: `PLZ-ARENA-WIN-${gameData?.slug || 'GAME'}-${sessionId}-${winner.user_id}`,
        meta: { 
          session_id: sessionId, 
          game_slug: gameData?.slug, 
          game_name: gameData?.title, 
          rank: i + 1, 
          score: winner.best_score,
          post_balance: updatedWallet?.balance || 0
        }
      })
      if (txError) console.error('Transaction Error:', txError);

      await supabase.from('game_leaderboard').update({
        payout_amount: payoutAmount,
        payout_status: 'paid',
        status: 'finished'
      }).eq('id', winner.id)

      const { error: histError } = await supabase.from('game_history').insert({
        user_id: winner.user_id,
        game_name: session.title || gameData?.title || 'Arena Tournament',
        score: winner.best_score,
        winnings: payoutAmount,
        status: 'win',
        played_at: session.end_time || new Date().toISOString()
      })
      if (histError) console.error('[gamesession] Game History Win Error:', histError);
    }
  }

  // 6. Process Losers in bulk
  if (losers.length > 0) {
    const loserHistory = losers.map((player) => {
      const gameData: any = Array.isArray(session.games) ? session.games[0] : session.games;
      return {
        user_id: player.user_id,
        game_name: session.title || gameData?.title || 'Arena Tournament',
        score: player.best_score,
        winnings: 0,
        status: 'loss',
        played_at: session.end_time || new Date().toISOString()
      }
    });

    const { error: histLoserErr } = await supabase.from('game_history').insert(loserHistory)
    if (histLoserErr) console.error('Game History Loser Error:', histLoserErr);

    await supabase.from('game_leaderboard').update({ status: 'finished' }).eq('session_id', sessionId).is('payout_status', 'pending')
  }

  // 7. Mark session as completed
  await supabase.from('game_sessions').update({ status: 'completed' }).eq('id', sessionId)

  return { success: true, winnersCount: winners.length }
}


export async function getRecentSessionActivity(sessionId: string) {
  const { data, error } = await supabase
    .from('game_leaderboard')
    .select(`
      id,
      best_score,
      updated_at,
      user_id,
      users (
        username,
        avatar_url
      )
    `)
    .eq('session_id', sessionId)
    .gt('best_score', 0)
    .order('updated_at', { ascending: false })
    .limit(10)

  if (error) throw error
  return { success: true, activities: data }
}

export async function getSessionLeaderboard(sessionId: string) {

  const { data, error } = await supabase
    .from('game_leaderboard')
    .select(`
      id,
      best_score,
      attempts,
      updated_at,
      user_id,
      users (
        username,
        avatar_url
      )
    `)
    .eq('session_id', sessionId)
    .gt('best_score', 0)
    .order('best_score', { ascending: false })
    .limit(100)

  if (error) throw error
  return { success: true, leaderboard: data }
}

export async function getUserSessionStats(userId: string, sessionId: string) {
  const { data: entry, error } = await supabase
    .from('game_leaderboard')
    .select(`
      *,
      session:game_sessions (
        title,
        pool_amount,
        winners_count
      )
    `)
    .eq('session_id', sessionId)
    .eq('user_id', userId)
    .single()

  if (error && error.code !== 'PGRST116') throw error // Ignore "not found"
  
  // Calculate rank
  let rank = null
  if (entry) {
    const { count } = await supabase
      .from('game_leaderboard')
      .select('*', { count: 'exact', head: true })
      .eq('session_id', sessionId)
      .gt('best_score', entry.best_score)
    
    rank = (count || 0) + 1
  }

  return { success: true, stats: entry, rank }
}

export async function getGameSessions(gameId: string) {
  // Only the round that is running now and the next one — past rounds are not shown
  const { data, error } = await supabase
    .from('game_sessions')
    .select('*')
    .eq('game_id', gameId)
    .in('status', ['active', 'upcoming'])
    .gt('end_time', new Date().toISOString())
    .order('start_time', { ascending: true })

  if (error) throw error
  return { success: true, sessions: data }
}

export async function getSessionDetails(sessionId: string) {
  const now = new Date().toISOString()

  // -- AUTOMATIC TRANSITION --
  // If viewing an upcoming session that should be live, flip it
  await supabase
    .from('game_sessions')
    .update({ status: 'active' })
    .eq('id', sessionId)
    .eq('status', 'upcoming')
    .lte('start_time', now)
    .gte('end_time', now)

  const { data: session, error: sError } = await supabase
    .from('game_sessions')
    .select('*, games(*)')
    .eq('id', sessionId)
    .single()

  if (sError) throw sError

  const { data: roster, error: rError } = await supabase
    .from('game_leaderboard')
    .select('*, users(username, avatar_url, phone)')
    .eq('session_id', sessionId)
    .order('best_score', { ascending: false })

  if (rError) throw rError

  // Financial Breakdown for Admin
  const gross = Number(session.pool_amount || 0);
  const platformFeePercentage = Number(session.games?.platform_fee_percentage || 10);
  const platformFee = gross * (platformFeePercentage / 100);
  const netPrizePool = gross - platformFee;

  return { 
    success: true, 
    session, 
    roster,
    financials: {
      gross,
      platformFee,
      netPrizePool,
      platformFeePercentage
    }
  }
}

// Powers the homepage "Live Winners Arena" ticker — a real feed across every
// game type (H2H, Solo Earn, Tournament/Arena all write to this same
// game_history table on a win), instead of the hardcoded fake list it used
// to render. Always just the most recent N: as new wins come in, older ones
// naturally fall out of this window without needing to delete anything.
export async function getRecentWinners(limit: number = 30) {
  const { data, error } = await supabase
    .from('game_history')
    .select('id, game_name, winnings, played_at, users(username)')
    .eq('status', 'win')
    .gt('winnings', 0)
    .order('played_at', { ascending: false })
    .limit(limit)

  if (error) throw error

  return (data || []).map((row: any) => ({
    id: row.id,
    username: row.users?.username || 'Player',
    game: row.game_name,
    amountWon: Number(row.winnings),
    playedAt: row.played_at,
  }))
}

// ── Total payout stats ──────────────────────────────────────────────────
// Powers the "Total Payout" counters on the Solo Earn and Head-to-Head hubs
// (hero stat + per-game card pills). Totals only ever go up as people get paid.
//
// Everything is attributed by game SLUG, which never changes, and only then
// translated to the game's *current* title for the frontend. Matching on the
// title stored in game_history broke as soon as a game was renamed (old wins
// stayed under the old name and the card showed 0).
//   • Solo Earn  → soloearn_sessions (game_id = slug, payout, completed).
//   • H2H        → game_history wins, where game_name is a fixed label written
//                  by each game's service ("Chess", "8-Ball Pool", ...), mapped
//                  to its slug below. Arena / tournament payouts stay out.
// The result is cached briefly in memory so this stays cheap as history grows.
type PayoutBucket = { total: number; byGame: Record<string, number> }
type PayoutStats = { solo: PayoutBucket; h2h: PayoutBucket }

const PAYOUT_CACHE_MS = 20 * 1000
let payoutCache: { at: number; value: PayoutStats } | null = null

// game_history.game_name written by each H2H service → that game's slug.
// Add a line here when a new H2H game starts writing its own history label.
const H2H_HISTORY_NAME_TO_SLUG: Record<string, string> = {
  'chess': 'chess',
  'darts': 'darts',
  'ludo': 'ludo',
  '8-ball pool': 'pool',
  'emoji pop duel': 'emoji-pop',
}

export async function getPayoutStats(): Promise<PayoutStats> {
  if (payoutCache && Date.now() - payoutCache.at < PAYOUT_CACHE_MS) {
    return payoutCache.value
  }

  const { data: games, error: gamesErr } = await supabase
    .from('games')
    .select('title, slug, mode')
  if (gamesErr) throw gamesErr

  const titleBySlug = new Map<string, string>()
  const h2hSlugs = new Set<string>()
  const slugByTitle = new Map<string, string>()
  for (const g of (games ?? []) as any[]) {
    const title = String(g.title).trim().toLowerCase()
    titleBySlug.set(g.slug, title)
    slugByTitle.set(title, g.slug)
    if (g.mode === 'Head to Head') h2hSlugs.add(g.slug)
  }

  const solo: PayoutBucket = { total: 0, byGame: {} }
  const h2h: PayoutBucket = { total: 0, byGame: {} }
  const PAGE = 1000 // PostgREST caps a response at 1000 rows

  // ── Solo Earn: every completed session that paid out ──
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await supabase
      .from('soloearn_sessions')
      .select('game_id, payout')
      .eq('status', 'completed')
      .gt('payout', 0)
      .order('created_at', { ascending: true })
      .range(from, from + PAGE - 1)
    if (error) throw error
    if (!data || data.length === 0) break

    for (const row of data as any[]) {
      const amount = Number(row.payout) || 0
      if (amount <= 0) continue
      solo.total += amount
      // Current title when the game still exists; otherwise the slug itself.
      const key = titleBySlug.get(row.game_id) ?? String(row.game_id).toLowerCase()
      solo.byGame[key] = (solo.byGame[key] || 0) + amount
    }
    if (data.length < PAGE) break
  }

  // ── Head-to-Head: wins recorded in game_history ──
  for (let from = 0; ; from += PAGE) {
    const { data, error } = await supabase
      .from('game_history')
      .select('game_name, winnings')
      .eq('status', 'win')
      .gt('winnings', 0)
      .order('played_at', { ascending: true })
      .range(from, from + PAGE - 1)
    if (error) throw error
    if (!data || data.length === 0) break

    for (const row of data as any[]) {
      const name = String(row.game_name ?? '').trim().toLowerCase()
      const amount = Number(row.winnings) || 0
      if (!name || amount <= 0 || name.startsWith('solo:')) continue

      // Known label → slug; otherwise assume the label is the game's title.
      const slug = H2H_HISTORY_NAME_TO_SLUG[name] ?? slugByTitle.get(name)
      if (!slug || !h2hSlugs.has(slug)) continue

      const key = titleBySlug.get(slug)!
      h2h.total += amount
      h2h.byGame[key] = (h2h.byGame[key] || 0) + amount
    }
    if (data.length < PAGE) break
  }

  const value = { solo, h2h }
  payoutCache = { at: Date.now(), value }
  return value
}