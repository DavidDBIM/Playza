import { useState, useMemo } from "react";
import { Link } from "react-router";
import { MdGroupAdd, MdSearchOff, MdChevronRight } from "react-icons/md";
import { useAuth } from "@/context/auth";
import { useReferralLeaderboard } from "@/hooks/useLeaderboard";
import { Podium, RankList, BoardSearch, EmptyState, BoardLoading, type BoardEntry } from "./leaderboardUI";

const Referrals = ({ v }: { v: number }) => (
  <span>{v.toLocaleString()} <span className="text-[11px] font-bold text-slate-600 dark:text-slate-300">{v === 1 ? "friend" : "friends"}</span></span>
);

const ReferralLeaderboard = () => {
  const { user } = useAuth();
  const [searchQuery, setSearchQuery] = useState("");
  const { data, isLoading } = useReferralLeaderboard("all", 100);

  const all: BoardEntry[] = useMemo(() => (data ?? []).map((u) => ({
    key: u.user_id, rank: u.rank, name: u.username, avatar: u.avatar_url,
    value: <Referrals v={u.total_referrals} />, isMe: u.user_id === user?.id,
  })), [data, user?.id]);

  // plain text match (no regular expression, so typing symbols like "(" can't break the page)
  const q = searchQuery.trim().toLowerCase();
  const entries = q ? all.filter((e) => e.name.toLowerCase().includes(q)) : all;
  const showPodium = !q && all.length >= 3;
  const podium = showPodium ? all.slice(0, 3) : [];
  const rest = showPodium ? all.slice(3) : entries;
  const me = all.find((e) => e.isMe);

  return (
    <div className="space-y-4">
      <p className="px-1 text-sm font-semibold text-slate-600 dark:text-slate-300">The players who have brought the most friends to Playza.</p>
      <BoardSearch value={searchQuery} onChange={setSearchQuery} placeholder="Search referrers" />

      {me && (
        <div className="flex items-center justify-between rounded-2xl bg-[#2f5bff] px-4 py-3 text-white shadow-lg shadow-[#2f5bff]/20">
          <span className="text-sm font-bold">Your rank</span>
          <span className="text-lg font-black">#{me.rank}</span>
        </div>
      )}

      {isLoading ? <BoardLoading /> : entries.length === 0 ? (
        <EmptyState icon={q ? <MdSearchOff /> : <MdGroupAdd />} title={q ? "No referrers found" : "No referrers yet"} hint={q ? `Nobody matches "${searchQuery}".` : "Be the first. Invite friends and climb the board."} />
      ) : (
        <>
          {showPodium && <Podium entries={podium} />}
          <RankList entries={rest} />
        </>
      )}

      <Link to="/referral" className="flex items-center justify-between rounded-3xl border border-amber-200 bg-amber-50 p-4 active:scale-[0.99] dark:border-amber-400/30 dark:bg-amber-500/10">
        <span>
          <span className="block font-black text-slate-900 dark:text-white">Want to climb?</span>
          <span className="mt-0.5 block text-sm font-semibold text-slate-700 dark:text-slate-200">Invite friends and earn ZA for each one.</span>
        </span>
        <MdChevronRight className="text-2xl text-amber-600 dark:text-amber-300" />
      </Link>
    </div>
  );
};

export default ReferralLeaderboard;