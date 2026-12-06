import { useState, useMemo } from "react";
import { MdChevronLeft, MdChevronRight, MdMilitaryTech, MdSearchOff } from "react-icons/md";
import { useAuth } from "@/context/auth";
import { useLoyaltyLeaderboard } from "@/hooks/useLeaderboard";
import { Podium, RankList, BoardSearch, EmptyState, BoardLoading, type BoardEntry } from "./leaderboardUI";

const PAGE_SIZE = 30;
// A search looks across the top 100 (there is no search-by-name endpoint); paging goes as deep as you like.
const SEARCH_LIMIT = 100;

const Points = ({ v }: { v: number }) => (
  <span>{v.toLocaleString()} <span className="text-[11px] font-bold text-slate-600 dark:text-slate-300">pts</span></span>
);

const LoyaltyLeaderboard = () => {
  const { user } = useAuth();
  const [searchQuery, setSearchQuery] = useState("");
  const [page, setPage] = useState(0); // 0-indexed
  const [jumpValue, setJumpValue] = useState("");

  const isSearching = searchQuery.trim().length > 0;
  const { data, isLoading, isFetching } = useLoyaltyLeaderboard("all", isSearching ? SEARCH_LIMIT : PAGE_SIZE, isSearching ? 0 : page * PAGE_SIZE);

  const entries: BoardEntry[] = useMemo(() => {
    const list = data ?? [];
    const shown = isSearching ? list.filter((u) => u.username.toLowerCase().includes(searchQuery.trim().toLowerCase())) : list;
    return shown.map((u) => ({
      key: u.user_id, rank: u.rank, name: u.username, avatar: u.avatar_url,
      value: <Points v={u.pza_points} />, isMe: u.user_id === user?.id,
    }));
  }, [data, isSearching, searchQuery, user?.id]);

  const showPodium = !isSearching && page === 0 && entries.length >= 3;
  const podium = showPodium ? entries.slice(0, 3) : [];
  const rest = showPodium ? entries.slice(3) : entries;
  const me = entries.find((e) => e.isMe);

  const handleJump = () => {
    const rank = parseInt(jumpValue, 10);
    if (isNaN(rank) || rank < 1) return;
    setPage(Math.floor((rank - 1) / PAGE_SIZE));
    setJumpValue("");
  };

  return (
    <div className="space-y-4">
      <p className="px-1 text-sm font-semibold text-slate-600 dark:text-slate-300">Earn points by playing, winning and being active on Playza.</p>
      <BoardSearch value={searchQuery} onChange={(v) => { setSearchQuery(v); setPage(0); }} placeholder="Search players" />

      {me && (
        <div className="flex items-center justify-between rounded-2xl bg-[#2f5bff] px-4 py-3 text-white shadow-lg shadow-[#2f5bff]/20">
          <span className="text-sm font-bold">Your rank</span>
          <span className="text-lg font-black">#{me.rank}</span>
        </div>
      )}

      {isLoading ? <BoardLoading /> : entries.length === 0 ? (
        <EmptyState icon={isSearching ? <MdSearchOff /> : <MdMilitaryTech />} title={isSearching ? "No players found" : "No rankings yet"} hint={isSearching ? `Nobody matches "${searchQuery}" in the top ${SEARCH_LIMIT}.` : "Check back soon."} />
      ) : (
        <>
          {showPodium && <Podium entries={podium} />}
          <div className={isFetching ? "opacity-60 transition-opacity" : "transition-opacity"}><RankList entries={rest} /></div>

          {!isSearching && (
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <button onClick={() => setPage((p) => Math.max(0, p - 1))} disabled={page === 0 || isFetching}
                  className="flex h-11 items-center gap-1 rounded-2xl border border-slate-300 px-4 text-sm font-bold text-slate-800 disabled:opacity-40 dark:border-white/20 dark:text-white"><MdChevronLeft /> Prev</button>
                <span className="text-sm font-semibold text-slate-600 dark:text-slate-300">#{page * PAGE_SIZE + 1}–{page * PAGE_SIZE + PAGE_SIZE}</span>
                <button onClick={() => setPage((p) => p + 1)} disabled={(data?.length ?? 0) < PAGE_SIZE || isFetching}
                  className="flex h-11 items-center gap-1 rounded-2xl border border-slate-300 px-4 text-sm font-bold text-slate-800 disabled:opacity-40 dark:border-white/20 dark:text-white">Next <MdChevronRight /></button>
              </div>
              <form onSubmit={(e) => { e.preventDefault(); handleJump(); }} className="flex gap-2">
                <input value={jumpValue} onChange={(e) => setJumpValue(e.target.value.replace(/\D/g, ""))} inputMode="numeric" placeholder="Jump to rank, e.g. 250"
                  className="h-12 min-w-0 flex-1 rounded-2xl border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-900 outline-none placeholder:text-slate-500 focus:border-[#2f5bff] dark:border-white/15 dark:bg-slate-950 dark:text-white dark:placeholder:text-slate-400" />
                <button type="submit" className="h-12 rounded-2xl bg-[#2f5bff] px-5 text-sm font-black text-white active:scale-[0.98]">Go</button>
              </form>
            </div>
          )}
        </>
      )}
    </div>
  );
};

export default LoyaltyLeaderboard;