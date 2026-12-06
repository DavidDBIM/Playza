import { useState } from "react";
import { MdEmojiEvents, MdMilitaryTech, MdGroupAdd, MdLock } from "react-icons/md";
import { Link, useSearchParams } from "react-router";
import { useAuth } from "@/context/auth";
import GameLeaderboard from "@/components/leaderboards/GameLeaderboard";
import ReferralLeaderboard from "@/components/leaderboards/ReferralLeaderboard";
import LoyaltyLeaderboard from "@/components/leaderboards/LoyaltyLeaderboard";
import { LeaderBoardSkeleton } from "@/components/skeletons/LeaderBoardSkeleton";
import SEO from "@/components/SEO";

const TABS = [
  { id: "Games", icon: MdEmojiEvents, label: "Games" },
  { id: "Loyalty", icon: MdMilitaryTech, label: "Loyalty" },
  { id: "Referral", icon: MdGroupAdd, label: "Referrers" },
] as const;

const LeaderBoard = () => {
  const { user, isLoading } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const tabParam = searchParams.get("tab");
  const [activeTab, setActiveTab] = useState<string>(tabParam && TABS.some((t) => t.id === tabParam) ? tabParam : "Games");

  if (isLoading) return <LeaderBoardSkeleton />;

  return (
    <section className="relative min-w-0 flex-1 pb-28 md:pb-12">
      <SEO
        title="Leaderboard – Top Players"
        description="See the top players on Playza. Compete in games and tournaments to climb the tournament, loyalty and referral leaderboards."
        url="/leaderboard"
        keywords="playza leaderboard, top players worldwide, gaming rankings, loyalty points leaderboard"
      />

      <div className="mx-auto w-full max-w-3xl space-y-4 px-3 pt-2 sm:px-4">
        <div>
          <h1 className="text-2xl font-black tracking-tight text-slate-900 dark:text-white md:text-3xl">Leaderboard</h1>
          <p className="mt-1 text-sm font-medium text-slate-600 dark:text-slate-300">See who's on top and where you stand</p>
        </div>

        <div role="tablist" className="flex gap-1 rounded-2xl bg-slate-100 p-1 dark:bg-white/5">
          {TABS.map(({ id, icon: Icon, label }) => {
            const on = activeTab === id;
            return (
              <button key={id} role="tab" aria-selected={on}
                onClick={() => { setActiveTab(id); setSearchParams({ tab: id }); }}
                className={`flex h-12 min-w-0 flex-1 items-center justify-center gap-1.5 rounded-xl px-1 text-[13px] font-black transition sm:text-sm ${on ? "bg-white text-slate-900 shadow-sm dark:bg-slate-800 dark:text-white" : "text-slate-600 dark:text-slate-300"}`}>
                <Icon className={`shrink-0 text-lg max-[339px]:hidden ${on ? "text-[#2f5bff] dark:text-blue-300" : ""}`} />
                <span className="truncate">{label}</span>
              </button>
            );
          })}
        </div>

        {user ? (
          <div>
            {activeTab === "Games" && <GameLeaderboard />}
            {activeTab === "Loyalty" && <LoyaltyLeaderboard />}
            {activeTab === "Referral" && <ReferralLeaderboard />}
          </div>
        ) : (
          <div className="rounded-3xl border border-slate-200 bg-white p-8 text-center shadow-[0_10px_34px_-16px_rgba(15,23,42,0.22)] dark:border-white/10 dark:bg-slate-900">
            <div className="mx-auto flex size-16 items-center justify-center rounded-2xl bg-[#2f5bff]/10 text-3xl text-[#2f5bff] dark:text-blue-300"><MdLock /></div>
            <h2 className="mt-4 text-xl font-black tracking-tight text-slate-900 dark:text-white">Log in to see the rankings</h2>
            <p className="mx-auto mt-1 max-w-xs text-sm font-medium text-slate-600 dark:text-slate-300">Track your rank against the best players on Playza.</p>
            <div className="mt-6 grid gap-3">
              <Link to="/registration?view=login" className="flex h-12 items-center justify-center rounded-2xl bg-[#2f5bff] text-sm font-black text-white">Log in</Link>
              <Link to="/registration?view=signup" className="flex h-12 items-center justify-center rounded-2xl border border-slate-300 text-sm font-bold text-slate-800 dark:border-white/20 dark:text-white">Create account</Link>
            </div>
          </div>
        )}
      </div>
    </section>
  );
};

export default LeaderBoard;