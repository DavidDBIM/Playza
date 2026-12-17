import { useState, type ReactNode } from "react";
import { MdShare, MdEmojiEvents, MdSentimentDissatisfied, MdBalance, MdStars } from "react-icons/md";
import { ZASymbol } from "@/components/currency/ZASymbol";
import ShareResultSheet from "./ShareResultSheet";
import { bigFigure, headlineOf, type ResultData, type ResultOutcome } from "./resultTypes";
import { resultGhost } from "./resultStyles";

// Dark, rich colours so white text stays readable.
const BAND: Record<ResultOutcome, string> = {
  win: "from-emerald-700 via-emerald-800 to-teal-900",
  loss: "from-slate-700 via-slate-800 to-slate-900",
  draw: "from-amber-700 via-orange-800 to-orange-900",
  score: "from-indigo-700 via-indigo-800 to-violet-900",
};
const ICON: Record<ResultOutcome, ReactNode> = {
  win: <MdEmojiEvents />, loss: <MdSentimentDissatisfied />, draw: <MdBalance />, score: <MdStars />,
};

// A little falling confetti for a win. Plain CSS, switched off for people who prefer less motion.
const Confetti = () => (
  <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden motion-reduce:hidden">
    <style>{`@keyframes plzFall{0%{transform:translateY(-14px) rotate(0);opacity:0}12%{opacity:1}100%{transform:translateY(260px) rotate(540deg);opacity:0}}`}</style>
    {Array.from({ length: 18 }).map((_, i) => (
      <span key={i} className="absolute top-0 block h-2.5 w-1.5 rounded-[1px]"
        style={{
          left: `${(i * 37 + 8) % 96}%`,
          background: ["#fde047", "#34d399", "#60a5fa", "#f472b6", "#fff"][i % 5],
          animation: `plzFall ${2.6 + (i % 5) * 0.45}s ease-in ${(i % 6) * 0.28}s infinite`,
        }} />
    ))}
  </div>
);

// The result screen for every mode: Head-to-Head, Solo Earn and tournament games.
// `children` holds the actions (Play again, Back…); the Share button is added underneath.
export default function MatchResultView({ data, children, syncing }: { data: ResultData; children?: ReactNode; syncing?: boolean }) {
  const [sharing, setSharing] = useState(false);
  const fig = bigFigure(data);

  return (
    <div className="mx-auto w-full max-w-md px-3 pb-28 pt-4 md:pb-10 md:pt-10">
      {syncing && <p className="mb-3 text-center text-xs font-bold text-slate-600 dark:text-slate-300">Updating your balance…</p>}

      <section className={`relative overflow-hidden rounded-[28px] bg-linear-to-br ${BAND[data.outcome]} p-6 text-white shadow-xl`}>
        {data.outcome === "win" && <Confetti />}
        <div aria-hidden className="pointer-events-none absolute -right-16 -top-16 size-56 rounded-full bg-white/10 blur-2xl" />

        <div className="relative flex items-center justify-between gap-3">
          <img src="/logo.webp" alt="Playza" className="h-6 w-auto" />
          <span className="max-w-[60%] truncate rounded-full bg-white/15 px-3 py-1 text-xs font-bold">{data.gameName}</span>
        </div>

        <div className="relative mt-7 flex items-center gap-3">
          <span className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-white/15 text-3xl">{ICON[data.outcome]}</span>
          <p className="text-sm font-black uppercase tracking-[0.28em]">{headlineOf(data)}</p>
        </div>

        <p className="relative mt-4 flex items-baseline gap-2 font-black tracking-tight">
          <span className="text-5xl">{fig.prefix}{fig.value}</span>
          {fig.unit === "ZA" ? <ZASymbol className="text-2xl" /> : <span className="text-xl font-bold text-white/85">pts</span>}
        </p>
        {data.detail && <p className="relative mt-2 text-sm font-semibold text-white/90">{data.detail}</p>}
      </section>

      {data.stats.length > 0 && (
        <div className={`mt-3 grid gap-3 ${data.stats.length >= 3 ? "grid-cols-3" : "grid-cols-2"}`}>
          {data.stats.map((s) => (
            <div key={s.label} className="min-w-0 rounded-2xl border border-slate-200 bg-white p-3.5 text-center dark:border-white/10 dark:bg-slate-900">
              <p className="text-[11px] font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">{s.label}</p>
              <p className="mt-1 truncate text-base font-black text-slate-900 dark:text-white">{s.value}</p>
            </div>
          ))}
        </div>
      )}

      <div className="mt-4 space-y-2.5">
        {children}
        <button onClick={() => setSharing(true)} className={resultGhost}><MdShare className="text-lg" /> Share result</button>
      </div>

      {sharing && <ShareResultSheet data={data} onClose={() => setSharing(false)} />}
    </div>
  );
}