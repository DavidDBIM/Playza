import { useState } from "react";
import { ArrowDownLeft, ArrowUpRight, Eye, EyeOff, PlusCircle, Wallet } from "lucide-react";
import { useNavigate } from "react-router";
import { MdPayments } from "react-icons/md";
import { ZASymbol } from "../currency/ZASymbol";
import { CurrencyConverter } from "./CurrencyConverter";

interface WalletBalanceProps {
  balance: number | string;
  totalDeposited?: number;
  totalWithdrawn?: number;
  onWithdrawClick?: () => void;
}

const StatCard = ({
  label,
  value,
  hidden,
  icon,
  tone,
}: {
  label: string;
  value: number;
  hidden: boolean;
  icon: React.ReactNode;
  tone: string;
}) => (
  <div className="flex items-center gap-3 rounded-2xl bg-white/60 dark:bg-white/5 border border-slate-200/70 dark:border-white/10 p-3 md:p-4 backdrop-blur-sm">
    <div className={`size-10 rounded-xl flex items-center justify-center shrink-0 ${tone}`}>{icon}</div>
    <div className="min-w-0">
      <p className="text-[10px] font-black uppercase tracking-widest text-slate-500">{label}</p>
      <p className="flex items-center gap-1 font-black text-slate-900 dark:text-white text-sm md:text-base truncate">
        <ZASymbol className="scale-75" />
        {hidden ? "••••" : value.toLocaleString()}
      </p>
    </div>
  </div>
);

const WalletBalance = ({
  balance,
  totalDeposited = 0,
  totalWithdrawn = 0,
  onWithdrawClick,
}: WalletBalanceProps) => {
  const navigate = useNavigate();
  const [hidden, setHidden] = useState(false);

  const numericBalance =
    typeof balance === "string" ? parseFloat(balance.replace(/,/g, "")) || 0 : balance || 0;
  const [whole, decimals] = numericBalance.toFixed(2).split(".");

  const handleWithdraw = () => {
    if (onWithdrawClick) {
      onWithdrawClick();
    } else {
      navigate("?modal=withdraw");
    }
  };

  return (
    <div className="lg:col-span-2 relative overflow-hidden rounded-3xl border border-primary/25 bg-linear-to-br from-primary/20 via-primary/5 to-transparent p-4 md:p-8 flex flex-col gap-6 shadow-xl">
      <div className="absolute -top-28 -right-28 size-72 bg-primary/20 rounded-full blur-[80px] pointer-events-none" />
      <div className="absolute -bottom-32 -left-20 size-64 bg-playza-accent/10 rounded-full blur-[90px] pointer-events-none" />

      <div className="relative z-10">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2 text-slate-600 dark:text-slate-300">
            <div className="size-8 rounded-lg bg-primary/15 flex items-center justify-center">
              <Wallet size={16} className="text-primary" />
            </div>
            <p className="font-bold tracking-widest uppercase text-xs">Available Balance</p>
          </div>
          <button
            onClick={() => setHidden((h) => !h)}
            aria-label={hidden ? "Show balance" : "Hide balance"}
            className="p-2 rounded-xl text-slate-500 hover:text-primary hover:bg-primary/10 transition-colors"
          >
            {hidden ? <EyeOff size={18} /> : <Eye size={18} />}
          </button>
        </div>

        <h2 className="text-4xl md:text-6xl font-black text-slate-900 dark:text-white tracking-tighter flex items-center gap-2">
          <ZASymbol className="scale-90 md:scale-100" />
          {hidden ? (
            <span>••••••</span>
          ) : (
            <>
              <span>{Number(whole).toLocaleString()}</span>
              <span className="text-lg md:text-2xl font-bold text-slate-400">.{decimals}</span>
            </>
          )}
        </h2>
        {!hidden && <CurrencyConverter amount={numericBalance} />}
      </div>

      <div className="relative z-10 grid grid-cols-2 gap-3">
        <StatCard
          label="Total Deposited"
          value={Number(totalDeposited) || 0}
          hidden={hidden}
          icon={<ArrowDownLeft size={18} />}
          tone="bg-emerald-500/15 text-emerald-500"
        />
        <StatCard
          label="Total Withdrawn"
          value={Number(totalWithdrawn) || 0}
          hidden={hidden}
          icon={<ArrowUpRight size={18} />}
          tone="bg-amber-500/15 text-amber-500"
        />
      </div>

      <div className="relative z-10 grid grid-cols-1 sm:grid-cols-2 gap-3">
        <button
          onClick={() => navigate("?modal=deposit")}
          className="bg-primary hover:bg-primary/90 text-background dark:text-background-dark font-black py-3.5 md:py-4 rounded-2xl transition-all active:scale-[0.98] flex items-center justify-center gap-2 text-sm uppercase tracking-widest shadow-lg shadow-primary/25 group/btn"
        >
          <PlusCircle size={20} className="transition-transform group-hover/btn:rotate-90" />
          Deposit
        </button>
        <button
          onClick={handleWithdraw}
          className="bg-white/50 dark:bg-white/5 border border-slate-300/70 dark:border-white/15 hover:border-primary/60 text-slate-900 dark:text-white font-black py-3.5 md:py-4 rounded-2xl transition-all active:scale-[0.98] flex items-center justify-center gap-2 text-sm uppercase tracking-widest group/btn"
        >
          <MdPayments size={20} className="transition-transform group-hover/btn:scale-110" />
          Withdraw
        </button>
      </div>
    </div>
  );
};

export default WalletBalance;