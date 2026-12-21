import { Landmark, AlertCircle, XCircle, Loader2, Clock } from "lucide-react";
import { ZASymbol } from "../currency/ZASymbol";
import type { BankAccount } from "@/api/profile.api";

interface ReqWithdrawProps {
  amount: number;
  account: BankAccount;
  isProcessing: boolean;
  error: string;
  onConfirm: () => void;
}

const ReqWithdraw = ({ amount, account, isProcessing, error, onConfirm }: ReqWithdrawProps) => {
  return (
    <div className="glass-card rounded-xl py-2 md:py-8 px-2 md:p-12 relative overflow-hidden border border-yellow-500/20 shadow-2xl">
      <div className="absolute -top-32 -left-32 w-64 h-64 bg-yellow-500/10 blur-[100px] rounded-full"></div>

      <h1 className="text-3xl md:text-5xl font-black text-slate-900 dark:text-white mb-2 relative z-10 tracking-tight text-center md:text-left">
        Confirm{" "}
        <span className="bg-clip-text text-transparent bg-linear-to-r from-yellow-400 via-amber-200 to-yellow-600">
          Withdrawal
        </span>
      </h1>
      <p className="text-slate-500 font-medium mb-10 relative z-10 text-center md:text-left text-xs md:text-sm">
        Check the details below. Make sure your account number is correct.
      </p>

      <div className="space-y-6 relative z-10">
        <div className="bg-slate-50 dark:bg-white/5 rounded-2xl px-3 py-4 md:p-6 border border-slate-200 dark:border-white/5 space-y-4">
          <div className="flex items-start justify-between gap-4">
            <span className="font-bold text-slate-700 dark:text-slate-300 uppercase text-[10px] tracking-widest pt-1">
              Pay to
            </span>
            <div className="flex items-start gap-2 text-right">
              <div>
                <p className="font-bold text-slate-900 dark:text-white text-sm">{account.bank_name}</p>
                <p className="font-bold text-slate-900 dark:text-white text-sm">{account.account_number}</p>
                <p className="text-xs text-slate-500 uppercase">{account.account_name}</p>
              </div>
              <Landmark size={18} className="text-yellow-500 mt-0.5 shrink-0" />
            </div>
          </div>

          <div className="h-px bg-slate-200 dark:bg-white/10" />

          <div className="flex items-center justify-between">
            <span className="font-black text-slate-900 dark:text-white uppercase tracking-widest text-xs">
              Amount
            </span>
            <div className="flex items-center gap-1.5">
              <ZASymbol className="text-xl md:text-2xl" />
              <span className="text-lg md:text-2xl font-black bg-clip-text text-transparent bg-linear-to-r from-yellow-400 via-amber-200 to-yellow-600 leading-none">
                {amount.toLocaleString()}
              </span>
            </div>
          </div>
        </div>

        <div className="bg-yellow-500/5 border border-yellow-500/20 rounded-xl px-3 py-3 flex gap-3 text-yellow-600 dark:text-yellow-500/90">
          <Clock className="shrink-0 size-5" />
          <p className="text-[11px] md:text-xs font-bold leading-relaxed">
            Your payment will be processed within 24 hours. The amount leaves your wallet now, and we will email you as
            soon as the money is sent.
          </p>
        </div>

        {error && (
          <div className="bg-red-500/10 border border-red-500/20 rounded-xl px-3 py-3 flex gap-3 text-red-500">
            <XCircle className="shrink-0" />
            <div>
              <p className="font-bold text-xs md:text-sm">Withdrawal not submitted</p>
              <p className="text-xs opacity-80 mt-1 font-medium">{error}</p>
            </div>
          </div>
        )}

        <button
          onClick={onConfirm}
          disabled={isProcessing}
          className="w-full bg-linear-to-r from-yellow-500 to-amber-600 text-white dark:text-background-dark py-3 md:py-4 rounded-xl font-black uppercase tracking-widest shadow-xl shadow-yellow-500/20 flex items-center justify-center gap-2 active:scale-[0.98] text-sm disabled:opacity-70 disabled:pointer-events-none"
        >
          {isProcessing ? (
            <>
              <Loader2 className="animate-spin" size={20} />
              <span>Submitting...</span>
            </>
          ) : (
            <span>{error ? "Try Again" : "Confirm Withdrawal"}</span>
          )}
        </button>

        <p className="flex items-center justify-center gap-1.5 text-[10px] text-slate-500 font-medium">
          <AlertCircle size={12} /> Withdrawals are sent to the account above only.
        </p>
      </div>
    </div>
  );
};

export default ReqWithdraw;