import type { GameHistoryItem } from "@/api/profile.api";
import { ZASymbol } from "@/components/currency/ZASymbol";
import { resultOf, cleanName } from "./historyUtils";

const H2H_NAMES = ["chess", "darts", "ludo", "8-ball pool", "pool", "emoji pop duel", "soccer", "speed battle", "word scramble"];

const PALETTE = [
  ["#ede9fe", "#6d28d9"], ["#d1fae5", "#047857"], ["#fef3c7", "#b45309"], ["#fce7f3", "#be185d"],
  ["#dbeafe", "#1d4ed8"], ["#ccfbf1", "#0f766e"], ["#ffedd5", "#c2410c"], ["#e0e7ff", "#4338ca"],
] as const;

// One match: icon, game, mode, time, score — and on the right the payout and result.
const HistoryRow = ({ m }: { m: GameHistoryItem }) => {
  const { draw, win } = resultOf(m);
  const raw = m.game_name || "Tournament";
  const name = cleanName(raw);
  const solo = /^solo:/i.test(raw);
  const mode = solo ? "Solo" : H2H_NAMES.includes(name.toLowerCase()) ? "Head to head" : null;
  const [bg, fg] = PALETTE[[...name].reduce((a, c) => a + c.charCodeAt(0), 0) % PALETTE.length];
  const initials = name.split(/\s+/).slice(0, 2).map((w) => w[0]).join("").toUpperCase();
  const time = new Date(m.played_at).toLocaleTimeString("en-NG", { hour: "numeric", minute: "2-digit" });

  const pill = win ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300" : draw ? "bg-amber-100 text-amber-700 dark:bg-amber-500/20 dark:text-amber-300" : "bg-slate-100 text-slate-600 dark:bg-white/10 dark:text-slate-300";
  const label = win ? "Won" : draw ? "Draw" : "Lost";

  return (
    <div className="flex items-center gap-3 px-4 py-3.5">
      <div className="size-11 shrink-0 rounded-xl flex items-center justify-center text-sm font-black" style={{ background: bg, color: fg }}>{initials}</div>
      <div className="min-w-0 flex-1">
        <p className="truncate text-[15px] font-bold text-slate-900 dark:text-white">{name}</p>
        <p className="mt-0.5 flex flex-wrap items-center gap-x-1.5 text-xs font-medium text-slate-500">
          {mode && <span className="rounded-md bg-slate-100 dark:bg-white/10 px-1.5 py-0.5 text-[10px] font-bold text-slate-600 dark:text-slate-300">{mode}</span>}
          <span>{time}</span>
          {m.score ? <span>· Score {m.score.toLocaleString()}</span> : null}
        </p>
      </div>
      <div className="shrink-0 text-right">
        {m.winnings > 0 ? (
          <p className={`flex items-center justify-end gap-1 text-[15px] font-black ${win ? "text-emerald-700 dark:text-emerald-400" : "text-amber-700 dark:text-amber-400"}`}>+<ZASymbol className="text-xs" />{m.winnings.toLocaleString()}</p>
        ) : (
          <p className="text-sm font-bold text-slate-500 dark:text-slate-400">{draw ? "Stake returned" : "No payout"}</p>
        )}
        <span className={`mt-1 inline-block rounded-full px-2.5 py-0.5 text-[10px] font-bold ${pill}`}>{label}</span>
      </div>
    </div>
  );
};

export default HistoryRow;