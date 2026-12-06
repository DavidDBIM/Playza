import { useMemo, useState, useEffect } from "react";
import { format } from "date-fns";
import { MdKeyboardArrowDown, MdEmojiEvents, MdSportsEsports, MdSearchOff } from "react-icons/md";
import { ZASymbol } from "@/components/currency/ZASymbol";
import { useAuth } from "@/context/auth";
import { useGames, useGameSessions, useSessionLeaderboard } from "@/hooks/gamesession/useGameSession";
import type { Game } from "@/types/types";
import { calculateDistributionCurve } from "@/utils/payoutDistribution";
import { Podium, RankList, BoardSearch, EmptyState, BoardLoading, type BoardEntry } from "./leaderboardUI";

interface Session {
  id: string;
  title: string;
  start_time: string;
  end_time: string;
  status: string;
  pool_amount: number;
  entry_fee: number;
}

interface LeaderboardRow {
  id: string;
  user_id: string;
  best_score: number;
  attempts: number;
  users: { username: string; avatar_url: string };
}

const STATUS_CLS: Record<string, string> = {
  active: "bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300",
  upcoming: "bg-blue-100 text-blue-700 dark:bg-blue-500/20 dark:text-blue-300",
};
const statusCls = (s: string) => STATUS_CLS[s] ?? "bg-slate-100 text-slate-600 dark:bg-white/10 dark:text-slate-300";

/* Picks the live session automatically, and lets people switch sessions. */
function SessionPicker({ gameId, selectedSessionId, onSelect }: {
  gameId: string;
  selectedSessionId: string | null;
  onSelect: (id: string, pool: number, fee: number, title?: string) => void;
}) {
  const { data, isLoading } = useGameSessions(gameId);
  const sessions: Session[] = useMemo(() => data?.sessions || [], [data]);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (sessions.length > 0 && !selectedSessionId) {
      const now = Date.now();
      const live = sessions.find((s) => now >= new Date(s.start_time).getTime() && now <= new Date(s.end_time).getTime()) || sessions[0];
      onSelect(live.id, live.pool_amount, live.entry_fee, live.title);
    }
  }, [sessions, selectedSessionId, onSelect]);

  if (isLoading) return <BoardLoading />;
  if (sessions.length === 0) return <EmptyState icon={<MdEmojiEvents />} title="No tournaments yet" hint="Check back when this game has a tournament running." />;

  const current = sessions.find((s) => s.id === selectedSessionId);
  return (
    <div className="space-y-2">
      <button onClick={() => setOpen((o) => !o)} aria-expanded={open}
        className="flex w-full items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-3 text-left active:scale-[0.99] dark:border-white/15 dark:bg-slate-900">
        <span className="min-w-0">
          <span className="block text-[11px] font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">Tournament</span>
          <span className="block truncate font-black text-slate-900 dark:text-white">{current?.title || "Standard Tournament"}</span>
        </span>
        <span className="flex shrink-0 items-center gap-2">
          {current && <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold capitalize ${statusCls(current.status)}`}>{current.status}</span>}
          <MdKeyboardArrowDown className={`text-2xl text-slate-500 transition-transform dark:text-slate-300 ${open ? "rotate-180" : ""}`} />
        </span>
      </button>
      {open && (
        <div className="max-h-64 divide-y divide-slate-100 overflow-y-auto rounded-2xl border border-slate-200 bg-white dark:divide-white/10 dark:border-white/15 dark:bg-slate-900">
          {sessions.map((s) => (
            <button key={s.id} onClick={() => { onSelect(s.id, s.pool_amount, s.entry_fee, s.title); setOpen(false); }}
              className={`flex w-full items-center justify-between gap-3 px-4 py-3 text-left ${s.id === selectedSessionId ? "bg-[#2f5bff]/6 dark:bg-[#2f5bff]/15" : ""}`}>
              <span className="min-w-0">
                <span className="block truncate font-bold text-slate-900 dark:text-white">{s.title || "Standard Tournament"}</span>
                <span className="block text-xs font-medium text-slate-600 dark:text-slate-300">{format(new Date(s.start_time), "MMM dd, yyyy")}</span>
              </span>
              <span className={`shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-bold capitalize ${statusCls(s.status)}`}>{s.status}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

function SessionBoard({ sessionId, myId, prizePool, entryFee, platformFeePercent }: {
  sessionId: string; myId?: string; prizePool: number; entryFee: number; platformFeePercent: number;
}) {
  const { data, isLoading } = useSessionLeaderboard(sessionId);
  const rows: LeaderboardRow[] = useMemo(() => data?.leaderboard || [], [data]);

  const netPool = prizePool * (1 - platformFeePercent / 100);
  const estimatedPlayers = entryFee > 0 ? Math.max(1, Math.floor(prizePool / entryFee)) : 1;
  const curve = useMemo(() => calculateDistributionCurve(estimatedPlayers), [estimatedPlayers]);

  const entries: BoardEntry[] = useMemo(() => rows.map((p, i) => {
    const rank = i + 1;
    const prize = curve && rank <= curve.length && netPool > 0 ? curve[rank - 1] * netPool : 0;
    return {
      key: p.id, rank, name: p.users?.username || "Player", avatar: p.users?.avatar_url, isMe: p.user_id === myId,
      value: <span>{p.best_score.toLocaleString()} <span className="text-[11px] font-bold text-slate-600 dark:text-slate-300">pts</span></span>,
      sub: prize > 0
        ? <span className="inline-flex items-center gap-1"><ZASymbol className="text-[10px]" />{prize.toLocaleString(undefined, { maximumFractionDigits: 2 })}</span>
        : <span className="text-slate-600 dark:text-slate-300">{p.attempts} {p.attempts === 1 ? "attempt" : "attempts"}</span>,
    };
  }), [rows, netPool, myId, curve]);

  if (isLoading) return <BoardLoading />;
  if (entries.length === 0) return <EmptyState icon={<MdEmojiEvents />} title="No scores yet" hint="Nobody has set a score in this tournament. Be the first." />;

  const showPodium = entries.length >= 3;
  return (
    <div className="space-y-4">
      {showPodium && <Podium entries={entries.slice(0, 3)} />}
      <RankList entries={showPodium ? entries.slice(3) : entries} />
    </div>
  );
}

function GameLeaderboard() {
  const { user } = useAuth();
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedGameId, setSelectedGameId] = useState<string | null>(null);
  const [session, setSession] = useState<{ id: string | null; pool: number; fee: number }>({ id: null, pool: 0, fee: 100 });

  const { data: gamesData, isLoading: gamesLoading } = useGames();
  const allGames: Game[] = useMemo(() => gamesData?.games || [], [gamesData]);

  const filteredGames = useMemo(() => {
    const arena = allGames.filter((g) => g.mode?.toLowerCase() === "arena");
    const q = searchQuery.trim().toLowerCase();
    return q ? arena.filter((g) => g.title.toLowerCase().includes(q)) : arena;
  }, [allGames, searchQuery]);

  // The user has to pick a game, so a visit to this page doesn't fire session + leaderboard requests.
  const activeGame = filteredGames.find((g) => g.id === selectedGameId) ?? null;

  return (
    <div className="space-y-4">
      <p className="px-1 text-sm font-semibold text-slate-600 dark:text-slate-300">Pick a game to see who is leading its tournament.</p>
      <BoardSearch value={searchQuery} onChange={setSearchQuery} placeholder="Search games" />

      {gamesLoading ? <BoardLoading /> : filteredGames.length === 0 ? (
        <EmptyState icon={<MdSearchOff />} title={searchQuery ? "No games found" : "No tournament games yet"} hint={searchQuery ? `Nothing matches "${searchQuery}".` : undefined} />
      ) : (
        <>
          <div className="-mx-3 flex snap-x gap-2.5 overflow-x-auto px-3 pb-1 no-scrollbar sm:mx-0 sm:px-0">
            {filteredGames.map((g) => {
              const on = g.id === activeGame?.id;
              return (
                <button key={g.id} onClick={() => { setSelectedGameId(g.id); setSession({ id: null, pool: 0, fee: 100 }); }} aria-pressed={on}
                  className={`flex shrink-0 snap-start items-center gap-2.5 rounded-2xl border py-2 pl-2 pr-4 transition active:scale-[0.98] ${on ? "border-[#2f5bff] bg-[#2f5bff] text-white shadow-lg shadow-[#2f5bff]/25" : "border-slate-200 bg-white text-slate-900 dark:border-white/15 dark:bg-slate-900 dark:text-white"}`}>
                  <img src={g.thumbnail_url || g.thumbnail} alt="" loading="lazy" className="size-10 rounded-xl bg-slate-100 object-cover dark:bg-slate-800" />
                  <span className="max-w-32 truncate text-sm font-black">{g.title}</span>
                </button>
              );
            })}
          </div>

          {!activeGame ? (
            <EmptyState icon={<MdSportsEsports />} title="Choose a game" hint="Tap a game above to see its rankings and prizes." />
          ) : (
            <div className="space-y-4">
              <SessionPicker gameId={activeGame.id} selectedSessionId={session.id} onSelect={(id, pool, fee) => setSession({ id, pool, fee: fee || 100 })} />

              {session.id && (
                <>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-white/10 dark:bg-slate-900">
                      <p className="text-[11px] font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">Prize pool</p>
                      <p className="mt-0.5 flex items-center gap-1 text-xl font-black text-slate-900 dark:text-white"><ZASymbol className="text-sm" />{session.pool.toLocaleString()}</p>
                    </div>
                    <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-white/10 dark:bg-slate-900">
                      <p className="text-[11px] font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">Entry fee</p>
                      <p className="mt-0.5 flex items-center gap-1 text-xl font-black text-slate-900 dark:text-white"><ZASymbol className="text-sm" />{session.fee.toLocaleString()}</p>
                    </div>
                  </div>
                  <SessionBoard sessionId={session.id} myId={user?.id} prizePool={session.pool} entryFee={session.fee} platformFeePercent={activeGame.platform_fee_percentage || 10} />
                </>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
}

export default GameLeaderboard;