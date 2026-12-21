import { ArrowRight, History, Loader2, PlusCircle } from "lucide-react";
import { Link } from "react-router";
import { useState } from "react";
import TransactionDetailModal from "@/components/transactions/TransactionDetailModal";
import TransactionItem from "@/components/transactions/TransactionItem";
import type { TransactionUI } from "@/types/types";
import { useTransactions } from "@/hooks/wallet/useWallet";
import { toTransactionUI } from "@/lib/transactionTypes";

const RecentTransactions = () => {
  const [selectedTxn, setSelectedTxn] = useState<TransactionUI | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const { data, isLoading: loading } = useTransactions(1, 5);
  const transactions = data?.transactions || [];

  const uiTransactions: TransactionUI[] = transactions.map(toTransactionUI);

  const handleOpen = (txn: TransactionUI) => {
    setSelectedTxn(txn);
    setIsModalOpen(true);
  };

  return (
    <>
      <section className="glass-card rounded-2xl overflow-hidden">
        <div className="px-4 md:px-6 py-4 border-b border-slate-900/10 dark:border-white/10 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="size-8 rounded-lg bg-primary/10 text-primary flex items-center justify-center">
              <History size={16} />
            </div>
            <h3 className="text-sm md:text-base font-black uppercase tracking-tight text-slate-900 dark:text-white">
              Recent Activity
            </h3>
          </div>
          <Link
            to="/wallet/transactions"
            className="text-[11px] font-black uppercase tracking-widest text-primary md:hover:text-primary/80 transition-colors flex items-center gap-1 group"
          >
            View all
            <ArrowRight size={14} className="md:group-hover:translate-x-1 transition-transform" />
          </Link>
        </div>

        <div className="flex flex-col">
          {loading ? (
            <div className="flex flex-col items-center justify-center p-12 text-slate-500 gap-3">
              <Loader2 className="animate-spin text-primary" size={28} />
              <p className="text-xs font-bold uppercase tracking-widest animate-pulse">Loading activity...</p>
            </div>
          ) : uiTransactions.length > 0 ? (
            uiTransactions.map((txn) => (
              <TransactionItem key={txn.id} {...txn} onClick={() => handleOpen(txn)} />
            ))
          ) : (
            <div className="px-6 py-12 flex flex-col items-center text-center gap-3">
              <div className="size-14 rounded-2xl bg-slate-100 dark:bg-white/5 flex items-center justify-center text-slate-400">
                <History size={26} />
              </div>
              <div>
                <p className="text-sm font-black text-slate-900 dark:text-white uppercase tracking-tight">
                  No activity yet
                </p>
                <p className="text-xs text-slate-500 font-medium mt-1">
                  Your deposits, game entries and winnings will show up here.
                </p>
              </div>
              <Link
                to="?modal=deposit"
                className="mt-1 flex items-center gap-2 bg-primary text-background dark:text-background-dark px-5 py-2.5 rounded-xl font-black text-[11px] uppercase tracking-widest"
              >
                <PlusCircle size={15} /> Add funds
              </Link>
            </div>
          )}
        </div>
      </section>

      <TransactionDetailModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        transaction={selectedTxn}
      />
    </>
  );
};

export default RecentTransactions;