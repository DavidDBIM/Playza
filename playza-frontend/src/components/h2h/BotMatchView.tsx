import { ArrowLeft } from 'lucide-react';
import { ZASymbol } from '@/components/currency/ZASymbol';

interface BotMatchViewProps {
  stakeValue: number;
  setStakeValue: (val: number) => void;
  customStake: string;
  setCustomStake: (val: string) => void;
  handleBotMatch: () => void;
  loading: boolean;
  setView: (view: 'hub' | 'quick' | 'invite' | 'bot') => void;
}

const BotMatchView = ({ stakeValue, setStakeValue, customStake, setCustomStake, handleBotMatch, loading, setView }: BotMatchViewProps) => (
  <div className="w-full max-w-md mx-auto px-4 py-2">
    <button onClick={() => setView("hub")} className="inline-flex items-center gap-1.5 text-sm font-bold text-slate-500 hover:text-slate-900 dark:hover:text-white mb-4">
      <ArrowLeft className="w-4 h-4" /> Back
    </button>
    <h2 className="text-2xl font-black tracking-tight text-slate-900 dark:text-white mb-4">Play computer</h2>

    <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 shadow-sm p-5 space-y-4">
      <p className="text-xs font-bold uppercase tracking-wider text-slate-500">Stake</p>
      <div className="grid grid-cols-3 gap-2.5">
        {[0, 50, 100].map((val) => {
          const on = stakeValue === val && !customStake;
          return (
            <button key={val} onClick={() => { setStakeValue(val); setCustomStake(''); }}
              className={`h-14 rounded-2xl font-black text-lg transition active:scale-95 ${on ? "bg-indigo-600 text-white shadow-md shadow-indigo-600/25" : "bg-slate-100 dark:bg-white/5 text-slate-800 dark:text-white"}`}>
              {val === 0 ? "Free" : val}
            </button>
          );
        })}
      </div>
      <div className="relative">
        <span className="absolute left-4 top-1/2 -translate-y-1/2"><ZASymbol className="text-sm" /></span>
        <input value={customStake} onChange={(e) => setCustomStake(e.target.value)} type="number" inputMode="numeric" placeholder="Other amount"
          className="w-full h-12 rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-black/30 pl-12 pr-4 font-bold text-slate-900 dark:text-white outline-none focus:border-indigo-500" />
      </div>
    </div>

    <button onClick={handleBotMatch} disabled={loading}
      className="mt-4 w-full h-14 rounded-2xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white text-base font-black shadow-lg shadow-indigo-600/25 active:scale-[0.98] flex items-center justify-center">
      {loading ? <span className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" /> : "Play computer"}
    </button>
  </div>
);

export default BotMatchView;