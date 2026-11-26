import { useEffect } from "react";
import { createPortal } from "react-dom";
import { X, Globe, Link2, ChevronRight } from "lucide-react";

interface GameModeModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectMode: (mode: "quick" | "invite" | "bot") => void;
}

// Two clear choices, one short line each. Bottom sheet on phones, centred card
// on desktop; works on white and dark backgrounds.
const GameModeModal = ({ isOpen, onClose, onSelectMode }: GameModeModalProps) => {
  // Lock page scroll behind the sheet while it is open.
  useEffect(() => {
    if (!isOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = prev; };
  }, [isOpen]);

  if (!isOpen) return null;

  const options = [
    { mode: "quick" as const, title: "Online player", sub: "Play someone live", Icon: Globe, tone: "bg-indigo-600 text-white" },
    { mode: "invite" as const, title: "Invite friend", sub: "Share a private code", Icon: Link2, tone: "bg-emerald-600 text-white" },
  ];

  // Rendered into <body> (a portal) so the sheet always sits above the app's top bar and
  // bottom navigation — inside the page it was being stacked underneath them on phones.
  return createPortal(
    <div className="fixed inset-0 z-[1000] flex items-end sm:items-center justify-center bg-black/55 backdrop-blur-sm sm:p-4" onClick={onClose}>
      <div
        className="w-full sm:max-w-sm max-h-[92dvh] overflow-y-auto bg-white dark:bg-slate-950 rounded-t-3xl sm:rounded-3xl border border-slate-200 dark:border-white/10 shadow-2xl p-5 pb-[max(1.75rem,env(safe-area-inset-bottom))] sm:p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mx-auto mb-4 h-1 w-10 rounded-full bg-slate-200 dark:bg-white/15 sm:hidden" />
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-xl font-black text-slate-900 dark:text-white tracking-tight">Play with</h3>
          <button onClick={onClose} aria-label="Close" className="p-2 rounded-full bg-slate-100 dark:bg-white/10 text-slate-500 dark:text-slate-300 active:scale-95">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="space-y-3">
          {options.map(({ mode, title, sub, Icon, tone }) => (
            <button
              key={mode}
              onClick={() => { onSelectMode(mode); onClose(); }}
              className="w-full flex items-center gap-4 rounded-2xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/5 p-4 text-left active:scale-[0.98] hover:border-indigo-300 dark:hover:border-indigo-400/40 transition"
            >
              <span className={`w-12 h-12 shrink-0 rounded-2xl flex items-center justify-center ${tone}`}>
                <Icon className="w-6 h-6" />
              </span>
              <span className="flex-1 min-w-0">
                <span className="block text-base font-black text-slate-900 dark:text-white">{title}</span>
                <span className="block text-sm font-medium text-slate-500 dark:text-slate-400">{sub}</span>
              </span>
              <ChevronRight className="w-5 h-5 text-slate-400 shrink-0" />
            </button>
          ))}
        </div>
      </div>
    </div>,
    document.body,
  );
};

export default GameModeModal;