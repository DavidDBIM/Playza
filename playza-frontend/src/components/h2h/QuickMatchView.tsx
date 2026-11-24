import { ArrowLeft, Swords } from 'lucide-react';
import { ZASymbol } from '@/components/currency/ZASymbol';
import { timeAgo } from '@/utils/time-ago';
import type { ChessRoom } from '@/types/chess';

interface QuickMatchViewProps {
  publicRooms: ChessRoom[];
  quickViewMode: 'list' | 'create';
  setQuickViewMode: (mode: 'list' | 'create') => void;
  stakeValue: number;
  setStakeValue: (val: number) => void;
  customStake: string;
  setCustomStake: (val: string) => void;
  handleQuickMatch: () => void;
  setConfirmingAction: (action: { type: 'create' | 'join' | 'quick' | 'bot', stake: number, code?: string } | null) => void;
  isBtnLoading: boolean;
  setView: (view: 'hub' | 'quick' | 'invite' | 'bot') => void;
}

const card = "rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 shadow-sm p-5";

const QuickMatchView = ({
  publicRooms, quickViewMode, setQuickViewMode, stakeValue, setStakeValue, customStake, setCustomStake,
  handleQuickMatch, setConfirmingAction, isBtnLoading, setView,
}: QuickMatchViewProps) => {
  const stake = parseInt(customStake) || stakeValue;
  const showList = quickViewMode === 'list' && publicRooms.length > 0;

  return (
    <div className="w-full max-w-md mx-auto px-4 py-2">
      <button onClick={() => setView("hub")} className="inline-flex items-center gap-1.5 text-sm font-bold text-slate-500 hover:text-slate-900 dark:hover:text-white mb-4">
        <ArrowLeft className="w-4 h-4" /> Back
      </button>

      <h2 className="text-2xl font-black tracking-tight text-slate-900 dark:text-white mb-4">Online player</h2>

      {showList ? (
        <div className="space-y-3">
          <div className="space-y-2.5 max-h-96 overflow-y-auto no-scrollbar">
            {publicRooms.map((room) => (
              <button
                key={room.id}
                onClick={() => setConfirmingAction({ type: 'join', stake: room.stake, code: room.code })}
                className="w-full flex items-center gap-3 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 p-3 text-left active:scale-[0.98] hover:border-indigo-300 transition"
              >
                <img src={room.host?.avatar_url || `https://api.dicebear.com/7.x/bottts/svg?seed=${room.host?.username}`} alt="" loading="lazy" className="w-11 h-11 rounded-xl object-cover bg-slate-100" />
                <span className="flex-1 min-w-0">
                  <span className="block font-bold text-slate-900 dark:text-white truncate">{room.host?.username || "Player"}</span>
                  <span className="block text-xs font-medium text-slate-500">{timeAgo(room.created_at)}</span>
                </span>
                <span className="text-right">
                  <span className="flex items-center justify-end gap-1 font-black text-slate-900 dark:text-white"><ZASymbol className="text-xs" />{room.stake}</span>
                  <span className="text-xs font-medium text-slate-500">stake</span>
                </span>
                <span className="w-9 h-9 rounded-xl bg-indigo-600 text-white flex items-center justify-center"><Swords size={16} /></span>
              </button>
            ))}
          </div>
          <div className="grid grid-cols-2 gap-3 pt-1">
            <button onClick={() => setQuickViewMode('create')} className="h-12 rounded-2xl border border-slate-300 dark:border-white/15 font-bold text-slate-800 dark:text-white active:scale-[0.98]">New match</button>
            <button onClick={handleQuickMatch} className="h-12 rounded-2xl bg-indigo-600 text-white font-bold active:scale-[0.98]">Find player</button>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          <div className={card}>
            <p className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-3">Stake</p>
            <div className="grid grid-cols-3 gap-2.5">
              {[100, 200, 500].map((val) => {
                const on = stakeValue === val && !customStake;
                return (
                  <button key={val} onClick={() => { setStakeValue(val); setCustomStake(''); }}
                    className={`h-14 rounded-2xl font-black text-lg transition active:scale-95 ${on ? "bg-indigo-600 text-white shadow-md shadow-indigo-600/25" : "bg-slate-100 dark:bg-white/5 text-slate-800 dark:text-white"}`}>
                    {val}
                  </button>
                );
              })}
            </div>
            <div className="relative mt-3">
              <span className="absolute left-4 top-1/2 -translate-y-1/2"><ZASymbol className="text-sm" /></span>
              <input value={customStake} onChange={(e) => setCustomStake(e.target.value)} type="number" inputMode="numeric" placeholder="Other amount"
                className="w-full h-12 rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-black/30 pl-12 pr-4 font-bold text-slate-900 dark:text-white outline-none focus:border-indigo-500" />
            </div>
            <div className="mt-4 flex items-center justify-between rounded-2xl bg-emerald-50 dark:bg-emerald-500/10 px-4 py-3">
              <span className="text-sm font-bold text-emerald-800 dark:text-emerald-300">You win</span>
              <span className="flex items-center gap-1 text-lg font-black text-emerald-700 dark:text-emerald-300"><ZASymbol className="text-sm" />{Math.round(stake * 1.8)}</span>
            </div>
          </div>

          <button onClick={handleQuickMatch} disabled={isBtnLoading}
            className="w-full h-14 rounded-2xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white text-base font-black shadow-lg shadow-indigo-600/25 active:scale-[0.98] flex items-center justify-center gap-2">
            {isBtnLoading ? <span className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" /> : "Find online player"}
          </button>

          {publicRooms.length > 0 && (
            <button onClick={() => setQuickViewMode('list')} className="w-full text-sm font-bold text-indigo-600 dark:text-indigo-400 py-1">See players waiting ({publicRooms.length})</button>
          )}
        </div>
      )}
    </div>
  );
};

export default QuickMatchView;