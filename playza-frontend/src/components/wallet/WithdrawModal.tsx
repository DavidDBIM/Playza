import { useState, useEffect } from "react";
import { X, ArrowRight, Landmark, CheckCircle2, Plus, Clock } from "lucide-react";
import { useNavigate } from "react-router";
import { ZASymbol } from "../currency/ZASymbol";
import { useWallet } from "@/hooks/wallet/useWallet";
import { useBankAccounts } from "@/hooks/profile/useProfile";
import { AddPaymentMethodModal } from "../profile/AddPaymentMethodModal";

interface WithdrawModalProps {
  onClose: () => void;
}

const MIN_WITHDRAWAL = 500;

const WithdrawModal = ({ onClose }: WithdrawModalProps) => {
  const navigate = useNavigate();
  const { data: wallet } = useWallet();
  const { data: accounts, isLoading, refetch } = useBankAccounts();

  const [amount, setAmount] = useState<string>("");
  const [selectedId, setSelectedId] = useState<string>("");
  const [showAdd, setShowAdd] = useState(false);

  const balance = Number(wallet?.balance || 0);
  const numericAmount = Number(amount) || 0;

  useEffect(() => {
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = "unset";
    };
  }, []);

  // Default to the primary account (or the first) until the user picks another.
  const defaultId = accounts && accounts.length > 0 ? (accounts.find((a) => a.is_primary) ?? accounts[0]).id : "";
  const activeId = selectedId || defaultId;

  const handleAmountChange = (val: string) => {
    if (val === "" || /^\d+$/.test(val)) setAmount(val);
  };

  const tooLow = amount !== "" && numericAmount < MIN_WITHDRAWAL;
  const tooHigh = numericAmount > balance;
  const canContinue = !!activeId && numericAmount >= MIN_WITHDRAWAL && !tooHigh;

  const handleContinue = () => {
    if (!canContinue) return;
    onClose();
    setTimeout(() => {
      navigate(`/wallet/withdraw?amount=${numericAmount}&account=${activeId}`);
    }, 50);
  };

  return (
    <>
      <div
        className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/90 backdrop-blur-xl p-0 sm:p-4"
        onClick={onClose}
      >
        <div
          className="relative w-full sm:max-w-md bg-white dark:bg-slate-900 glass-card rounded-t-3xl sm:rounded-2xl border border-slate-200 dark:border-yellow-500/20 overflow-hidden max-h-[92vh] overflow-y-auto animate-in slide-in-from-bottom-8 duration-300"
          onClick={(e) => e.stopPropagation()}
        >
          <button
            onClick={onClose}
            aria-label="Close"
            className="absolute top-4 right-4 p-2 rounded-xl bg-slate-100 md:hover:bg-slate-200 dark:bg-slate-800 md:dark:hover:bg-slate-700 text-slate-500 dark:text-slate-400 z-20"
          >
            <X size={18} />
          </button>

          <div className="p-5 md:p-8 space-y-6">
            <div className="flex items-center gap-3">
              <div className="size-12 rounded-2xl bg-yellow-500/10 border border-yellow-500/20 flex items-center justify-center shrink-0">
                <Landmark className="text-yellow-600 dark:text-yellow-500 size-6" />
              </div>
              <div>
                <h2 className="text-xl md:text-2xl font-black text-slate-900 dark:text-white uppercase tracking-tight leading-none">
                  Withdraw <span className="text-yellow-500">Funds</span>
                </h2>
                <p className="text-xs text-slate-500 mt-1">Paid to your bank within 24 hours</p>
              </div>
            </div>

            <div className="space-y-3">
              <label className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-500 flex justify-between">
                <span>Amount</span>
                <span className="text-yellow-600 dark:text-yellow-500 font-bold flex items-center gap-1">
                  Balance: <ZASymbol className="scale-75" />
                  {balance.toLocaleString()}
                </span>
              </label>
              <div className="relative group">
                <span className="absolute left-4 top-1/2 -translate-y-1/2 opacity-60">
                  <ZASymbol className="text-2xl" />
                </span>
                <input
                  type="text"
                  inputMode="numeric"
                  value={amount}
                  onChange={(e) => handleAmountChange(e.target.value)}
                  className="w-full bg-slate-50 dark:bg-white/5 border-2 border-slate-200 dark:border-white/10 rounded-2xl py-4 pl-14 pr-20 text-3xl font-black text-slate-900 dark:text-white placeholder:text-slate-300 dark:placeholder:text-slate-700 outline-none focus:border-yellow-500/60 transition-colors"
                  placeholder="0"
                />
                <button
                  onClick={() => setAmount(String(Math.floor(balance)))}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[10px] font-black uppercase tracking-widest text-yellow-600 dark:text-yellow-500 bg-yellow-500/10 px-3 py-2 rounded-lg"
                >
                  Max
                </button>
              </div>
              {tooLow && (
                <p className="text-xs font-bold text-amber-500 flex items-center gap-1">
                  Minimum withdrawal is <ZASymbol className="scale-75" />
                  {MIN_WITHDRAWAL}
                </p>
              )}
              {tooHigh && <p className="text-xs font-bold text-red-500">That is more than your balance.</p>}
            </div>

            <div className="space-y-3">
              <label className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-500">
                To bank account
              </label>

              {isLoading ? (
                <div className="h-16 rounded-xl bg-slate-100 dark:bg-white/5 animate-pulse" />
              ) : accounts && accounts.length > 0 ? (
                <div className="grid gap-2">
                  {accounts.map((acc) => {
                    const active = acc.id === activeId;
                    return (
                      <button
                        key={acc.id}
                        onClick={() => setSelectedId(acc.id)}
                        className={`flex flex-col px-4 py-3 rounded-xl border-2 text-left relative ${
                          active
                            ? "border-yellow-500 bg-yellow-50 dark:border-yellow-500/50 dark:bg-yellow-500/5"
                            : "border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/5"
                        }`}
                      >
                        <span className="font-bold text-sm text-slate-900 dark:text-white">
                          {acc.bank_name} · {acc.account_number}
                        </span>
                        <span className="text-xs text-slate-500 font-medium uppercase">{acc.account_name}</span>
                        {active && (
                          <CheckCircle2 className="absolute right-3 top-1/2 -translate-y-1/2 text-yellow-600 dark:text-yellow-500 size-5" />
                        )}
                      </button>
                    );
                  })}
                </div>
              ) : (
                <p className="text-xs text-slate-500">
                  You have not added a bank account yet. Add the account you want to be paid into.
                </p>
              )}

              <button
                onClick={() => setShowAdd(true)}
                className="w-full flex items-center justify-center gap-2 py-3 rounded-xl border-2 border-dashed border-slate-300 dark:border-white/15 text-xs font-black uppercase tracking-widest text-slate-600 dark:text-slate-300 md:hover:border-yellow-500/60 transition-colors"
              >
                <Plus size={16} />
                {accounts && accounts.length > 0 ? "Add another account" : "Add bank account"}
              </button>
            </div>

            <div className="flex items-start gap-2 text-[11px] text-slate-500 font-medium">
              <Clock size={14} className="shrink-0 mt-0.5 text-yellow-500" />
              <span>We process withdrawals manually. You will be paid within 24 hours and get an email when it is sent.</span>
            </div>

            <button
              onClick={handleContinue}
              disabled={!canContinue}
              className="w-full bg-linear-to-r from-yellow-500 to-amber-600 text-white py-4 rounded-2xl font-black uppercase tracking-widest flex items-center justify-center gap-3 disabled:opacity-40 disabled:pointer-events-none group text-sm"
            >
              <span>Continue</span>
              <ArrowRight className="md:group-hover:translate-x-1 size-4 transition-transform" />
            </button>
          </div>
        </div>
      </div>

      {showAdd && (
        <AddPaymentMethodModal
          onClose={() => setShowAdd(false)}
          onSuccess={() => {
            setShowAdd(false);
            setSelectedId("");
            refetch();
          }}
        />
      )}
    </>
  );
};

export default WithdrawModal;