import { useState, type ReactNode } from "react";
import { FaCrown } from "react-icons/fa";
import { MdSearch, MdClose } from "react-icons/md";

/* ── Avatar (falls back to the player's initial when the image is missing or fails) ── */
export const Avatar = ({ src, name, size = 44, ring }: { src?: string | null; name: string; size?: number; ring?: string }) => {
  const [failed, setFailed] = useState(false);
  const initial = (name || "?").charAt(0).toUpperCase();
  const showImg = !!src && !failed && !src.includes("default-avatar");
  return (
    <span
      className="relative inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-linear-to-br from-[#2f5bff] to-cyan-400 font-black text-white"
      style={{ width: size, height: size, fontSize: size * 0.42, boxShadow: ring ? `0 0 0 3px ${ring}` : undefined }}
    >
      {showImg ? <img src={src!} alt="" loading="lazy" onError={() => setFailed(true)} className="h-full w-full object-cover" /> : initial}
    </span>
  );
};

/* ── Podium ─────────────────────────────────────────────────────────────── */
export interface BoardEntry {
  key: string;
  rank: number;
  name: string;
  avatar?: string | null;
  value: ReactNode; // main figure (score, points, referrals)
  sub?: ReactNode; // optional second line (e.g. prize)
  isMe?: boolean;
}

const MEDAL = {
  1: { ring: "#f5b301", pedestal: "from-amber-200 to-amber-400 dark:from-amber-300 dark:to-amber-500", h: 92 },
  2: { ring: "#94a3b8", pedestal: "from-slate-200 to-slate-400 dark:from-slate-300 dark:to-slate-500", h: 68 },
  3: { ring: "#cd7f32", pedestal: "from-orange-200 to-orange-400 dark:from-orange-300 dark:to-orange-500", h: 50 },
} as const;

const PodiumSlot = ({ e }: { e: BoardEntry }) => {
  const m = MEDAL[e.rank as 1 | 2 | 3];
  const first = e.rank === 1;
  return (
    <div className="flex min-w-0 flex-1 flex-col items-center">
      <div className="relative">
        {first && <FaCrown className="absolute -top-5 left-1/2 -translate-x-1/2 text-2xl text-amber-500 drop-shadow" aria-hidden />}
        <Avatar src={e.avatar} name={e.name} size={first ? 76 : 58} ring={m.ring} />
      </div>
      <p className={`mt-2 w-full truncate text-center text-sm font-black ${e.isMe ? "text-[#2f5bff] dark:text-blue-300" : "text-slate-900 dark:text-white"}`}>
        {e.name}{e.isMe ? " (you)" : ""}
      </p>
      <div className="mt-0.5 text-center text-[13px] font-black leading-tight text-slate-700 dark:text-slate-200">{e.value}</div>
      {e.sub && <div className="mt-0.5 text-center text-[11px] font-bold leading-tight text-amber-700 dark:text-amber-300">{e.sub}</div>}
      <div className={`mt-2 flex w-full items-start justify-center rounded-t-2xl bg-linear-to-b pt-2 ${m.pedestal}`} style={{ height: m.h }}>
        <span className="text-3xl font-black text-slate-900/80">{e.rank}</span>
      </div>
    </div>
  );
};

export const Podium = ({ entries }: { entries: BoardEntry[] }) => {
  if (entries.length === 0) return null;
  const by = (r: number) => entries.find((e) => e.rank === r);
  const order = [by(2), by(1), by(3)];
  return (
    <div className="relative overflow-hidden rounded-3xl border border-slate-200 bg-linear-to-b from-indigo-50 via-white to-white px-3 pb-0 pt-9 dark:border-white/10 dark:from-slate-900 dark:via-slate-900 dark:to-slate-950 sm:px-6">
      <div aria-hidden className="pointer-events-none absolute left-1/2 top-0 h-44 w-72 -translate-x-1/2 rounded-full bg-amber-300/30 blur-3xl dark:bg-amber-400/10" />
      <div className="relative flex items-end gap-2 sm:gap-4">
        {order.map((e, i) => (e ? <PodiumSlot key={e.key} e={e} /> : <div key={i} className="flex-1" />))}
      </div>
    </div>
  );
};

/* ── A single ranked row ─────────────────────────────────────────────────── */
export const RankRow = ({ e }: { e: BoardEntry }) => {
  const medal = e.rank <= 3 ? MEDAL[e.rank as 1 | 2 | 3] : null;
  return (
    <div className={`flex items-center gap-3 px-4 py-3 ${e.isMe ? "bg-[#2f5bff]/6 dark:bg-[#2f5bff]/15" : ""}`}>
      <span
        className={`flex size-9 shrink-0 items-center justify-center rounded-xl text-sm font-black ${medal ? "text-slate-900" : "bg-slate-100 text-slate-700 dark:bg-white/10 dark:text-slate-200"}`}
        style={medal ? { background: `linear-gradient(135deg, ${medal.ring}55, ${medal.ring})` } : undefined}
      >
        {e.rank}
      </span>
      <Avatar src={e.avatar} name={e.name} size={40} />
      <div className="min-w-0 flex-1">
        <p className={`flex items-center gap-2 truncate text-[15px] font-bold ${e.isMe ? "text-[#2f5bff] dark:text-blue-300" : "text-slate-900 dark:text-white"}`}>
          <span className="truncate">{e.name}</span>
          {e.isMe && <span className="shrink-0 rounded-full bg-[#2f5bff] px-2 py-0.5 text-[10px] font-black text-white">You</span>}
        </p>
        {e.sub && <p className="mt-0.5 text-xs font-semibold text-amber-700 dark:text-amber-300">{e.sub}</p>}
      </div>
      <div className="shrink-0 text-right text-[15px] font-black text-slate-900 dark:text-white">{e.value}</div>
    </div>
  );
};

export const RankList = ({ entries }: { entries: BoardEntry[] }) =>
  entries.length === 0 ? null : (
    <div className="divide-y divide-slate-100 overflow-hidden rounded-3xl border border-slate-200 bg-white dark:divide-white/10 dark:border-white/10 dark:bg-slate-900">
      {entries.map((e) => <RankRow key={e.key} e={e} />)}
    </div>
  );

/* ── Search box ──────────────────────────────────────────────────────────── */
export const BoardSearch = ({ value, onChange, placeholder }: { value: string; onChange: (v: string) => void; placeholder: string }) => (
  <div className="relative">
    <MdSearch className="absolute left-4 top-1/2 -translate-y-1/2 text-xl text-slate-500 dark:text-slate-400" />
    <input
      value={value}
      onChange={(e) => onChange(e.target.value)}
      placeholder={placeholder}
      className="h-12 w-full rounded-2xl border border-slate-200 bg-white pl-11 pr-11 text-sm font-semibold text-slate-900 outline-none placeholder:text-slate-500 focus:border-[#2f5bff] focus:ring-2 focus:ring-[#2f5bff]/20 dark:border-white/15 dark:bg-slate-950 dark:text-white dark:placeholder:text-slate-400"
    />
    {value && (
      <button onClick={() => onChange("")} aria-label="Clear search" className="absolute right-2 top-1/2 flex size-9 -translate-y-1/2 items-center justify-center rounded-xl text-slate-500 dark:text-slate-300">
        <MdClose className="text-lg" />
      </button>
    )}
  </div>
);

/* ── Empty / loading states ──────────────────────────────────────────────── */
export const EmptyState = ({ icon, title, hint, action }: { icon: ReactNode; title: string; hint?: string; action?: ReactNode }) => (
  <div className="rounded-3xl border border-dashed border-slate-300 px-6 py-12 text-center dark:border-white/20">
    <div className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-slate-100 text-3xl text-slate-500 dark:bg-white/10 dark:text-slate-300">{icon}</div>
    <p className="mt-3 text-base font-black text-slate-900 dark:text-white">{title}</p>
    {hint && <p className="mx-auto mt-1 max-w-xs text-sm font-medium text-slate-600 dark:text-slate-300">{hint}</p>}
    {action && <div className="mt-4">{action}</div>}
  </div>
);

export const BoardLoading = () => (
  <div className="flex justify-center py-16">
    <div className="size-9 animate-spin rounded-full border-[3px] border-[#2f5bff] border-t-transparent" />
  </div>
);