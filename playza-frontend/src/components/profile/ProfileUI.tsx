import { useEffect, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { MdClose, MdLock } from "react-icons/md";

// Pop-up used by every Profile dialog. It is rendered straight into <body> so it always sits above
// the app's top bar and bottom navigation (inside the page it got stacked underneath them on phones).
export const SheetModal = ({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) => {
  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKey);
    return () => { document.body.style.overflow = prev; window.removeEventListener("keydown", onKey); };
  }, [onClose]);

  return createPortal(
    <div className="fixed inset-0 z-[1000] flex items-end sm:items-center justify-center bg-black/55 backdrop-blur-sm sm:p-4" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        onClick={(e) => e.stopPropagation()}
        className="w-full sm:max-w-md max-h-[92dvh] overflow-y-auto rounded-t-3xl sm:rounded-3xl bg-white dark:bg-slate-950 border border-slate-200 dark:border-white/10 shadow-2xl p-5 sm:p-6 pb-[max(1.5rem,env(safe-area-inset-bottom))]"
      >
        <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-slate-200 dark:bg-white/15 sm:hidden" />
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-xl font-black tracking-tight text-slate-900 dark:text-white">{title}</h3>
          <button onClick={onClose} aria-label="Close" className="size-10 rounded-full bg-slate-100 dark:bg-white/10 text-slate-600 dark:text-slate-200 flex items-center justify-center active:scale-95">
            <MdClose className="text-xl" />
          </button>
        </div>
        {children}
      </div>
    </div>,
    document.body,
  );
};

export const Switch = ({ checked, onChange, label }: { checked: boolean; onChange: (v: boolean) => void; label: string }) => (
  <button
    type="button"
    role="switch"
    aria-checked={checked}
    aria-label={label}
    onClick={() => onChange(!checked)}
    className={`relative h-8 w-14 shrink-0 rounded-full transition-colors ${checked ? "bg-[#2f5bff]" : "bg-slate-300 dark:bg-slate-600"}`}
  >
    <span className={`absolute top-1 left-1 size-6 rounded-full bg-white shadow transition-transform ${checked ? "translate-x-6" : ""}`} />
  </button>
);

export const Field = ({ label, locked, error, children }: { label: string; locked?: boolean; error?: string; children: ReactNode }) => (
  <label className="block">
    <span className="mb-1.5 flex items-center gap-1.5 text-xs font-bold text-slate-600 dark:text-slate-300">
      {label}
      {locked && <MdLock className="text-[11px] text-slate-400" aria-label="locked" />}
    </span>
    {children}
    {error && <span className="mt-1 block text-xs font-semibold text-red-500">{error}</span>}
  </label>
);

export const SectionTitle = ({ title, hint }: { title: string; hint?: string }) => (
  <div className="mb-3 px-1">
    <h3 className="text-lg font-black tracking-tight text-slate-900 dark:text-white">{title}</h3>
    {hint && <p className="mt-0.5 text-sm font-medium text-slate-500 dark:text-slate-400">{hint}</p>}
  </div>
);