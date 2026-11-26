import { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { Loader2 } from 'lucide-react';
import { ZASymbol } from '@/components/currency/ZASymbol';

interface ActionConfirmationModalProps {
  confirmingAction: { type: 'create' | 'join' | 'quick' | 'bot', stake: number, code?: string } | null;
  onCancel: () => void;
  onConfirm: () => void;
  isLoading: boolean;
}

const COPY = {
  join: { title: "Join match", cta: "Join" },
  quick: { title: "Find a player", cta: "Find player" },
  create: { title: "Create room", cta: "Create" },
  bot: { title: "Play computer", cta: "Play" },
} as const;

// One short confirmation: how much you put in, how much you can win, one warning.
const ActionConfirmationModal = ({ confirmingAction, onCancel, onConfirm, isLoading }: ActionConfirmationModalProps) => {
  const open = !!confirmingAction;
  // Lock page scroll behind the sheet while it is open.
  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = prev; };
  }, [open]);

  if (!confirmingAction) return null;
  const { type, stake } = confirmingAction;
  const copy = COPY[type];
  const win = Math.round(stake * 1.8);

  // Portal into <body> so it always sits above the top bar and bottom navigation on phones.
  return createPortal(
    <div className="fixed inset-0 z-[1000] flex items-end sm:items-center justify-center bg-black/55 backdrop-blur-sm sm:p-4" onClick={onCancel}>
      <div className="w-full sm:max-w-sm max-h-[92dvh] overflow-y-auto bg-white dark:bg-slate-950 rounded-t-3xl sm:rounded-3xl border border-slate-200 dark:border-white/10 shadow-2xl p-5 pb-[max(1.75rem,env(safe-area-inset-bottom))] sm:p-6" onClick={(e) => e.stopPropagation()}>
        <div className="mx-auto mb-4 h-1 w-10 rounded-full bg-slate-200 dark:bg-white/15 sm:hidden" />
        <h2 className="text-xl font-black tracking-tight text-slate-900 dark:text-white text-center">{copy.title}</h2>

        {stake > 0 ? (
          <div className="mt-4 grid grid-cols-2 gap-3">
            <div className="rounded-2xl bg-slate-100 dark:bg-white/5 p-4 text-center">
              <p className="text-xs font-bold uppercase tracking-wider text-slate-500">Your stake</p>
              <p className="mt-1 flex items-center justify-center gap-1 text-2xl font-black text-slate-900 dark:text-white"><ZASymbol className="text-base" />{stake}</p>
            </div>
            <div className="rounded-2xl bg-emerald-50 dark:bg-emerald-500/10 p-4 text-center">
              <p className="text-xs font-bold uppercase tracking-wider text-emerald-700 dark:text-emerald-300">You win</p>
              <p className="mt-1 flex items-center justify-center gap-1 text-2xl font-black text-emerald-700 dark:text-emerald-300"><ZASymbol className="text-base" />{win}</p>
            </div>
          </div>
        ) : (
          <p className="mt-4 rounded-2xl bg-slate-100 dark:bg-white/5 p-4 text-center font-bold text-slate-700 dark:text-slate-200">Free match — no stake</p>
        )}

        {stake > 0 && <p className="mt-3 text-center text-xs font-medium text-slate-500">Leaving mid-match forfeits your stake.</p>}

        <div className="mt-5 grid grid-cols-2 gap-3">
          <button onClick={onCancel} className="h-12 rounded-2xl border border-slate-300 dark:border-white/15 font-bold text-slate-700 dark:text-white active:scale-[0.98]">Cancel</button>
          <button onClick={onConfirm} disabled={isLoading}
            className="h-12 rounded-2xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white font-black shadow-lg shadow-indigo-600/25 active:scale-[0.98] flex items-center justify-center">
            {isLoading ? <Loader2 className="w-5 h-5 animate-spin" /> : copy.cta}
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
};

export default ActionConfirmationModal;