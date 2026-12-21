import { useState } from "react";
import { useSearchParams, useNavigate } from "react-router";
import { ArrowLeft, Loader2 } from "lucide-react";
import ReqWithdraw from "@/components/withdrawal/ReqWithdraw";
import { useWithdrawMutation } from "@/hooks/wallet/useWallet";
import { useBankAccounts } from "@/hooks/profile/useProfile";

export default function Withdrawal() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const amount = Number(searchParams.get("amount") || "0");
  const accountId = searchParams.get("account") || "";

  const { data: accounts, isLoading } = useBankAccounts();
  const { mutateAsync: withdraw, isPending } = useWithdrawMutation();
  const [error, setError] = useState("");

  const account = accounts?.find((a) => a.id === accountId);

  const handleWithdraw = async () => {
    if (!account) return;
    setError("");
    try {
      const result = await withdraw({ amount, bank_account_id: account.id });
      const q = new URLSearchParams({
        amount: String(amount),
        ref: result.reference,
        bank: account.bank_name,
        acct: account.account_number.slice(-4),
      });
      navigate(`/wallet/withdraw/success?${q.toString()}`, { replace: true });
    } catch (err) {
      const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message;
      setError(msg || "Something went wrong. Please try again.");
    }
  };

  return (
    <main className="flex-1 w-full max-w-2xl mx-auto py-2 md:py-4 flex flex-col animate-in slide-in-from-bottom-4 duration-500">
      <button
        onClick={() => navigate(-1)}
        disabled={isPending}
        className="flex items-center gap-2 text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white transition-colors mb-8 disabled:opacity-50"
      >
        <ArrowLeft size={20} />
        <span className="font-bold text-sm">Back</span>
      </button>

      {isLoading ? (
        <div className="flex justify-center py-20">
          <Loader2 className="animate-spin text-primary w-10 h-10" />
        </div>
      ) : !account || !Number.isFinite(amount) || amount <= 0 ? (
        <div className="glass-card rounded-xl p-8 text-center space-y-4">
          <p className="font-bold text-slate-900 dark:text-white">We could not find that withdrawal request.</p>
          <button
            onClick={() => navigate("/wallet?modal=withdraw", { replace: true })}
            className="bg-primary text-background dark:text-background-dark px-6 py-3 rounded-xl font-black uppercase tracking-widest text-sm"
          >
            Start again
          </button>
        </div>
      ) : (
        <ReqWithdraw
          amount={amount}
          account={account}
          isProcessing={isPending}
          error={error}
          onConfirm={handleWithdraw}
        />
      )}
    </main>
  );
}