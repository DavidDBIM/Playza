import WalletBalance from "@/components/wallet/WalletBalance";
import BankInfo from "@/components/wallet/BankInfo";
import RecentTransactions from "@/components/wallet/RecentTransactions";
import { useAuth } from "@/context/auth";
import { useWallet, useTransactions } from "@/hooks/wallet/useWallet";
import { AlertCircle, ArrowRight, Clock, Gift, Mail, Send } from "lucide-react";
import { Link, useNavigate } from "react-router";
import { useEffect } from "react";
import { ZASymbol } from "@/components/currency/ZASymbol";
import { WalletSkeleton } from "@/components/skeletons/WalletSkeleton";
import SEO from "@/components/SEO";

interface WalletProps {
  onWithdrawClick: () => void;
}

const STEPS = [
  { icon: Send, title: "Request", text: "Pick an amount and your bank account." },
  { icon: Clock, title: "We process it", text: "Paid by hand within 24 hours." },
  { icon: Mail, title: "You get an email", text: "As soon as the money is sent." },
];

const Wallet = ({ onWithdrawClick }: WalletProps) => {
  const { user, isProfileComplete, isLoading: authLoading } = useAuth();
  const { data: balance, isLoading: walletLoading } = useWallet();
  const { data: history } = useTransactions(1, 20);
  const navigate = useNavigate();

  useEffect(() => {
    if (!authLoading && !user) {
      navigate("/");
    }
  }, [user, authLoading, navigate]);

  const pendingWithdrawals = (history?.transactions ?? []).filter(
    (t) => t.type === "withdrawal" && t.status === "pending",
  );
  const pendingTotal = pendingWithdrawals.reduce((sum, t) => sum + Number(t.amount), 0);

  const seo = (
    <SEO
      title="Wallet – Manage Your Funds"
      description="View your Playza wallet balance, deposit ZA, withdraw winnings and track your transaction history."
      url="/wallet"
      keywords="playza wallet, deposit money, withdraw winnings online"
      noIndex
    />
  );

  if (authLoading || (walletLoading && !balance)) {
    return (
      <main className="flex-1 flex flex-col gap-4 md:gap-10 pb-2 md:pb-10 animate-in fade-in duration-500">
        {seo}
        <WalletSkeleton />
      </main>
    );
  }

  return (
    <main className="flex-1 min-w-0 flex flex-col gap-4 md:gap-6 pb-24 md:pb-10 animate-in fade-in duration-500">
      {seo}

      <header className="flex items-end justify-between gap-3 px-1">
        <div>
          <h1 className="text-2xl md:text-4xl font-black text-slate-900 dark:text-white tracking-tight uppercase leading-none">
            My <span className="text-primary">Wallet</span>
          </h1>
          <p className="text-xs md:text-sm text-slate-500 font-medium mt-1.5">
            Add funds, withdraw your winnings and track every transaction.
          </p>
        </div>
        <Link
          to="/wallet/transactions"
          className="hidden sm:flex items-center gap-1.5 text-xs font-black uppercase tracking-widest text-primary md:hover:text-primary/80"
        >
          History <ArrowRight size={14} />
        </Link>
      </header>

      {!isProfileComplete && (
        <div className="rounded-2xl border border-amber-500/30 bg-amber-500/10 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="size-10 rounded-xl bg-amber-500/20 flex items-center justify-center shrink-0">
              <AlertCircle className="text-amber-600 dark:text-amber-500" size={20} />
            </div>
            <div>
              <h4 className="text-sm font-black uppercase tracking-tight text-amber-900 dark:text-amber-50">
                Withdrawals are locked
              </h4>
              <p className="text-xs text-amber-800/80 dark:text-slate-400 mt-0.5">
                Add your real name to your profile to unlock withdrawals.
              </p>
            </div>
          </div>
          <Link
            to="/profile/settings"
            className="flex items-center justify-center gap-2 bg-amber-500 md:hover:bg-amber-400 text-black px-5 py-2.5 rounded-xl font-black text-xs uppercase tracking-widest group shrink-0"
          >
            Complete profile
            <ArrowRight size={14} className="md:group-hover:translate-x-1 transition-transform" />
          </Link>
        </div>
      )}

      {pendingWithdrawals.length > 0 && (
        <div className="rounded-2xl border border-primary/30 bg-primary/5 p-4 flex items-start gap-3">
          <div className="size-10 rounded-xl bg-primary/15 flex items-center justify-center shrink-0">
            <Clock className="text-primary" size={20} />
          </div>
          <div className="min-w-0">
            <h4 className="text-sm font-black uppercase tracking-tight text-slate-900 dark:text-white flex items-center gap-1.5 flex-wrap">
              {pendingWithdrawals.length === 1
                ? "1 withdrawal is being processed"
                : `${pendingWithdrawals.length} withdrawals are being processed`}
              <span className="inline-flex items-center gap-1 text-primary">
                (<ZASymbol className="scale-75" />
                {pendingTotal.toLocaleString()})
              </span>
            </h4>
            <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
              You will be paid within 24 hours, and we will email you the moment it is sent.
            </p>
          </div>
        </div>
      )}

      <section className="grid grid-cols-1 lg:grid-cols-3 gap-4 md:gap-6">
        <WalletBalance
          balance={balance?.balance || 0}
          totalDeposited={balance?.total_deposited}
          totalWithdrawn={balance?.total_withdrawn}
          onWithdrawClick={onWithdrawClick}
        />
        <BankInfo />
      </section>

      <section className="glass-card rounded-2xl p-4 md:p-5">
        <h3 className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-500 mb-3">
          How withdrawals work
        </h3>
        <ol className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {STEPS.map((step, i) => (
            <li
              key={step.title}
              className="flex items-start gap-3 rounded-xl bg-slate-50 dark:bg-white/5 border border-slate-200/70 dark:border-white/10 p-3"
            >
              <div className="size-9 rounded-lg bg-primary/10 text-primary flex items-center justify-center shrink-0">
                <step.icon size={18} />
              </div>
              <div>
                <p className="text-xs font-black uppercase tracking-tight text-slate-900 dark:text-white">
                  {i + 1}. {step.title}
                </p>
                <p className="text-[11px] text-slate-500 font-medium mt-0.5 leading-snug">{step.text}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>

      <Link to="/loyalty" className="group">
        <div className="glass-card px-4 py-3 md:px-6 md:py-4 rounded-2xl border border-primary/20 flex items-center justify-between gap-3 bg-linear-to-r from-primary/5 to-transparent md:hover:border-primary/40 transition-all">
          <div className="flex items-center gap-3 min-w-0">
            <div className="size-11 rounded-xl bg-primary/15 flex items-center justify-center text-primary md:group-hover:scale-110 transition-transform shrink-0">
              <Gift size={22} />
            </div>
            <div className="min-w-0">
              <h3 className="font-black text-sm md:text-base uppercase tracking-tight leading-none mb-1 text-slate-900 dark:text-white">
                Rewards Center
              </h3>
              <p className="text-xs text-slate-500 font-medium truncate">
                Points, streaks and bonus rewards.
              </p>
            </div>
          </div>
          <ArrowRight size={18} className="text-primary shrink-0 md:group-hover:translate-x-1 transition-transform" />
        </div>
      </Link>

      <RecentTransactions />
    </main>
  );
};

export default Wallet;