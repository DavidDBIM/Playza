import { useState } from "react";
import { CheckCircle2, Landmark, Plus, ShieldCheck } from "lucide-react";
import { useNavigate } from "react-router";
import { useBankAccounts } from "@/hooks/profile/useProfile";
import { AddPaymentMethodModal } from "@/components/profile/AddPaymentMethodModal";

const BankInfo = () => {
  const navigate = useNavigate();
  const { data: accounts, isLoading, refetch } = useBankAccounts();
  const [showAdd, setShowAdd] = useState(false);

  if (isLoading) {
    return (
      <div className="glass-card rounded-3xl p-4 md:p-6 flex flex-col h-full animate-pulse">
        <div className="h-5 w-32 bg-slate-200 dark:bg-white/5 rounded-full mb-5" />
        <div className="space-y-3">
          {[1, 2].map((i) => (
            <div key={i} className="h-16 w-full bg-slate-200 dark:bg-white/5 rounded-2xl" />
          ))}
        </div>
      </div>
    );
  }

  const hasAccounts = !!accounts && accounts.length > 0;

  return (
    <>
      <div className="glass-card rounded-3xl p-4 md:p-6 flex flex-col h-full">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-sm md:text-base font-black text-slate-900 dark:text-white uppercase tracking-tight">
            Payout Accounts
          </h3>
          {hasAccounts && (
            <span className="flex items-center gap-1 text-[10px] font-black uppercase tracking-widest text-emerald-500">
              <ShieldCheck size={13} /> Name verified
            </span>
          )}
        </div>

        {hasAccounts ? (
          <div className="space-y-2.5 flex-1 overflow-y-auto pr-1 no-scrollbar max-h-64">
            {accounts.map((acc) => (
              <div
                key={acc.id}
                className={`flex items-center gap-3 p-3 rounded-2xl border ${
                  acc.is_primary
                    ? "border-primary/30 bg-primary/5"
                    : "border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-white/5"
                }`}
              >
                <div className="size-10 rounded-xl bg-white dark:bg-white/10 flex items-center justify-center shrink-0">
                  <Landmark size={18} className={acc.is_primary ? "text-primary" : "text-slate-400"} />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-black text-slate-900 dark:text-white truncate">{acc.bank_name}</p>
                  <p className="text-[11px] font-bold text-slate-500 tracking-wider truncate">
                    ****{acc.account_number.slice(-4)} · {acc.account_name}
                  </p>
                </div>
                {acc.is_primary && (
                  <span className="flex items-center gap-1 text-[9px] font-black text-primary uppercase tracking-widest bg-primary/10 px-2 py-1 rounded-md shrink-0">
                    <CheckCircle2 size={11} /> Default
                  </span>
                )}
              </div>
            ))}
          </div>
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center text-center gap-3 py-4">
            <div className="size-14 rounded-2xl bg-primary/10 flex items-center justify-center text-primary">
              <Landmark size={26} />
            </div>
            <div>
              <p className="text-sm font-black text-slate-900 dark:text-white uppercase tracking-tight">
                No bank account yet
              </p>
              <p className="text-xs text-slate-500 font-medium mt-1 max-w-52">
                Add the account where you want your winnings paid.
              </p>
            </div>
          </div>
        )}

        <div className="mt-4 grid gap-2">
          <button
            onClick={() => setShowAdd(true)}
            className="w-full py-3 bg-primary text-background dark:text-background-dark font-black rounded-xl uppercase tracking-widest text-[11px] active:scale-[0.98] transition-transform flex items-center justify-center gap-2"
          >
            <Plus size={15} /> {hasAccounts ? "Add another account" : "Add bank account"}
          </button>
          {hasAccounts && (
            <button
              onClick={() => navigate("/profile/settings")}
              className="w-full py-2.5 text-[11px] font-black text-slate-500 md:hover:text-primary uppercase tracking-widest"
            >
              Manage accounts
            </button>
          )}
        </div>
      </div>

      {showAdd && (
        <AddPaymentMethodModal
          onClose={() => setShowAdd(false)}
          onSuccess={() => {
            refetch();
          }}
        />
      )}
    </>
  );
};

export default BankInfo;