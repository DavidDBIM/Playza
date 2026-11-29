import { useState } from "react";
import { MdSearch, MdChevronLeft, MdChevronRight, MdHistory } from "react-icons/md";
import { useGameHistory, useGameStats } from "@/hooks/profile/useProfile";
import { ZASymbol } from "@/components/currency/ZASymbol";
import type { GameHistoryItem } from "@/api/profile.api";
import HistoryRow from "./HistoryRow";
import { groupByDay, resultOf } from "./historyUtils";

const LIMIT = 10;
const card = "rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10";

const Overview = () => {
  const [page, setPage] = useState(1);
  const [filterBy, setFilterBy] = useState<"all" | "win" | "loss">("all");
  const [search, setSearch] = useState("");

  const { data: historyData, isLoading, isError, error } = useGameHistory(page, LIMIT);
  const { data: lifetime } = useGameStats();
  const history = historyData?.history ?? [];
  const total = historyData?.total ?? 0;
  const totalPages = Math.ceil(total / LIMIT);


  const filtered = history.filter((m: GameHistoryItem) => {
    const okSearch = (m.game_name || "").toLowerCase().includes(search.toLowerCase());
    const r = resultOf(m);
    if (filterBy === "win") return okSearch && r.win;
    if (filterBy === "loss") return okSearch && r.loss;
    return okSearch;
  });

  const played = lifetime?.total_games ?? total;
  const stats: { label: string; value: React.ReactNode; tone?: string }[] = [
    { label: "Games", value: played ? played.toLocaleString() : "–" },
    { label: "Wins", value: lifetime ? lifetime.wins.toLocaleString() : "–", tone: "text-emerald-700 dark:text-emerald-400" },
    { label: "Win rate", value: lifetime && lifetime.wins + lifetime.losses > 0 ? `${lifetime.win_rate}%` : "–" },
    { label: "Total won", value: lifetime ? <span className="inline-flex items-center gap-1"><ZASymbol className="text-base" />{lifetime.total_won.toLocaleString()}</span> : "–" },
  ];

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {stats.map((s) => (
          <div key={s.label} className={`${card} p-4`}>
            <p className={`text-2xl font-black tracking-tight ${s.tone ?? "text-slate-900 dark:text-white"}`}>{s.value}</p>
            <p className="mt-0.5 text-[11px] font-bold uppercase tracking-wider text-slate-500">{s.label}</p>
          </div>
        ))}
      </div>

      <section className="space-y-3">
        <h3 className="text-lg font-black text-slate-900 dark:text-white">Recent games</h3>
        <div className="flex flex-col sm:flex-row gap-2.5">
          <div className="flex rounded-2xl bg-slate-100 dark:bg-white/5 p-1 sm:w-64">
            {([["all", "All"], ["win", "Wins"], ["loss", "Losses"]] as const).map(([key, label]) => (
              <button key={key} onClick={() => { setFilterBy(key); setPage(1); }}
                className={`flex-1 h-10 rounded-xl text-sm font-bold transition ${filterBy === key ? "bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-sm" : "text-slate-500"}`}>{label}</button>
            ))}
          </div>
          <div className="relative flex-1">
            <MdSearch className="absolute left-3.5 top-1/2 -translate-y-1/2 text-lg text-slate-400" />
            <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search games"
              className="w-full h-12 sm:h-[48px] pl-10 pr-3 rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-black/30 text-sm font-semibold text-slate-900 dark:text-white placeholder:text-slate-500 dark:placeholder:text-slate-400 outline-none focus:border-[#2f5bff]" />
          </div>
        </div>

        <div className={`${card} overflow-hidden`}>
          {isLoading ? (
            <div className="p-12 flex justify-center"><div className="size-8 border-[3px] border-[#2f5bff] border-t-transparent rounded-full animate-spin" /></div>
          ) : isError ? (
            <div className="p-8 text-center"><p className="font-bold text-red-600">Couldn't load your games</p><p className="mt-1 text-xs text-slate-500 break-all">{(error as Error)?.message}</p></div>
          ) : filtered.length === 0 ? (
            <div className="p-12 text-center"><MdHistory className="mx-auto text-4xl text-slate-300" /><p className="mt-2 text-sm font-bold text-slate-500">No games yet</p></div>
          ) : (
            groupByDay(filtered).map((g) => (
              <div key={g.label}>
                <p className="px-4 pt-3 pb-1 text-[11px] font-bold uppercase tracking-wider text-slate-400">{g.label}</p>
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
      </section>
    </div>
  );
};

export default Overview;