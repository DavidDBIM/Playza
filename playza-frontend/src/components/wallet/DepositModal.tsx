import { useState, useEffect } from "react";
import { Wallet, X, ArrowRight, ShieldCheck } from "lucide-react";
import { useNavigate } from "react-router";
import { ZASymbol } from "../currency/ZASymbol";
import { calculateDepositFee, MIN_DEPOSIT } from "@/lib/depositFee";

interface DepositModalProps {
  onClose: () => void;
}

const QUICK_AMOUNTS = [1000, 2000, 5000, 10000];

const DepositModal = ({ onClose }: DepositModalProps) => {
  const navigate = useNavigate();
  const [amount, setAmount] = useState<string>("");

  useEffect(() => {
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = "unset";
    };
  }, []);

  const numericAmount = Number(amount) || 0;
  const isValid = numericAmount >= MIN_DEPOSIT;
  const fee = isValid ? calculateDepositFee(numericAmount) : 0;
  const total = numericAmount + fee;

  const handleAmountChange = (val: string) => {
    if (val === "" || /^\d+$/.test(val)) {
      setAmount(val);
    }
  };

  const handleContinue = () => {
    if (!isValid) return;
    onClose();
    setTimeout(() => {
      navigate(`/wallet/deposit?amount=${numericAmount}`);
    }, 50);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/90 backdrop-blur-xl p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        className="relative w-full sm:max-w-md glass-card rounded-t-3xl sm:rounded-2xl border border-primary/20 overflow-hidden animate-in slide-in-from-bottom-8 duration-300"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="absolute -top-24 -right-24 size-56 bg-primary/20 rounded-full blur-[80px] pointer-events-none" />

        <button
          onClick={onClose}
          aria-label="Close"
          className="absolute top-4 right-4 p-2 rounded-xl bg-slate-100 md:hover:bg-slate-200 dark:bg-slate-800 md:dark:hover:bg-slate-700 text-slate-500 md:hover:text-slate-900 dark:text-slate-400 md:dark:hover:text-white z-20"
        >
          <X size={18} />
        </button>

        <div className="relative z-10 p-5 md:p-8 space-y-6">
          <div className="flex items-center gap-3">
            <div className="size-12 rounded-2xl bg-primary/15 border border-primary/30 flex items-center justify-center shrink-0">
              <Wallet className="text-primary size-6" />
            </div>
            <div>
              <h2 className="text-xl md:text-2xl font-black text-slate-900 dark:text-white uppercase tracking-tight leading-none">
                Add <span className="text-primary">Funds</span>
              </h2>
              <p className="text-xs text-slate-500 mt-1">Top up your Playza wallet instantly</p>
            </div>
          </div>

          <div className="space-y-3">
            <label className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-500">
              Enter amount
            </label>
            <div className="relative group">
              <span className="absolute left-4 top-1/2 -translate-y-1/2 opacity-60 md:group-focus-within:opacity-100">
                <ZASymbol className="text-2xl" />
              </span>
              <input
                type="text"
                inputMode="numeric"
                autoFocus
                value={amount}
                onChange={(e) => handleAmountChange(e.target.value)}
                className="w-full bg-slate-50 dark:bg-white/5 border-2 border-slate-200 dark:border-white/10 rounded-2xl py-4 pl-14 pr-4 text-3xl font-black text-slate-900 dark:text-white placeholder:text-slate-300 dark:placeholder:text-slate-700 outline-none focus:border-primary/60 transition-colors"
                placeholder="0"
              />
            </div>

            <div className="grid grid-cols-4 gap-2">
              {QUICK_AMOUNTS.map((val) => (
                <button
                  key={val}
                  onClick={() => setAmount(val.toString())}
                  className={`py-2.5 rounded-xl text-xs font-black border transition-colors ${
                    numericAmount === val
                      ? "bg-primary text-background dark:text-background-dark border-primary"
                      : "bg-slate-100 dark:bg-white/5 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-white/10 md:hover:border-primary/40"
                  }`}
                >
                  {val >= 1000 ? `${val / 1000}K` : val}
                </button>
              ))}
            </div>

            {amount !== "" && !isValid && (
              <p className="text-xs font-bold text-amber-500 flex items-center gap-1">
                Minimum deposit is <ZASymbol className="scale-75" />
                {MIN_DEPOSIT}
              </p>
            )}
          </div>

          {isValid && (
            <div className="rounded-2xl bg-slate-50 dark:bg-white/5 border border-slate-200 dark:border-white/10 p-4 space-y-2 text-sm animate-in fade-in duration-200">
              <div className="flex items-center justify-between text-slate-500">
                <span>Added to wallet</span>
                <span className="flex items-center gap-1 font-bold text-slate-900 dark:text-white">
                  <ZASymbol className="scale-75" />
                  {numericAmount.toLocaleString()}
                </span>
              </div>
              <div className="flex items-center justify-between text-slate-500">
                <span>Processing fee</span>
                <span className="flex items-center gap-1 font-bold">
                  <ZASymbol className="scale-75" />
                  {fee.toLocaleString()}
                </span>
              </div>
              <div className="h-px bg-slate-200 dark:bg-white/10" />
              <div className="flex items-center justify-between font-black text-slate-900 dark:text-white">
                <span>You pay</span>
                <span className="flex items-center gap-1 text-primary">
                  <ZASymbol className="scale-90" />
                  {total.toLocaleString()}
                </span>
              </div>
            </div>
          )}

          <button
            onClick={handleContinue}
            disabled={!isValid}
            className="w-full bg-primary text-background dark:text-background-dark py-4 rounded-2xl font-black uppercase tracking-widest md:hover:bg-primary/90 flex items-center justify-center gap-3 disabled:opacity-40 disabled:pointer-events-none group text-sm transition-all"
          >
            <span>Continue</span>
            <ArrowRight className="md:group-hover:translate-x-1 transition-transform size-4" />
          </button>

          <p className="flex items-center justify-center gap-1.5 text-[11px] text-slate-500 font-medium text-center">
            <ShieldCheck size={14} className="text-emerald-500 shrink-0" />
            Secured by Paystack. Pay by card, bank transfer or USSD.
          </p>
        </div>
      </div>
    </div>
  );
};

export default DepositModal;