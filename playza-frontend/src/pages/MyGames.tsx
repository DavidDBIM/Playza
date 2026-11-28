import { useState, useMemo } from "react";
import { NavLink } from "react-router";
import { MdSearch, MdChevronLeft, MdChevronRight, MdRefresh, MdHistory, MdClose } from "react-icons/md";
import { useGameHistory } from "@/hooks/profile/useProfile";
import { ZASymbol } from "@/components/currency/ZASymbol";
import { useAuth } from "@/context/auth";
import HistoryRow from "@/components/profile/HistoryRow";
import { groupByDay, resultOf } from "@/components/profile/historyUtils";
import SEO from "@/components/SEO";

const LIMIT = 15;
const card = "rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10";
type Filter = "all" | "win" | "loss" | "draw";

const MyGames = () => {
  const { user } = useAuth();
  const [page, setPage] = useState(1);
  const [filterBy, setFilterBy] = useState<Filter>("all");
  const [searchQuery, setSearchQuery] = useState("");

  const { data: historyData, isLoading, isError, error, refetch, isFetching } = useGameHistory(page, LIMIT);
  // Totals are worked out from your latest 50 games so they don't change as you page through the list.
  const { data: recentData } = useGameHistory(1, 50);

  const history = useMemo(() => historyData?.history ?? [], [historyData]);
  const total = historyData?.total ?? 0;
  const totalPages = historyData?.total_pages ?? Math.ceil(total / LIMIT);

  const recent = useMemo(() => recentData?.history ?? [], [recentData]);
  const wins = useMemo(() => recent.filter((m) => resultOf(m).win).length, [recent]);
  const winRate = recent.length ? Math.round((wins / recent.length) * 100) : 0;
  const totalWon = useMemo(() => recent.reduce((s, m) => s + (m.winnings || 0), 0), [recent]);

  const filtered = useMemo(() => history.filter((m) => {
    const okSearch = (m.game_name || "").toLowerCase().includes(searchQuery.toLowerCase());
    const r = resultOf(m);
    if (filterBy === "win") return okSearch && r.win;
    if (filterBy === "loss") return okSearch && r.loss;
    if (filterBy === "draw") return okSearch && r.draw;
    return okSearch;
  }), [history, searchQuery, filterBy]);

  const reset = () => { setSearchQuery(""); setFilterBy("all"); setPage(1); };
  const filtersOn = filterBy !== "all" || searchQuery !== "";

  const tabs: [Filter, string][] = [["all", "All"], ["win", "Wins"], ["loss", "Losses"], ["draw", "Draws"]];

  return (
    <div className="relative flex-1 min-w-0 pb-28 md:pb-12">
      <SEO title="My Games" description="Your Playza game history, results and payouts." url="/my-games" noIndex />

      <div className="mx-auto w-full max-w-4xl px-3 sm:px-4 pt-2 space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h1 className="text-2xl md:text-3xl font-black tracking-tight text-slate-900 dark:text-white">My Games</h1>
            <p className="mt-1 text-sm font-medium text-slate-500">Your matches, results and payouts</p>
          </div>
          {user && (
            <button onClick={() => refetch()} disabled={isFetching} aria-label="Refresh" className="size-11 shrink-0 rounded-2xl border border-slate-300 dark:border-white/15 flex items-center justify-center text-slate-700 dark:text-white active:scale-95">
              <MdRefresh className={`text-xl ${isFetching ? "animate-spin" : ""}`} />
            </button>
          )}
        </div>

        {!user ? (
          <div className={`${card} p-10 text-center`}>
            <MdHistory className="mx-auto text-5xl text-slate-300" />
            <p className="mt-3 text-lg font-black text-slate-900 dark:text-white">Log in to see your games</p>
            <NavLink to="/registration?view=login" className="mt-4 inline-flex h-12 items-center rounded-2xl bg-[#2f5bff] px-8 text-sm font-black text-white">Log in</NavLink>
          </div>
        ) : (
          <>
            <div className="grid grid-cols-3 gap-3">
              <div className="col-span-3 rounded-3xl bg-[#2f5bff] p-5 text-white shadow-lg shadow-[#2f5bff]/20">
                <p className="text-xs font-bold uppercase tracking-wider text-blue-100">Total won</p>
                <p className="mt-1 flex items-center gap-2 text-4xl font-black tracking-tight"><ZASymbol className="text-2xl" />{totalWon.toLocaleString()}</p>
                <p className="mt-1 text-xs font-medium text-blue-100">From your latest {recent.length || 0} games</p>
              </div>
              {[{ l: "Played", v: total.toLocaleString(), t: "" }, { l: "Wins", v: wins.toLocaleString(), t: "text-emerald-600" }, { l: "Win rate", v: `${winRate}%`, t: "" }].map((s) => (
                <div key={s.l} className={`${card} p-4 text-center`}>
                  <p className={`text-2xl font-black tracking-tight ${s.t || "text-slate-900 dark:text-white"}`}>{s.v}</p>
                  <p className="mt-0.5 text-[11px] font-bold uppercase tracking-wider text-slate-500">{s.l}</p>
                </div>
              ))}
            </div>

            <div className="flex rounded-2xl bg-slate-100 dark:bg-white/5 p-1">
              {tabs.map(([key, label]) => (
                <button key={key} onClick={() => { setFilterBy(key); setPage(1); }}
                  className={`flex-1 h-11 rounded-xl text-sm font-bold transition ${filterBy === key ? "bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-sm" : "text-slate-500"}`}>{label}</button>
              ))}
            </div>

            <div className="relative">
              <MdSearch className="absolute left-4 top-1/2 -translate-y-1/2 text-xl text-slate-400" />
              <input value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} placeholder="Search games"
                className="w-full h-12 pl-11 pr-4 rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-black/30 text-sm font-semibold text-slate-900 dark:text-white outline-none focus:border-[#2f5bff]" />
            </div>

            <div className={`${card} overflow-hidden`}>
              {isLoading ? (
                <div className="p-14 flex justify-center"><div className="size-8 border-[3px] border-[#2f5bff] border-t-transparent rounded-full animate-spin" /></div>
              ) : isError ? (
                <div className="p-8 text-center"><p className="font-bold text-red-600">Couldn't load your games</p><p className="mt-1 text-xs text-slate-500 break-all">{(error as Error)?.message}</p>
                  <button onClick={() => refetch()} className="mt-4 h-11 px-6 rounded-2xl bg-[#2f5bff] text-sm font-black text-white">Try again</button></div>
              ) : filtered.length === 0 ? (
                <div className="p-14 text-center">
                  <MdHistory className="mx-auto text-5xl text-slate-300" />
                  <p className="mt-2 text-base font-bold text-slate-600 dark:text-slate-300">{filtersOn ? "No matches for this filter" : "No games yet"}</p>
                  {filtersOn && <button onClick={reset} className="mt-3 inline-flex items-center gap-1 text-sm font-bold text-[#2f5bff]"><MdClose /> Clear filters</button>}
                </div>
              ) : (
                groupByDay(filtered).map((g) => (
                  <div key={g.label}>
                    <p className="px-4 pt-4 pb-1 text-[11px] font-bold uppercase tracking-wider text-slate-400">{g.label}</p>
                    <div className="divide-y divide-slate-100 dark:divide-white/5">{g.items.map((m) => <HistoryRow key={m.id} m={m} />)}</div>
                  </div>
                ))
              )}
            </div>

            {totalPages > 1 && (
              <div className="flex items-center justify-between">
                <button onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={page === 1} className="h-11 px-4 rounded-2xl border border-slate-300 dark:border-white/15 text-sm font-bold flex items-center gap-1 disabled:opacity-40"><MdChevronLeft /> Prev</button>
                <span className="text-sm font-semibold text-slate-500">Page {page} of {totalPages}</span>
                <button onClick={() => setPage((p) => Math.min(totalPages, p + 1))} disabled={page === totalPages} className="h-11 px-4 rounded-2xl border border-slate-300 dark:border-white/15 text-sm font-bold flex items-center gap-1 disabled:opacity-40">Next <MdChevronRight /></button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
};

export default MyGames;