import { useEffect } from 'react';
import { NavLink, useParams } from 'react-router';
import { useQueryClient } from '@tanstack/react-query';
import type { UserProfile } from '@/context/auth';
import MatchResultView from '@/components/result/MatchResultView';
import { resultPrimary, resultGhost } from '@/components/result/resultStyles';
import { fmtNum, type ResultData } from '@/components/result/resultTypes';

interface H2HWinnerProps {
  room: {
    id: string;
    stake: number;
    winner_id?: string | null;
    host_id: string;
    guest_id?: string | null;
    host?: { id: string; username: string; avatar_url?: string | null } | null;
    guest?: { id: string; username: string; avatar_url?: string | null } | null;
  };
  user: UserProfile | null;
  localWinnerId?: string | null;
  isSyncing?: boolean;
  backTo?: string;
  backLabel?: string;
}

// The game's display name, from the URL slug (/h2h/<slug>/<roomId>).
const GAME_NAMES: Record<string, string> = {
  chess: 'Chess', ludo: 'Ludo', pool: '8-Ball Pool', darts: 'Darts', 'emoji-pop': 'Emoji Pop Duel',
  soccer: 'Soccer', 'speed-battle': 'Speed Battle', 'word-scramble': 'Word Scramble',
};
const prettySlug = (slug?: string) =>
  !slug ? 'Head-to-Head' : GAME_NAMES[slug] ?? slug.split('-').map((w) => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');

const H2HWinner = ({ room, user, localWinnerId, isSyncing, backTo = "/h2h", backLabel = "H2H Zone" }: H2HWinnerProps) => {
  // Every H2H arena (chess, ludo, soccer, pool, emoji-pop, darts…) renders this screen while still on a route
  // like /h2h/chess/<roomId>, so the game just played is read from the URL. "Play again" re-queues for THAT game.
  const { gameType } = useParams<{ gameType?: string }>();
  const nextBattleTo = gameType ? `/h2h/${gameType}` : backTo;

  const queryClient = useQueryClient();
  useEffect(() => {
    if (document.fullscreenElement) {
      document.exitFullscreen().catch(() => {});
    }
    // The payout / draw refund was credited server-side the moment the match ended —
    // refresh the balance everywhere so the new amount shows right away.
    const refresh = () => {
      queryClient.invalidateQueries({ queryKey: ['wallet'] });
      queryClient.invalidateQueries({ queryKey: ['profile'] });
    };
    refresh();
    const t = window.setTimeout(refresh, 1800);
    return () => window.clearTimeout(t);
  }, [queryClient]);

  const finalWinnerId = room.winner_id || localWinnerId;
  const isWinner = finalWinnerId === user?.id;
  const isDraw = !finalWinnerId;

  const totalPrize = room.stake * 2;
  const platformFee = totalPrize * 0.1;
  const winningAmount = totalPrize - platformFee;
  // Draw: both players get their stake back minus the 10% platform fee.
  const drawFee = room.stake * 0.1;
  const drawRefund = room.stake - drawFee;

  const rival = room.host_id === user?.id ? room.guest : room.host;
  const rivalName = rival?.username || 'Computer';

  const data: ResultData = {
    outcome: isWinner ? 'win' : isDraw ? 'draw' : 'loss',
    mode: 'h2h',
    gameName: prettySlug(gameType),
    playerName: user?.username,
    amount: isWinner ? winningAmount : isDraw ? drawRefund : room.stake,
    detail: isDraw ? 'Stake returned minus 10% fee' : `vs ${rivalName}`,
    stats: isWinner
      ? [{ label: 'Stake', value: `ZA ${fmtNum(room.stake)}` }, { label: 'Fee (10%)', value: `ZA ${fmtNum(platformFee)}` }]
      : isDraw
        ? [{ label: 'Stake', value: `ZA ${fmtNum(room.stake)}` }, { label: 'Fee (10%)', value: `ZA ${fmtNum(drawFee)}` }]
        : [{ label: 'Stake lost', value: `ZA ${fmtNum(room.stake)}` }, { label: 'Rival', value: rivalName }],
  };

  return (
    <MatchResultView data={data} syncing={isSyncing}>
      <NavLink to={nextBattleTo} className={resultPrimary}>Play again</NavLink>
      <NavLink to={backTo} className={resultGhost}>{backLabel}</NavLink>
    </MatchResultView>
  );
};

export default H2HWinner;