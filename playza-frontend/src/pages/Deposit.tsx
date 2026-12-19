import { useState } from "react";
import { useSearchParams, useNavigate } from "react-router";
import { Loader2, ArrowLeft, XCircle, CreditCard, Building2 } from "lucide-react";
import { ZASymbol } from "@/components/currency/ZASymbol";
import { useDepositMutation } from "@/hooks/wallet/useWallet";
import { useAuth } from "@/context/auth";

const MIN_DEPOSIT = 100;

export default function Deposit() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  
  const amountStr = searchParams.get("amount") || "0";
  const method = searchParams.get("method") || "card";
  
  const [status, setStatus] = useState<"idle" | "processing" | "failed">("idle");
  const [errorMessage, setErrorMessage] = useState<string>("");
  const { mutateAsync: initializeDeposit } = useDepositMutation();
  const { user } = useAuth();

  const amount = Number(amountStr);
  const isValidAmount = Number.isInteger(amount) && amount >= MIN_DEPOSIT;
  // Display only — the server recalculates the fee and is the source of truth.
  // Keep in sync with calculateDepositFee() in playza-backend/.../wallet.service.ts
  const fee = Math.max(50, Math.ceil(amount * 0.015));
  const total = amount + fee;

  const handlePay = async () => {
    if (!user || !isValidAmount) return;
    setStatus("processing");
    setErrorMessage("");
    try {
      const data = await initializeDeposit({
        amount,
        method: method === "transfer" ? "transfer" : "card",
      });
      // Hand off to Paystack's hosted checkout. They send the user back to
      // /wallet/deposit/callback, which verifies the payment.
      window.location.href = data.authorization_url;
    } catch (err) {
      const msg = (err as { response?: { data?: { message?: string } } })?.response?.data?.message;
      setErrorMessage(msg || "");
      setStatus("failed");
    }
  };

  return (
    <main className="flex-1 w-full max-w-2xl mx-auto py-2 md:py-4 flex flex-col  animate-in slide-in-from-bottom-4 duration-500">
      
      <button 
        onClick={() => navigate(-1)} 
        disabled={status === "processing"}
        className="flex items-center gap-2 text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white transition-colors mb-8 disabled:opacity-50"
      >
        <ArrowLeft size={20} />
        <span className="font-bold text-sm">Back</span>
      </button>

      <div className="glass-card rounded-xl px-2 py-2 md:py-8 md:p-12 relative overflow-hidden border border-primary/20 shadow-2xl">
        <div className="absolute -top-32 -right-32 w-64 h-64 bg-primary/20 blur-[100px] rounded-full"></div>
        
        <h1 className="text-3xl md:text-5xl font-black text-slate-900 dark:text-white mb-2 relative z-10 tracking-tight">
          Complete <span className="text-primary tracking-tighter italic">Top Up</span>
        </h1>
        <p className="text-xs md:text-base text-slate-500 font-medium mb-12 relative z-10">Review your top up details and finalize payment securely.</p>

        {(
          <div className="space-y-8 relative z-10">
            <div className="bg-slate-50 dark:bg-white/5 rounded-2xl px-2 py-2 md:py-6 md:p-6 border border-slate-200 dark:border-white/5">
              <h3 className="text-xs font-black uppercase tracking-widest text-slate-500 mb-4 px-1">Summary</h3>
              
              <div className="flex items-center justify-between mb-4 px-1">
                <span className="font-bold text-slate-700 dark:text-slate-300 text-sm tracking-widest uppercase">Method</span>
                <div className="flex items-center gap-2 font-bold text-slate-900 dark:text-white">
                  {method === "card" ? <CreditCard size={18} className="text-primary" /> : <Building2 size={18} className="text-primary"/>}
                  <span className="capitalize">{method}</span>
                </div>
              </div>

              <div className="flex items-center justify-between mb-4 px-1">
                <span className="font-bold text-slate-700 dark:text-slate-300 text-sm tracking-widest uppercase">Amount</span>
                <div className="flex items-center gap-1.5">
                  <ZASymbol className="text-sm scale-90" />
                  <span className="font-black text-slate-900 dark:text-white">{amount.toLocaleString()}</span>
                </div>
              </div>

              <div className="flex items-center justify-between mb-4 px-1">
                <span className="font-bold text-slate-700 dark:text-slate-300 text-sm tracking-widest uppercase">Processing Fee</span>
                <div className="flex items-center gap-1.5">
                  <ZASymbol className="text-xs scale-90" />
                  <span className="font-bold text-slate-500">{fee.toLocaleString()}</span>
                </div>
              </div>

              <div className="h-px bg-slate-200 dark:bg-slate-700 my-4"></div>

              <div className="flex items-center justify-between px-1">
                <span className="font-black text-slate-900 dark:text-white uppercase tracking-widest text-xs">Total Payable</span>
                <div className="flex items-center gap-2 text-primary">
                  <ZASymbol className="text-xl md:text-2xl" />
                  <span className="text-lg md:text-2xl font-black">{total.toLocaleString()}</span>
                </div>
              </div>
            </div>

            {status === "failed" && (
              <div className="bg-red-500/10 border border-red-500/20 rounded-xl px-2 py-2 md:py-4 md:p-4 flex gap-2 md:gap-3 text-red-500 animate-in shake">
                <XCircle className="shrink-0" />
                <div>
                  <p className="text-xs md:text-base font-bold">Transaction Failed</p>
                  <p className="text-xs opacity-80 mt-1">{errorMessage || "There was an issue starting your payment. Please try again or use another payment method."}</p>
                </div>
              </div>
            )}

            <button
              onClick={handlePay}
              disabled={status === "processing" || !isValidAmount}
              className="w-full bg-primary hover:bg-primary/90 text-background dark:text-background-dark py-2 md:py-4 rounded-xl font-black uppercase tracking-widest transition-all shadow-xl shadow-primary/20 flex items-center justify-center gap-2 group disabled:opacity-70 disabled:pointer-events-none"
            >
              {status === "processing" ? (
                <>
                  <Loader2 className="animate-spin" size={20} />
                  <span>Redirecting to Paystack...</span>
                </>
              ) : status === "failed" ? (
                <span>Retry Payment</span>
              ) : (
                <div className="flex items-center gap-2 md:gap-3">
                  <span>Pay with Paystack</span>
                  <div className="flex items-center gap-1.5 opacity-80 group-hover:opacity-100 transition-opacity">
                    <ZASymbol className="text-sm scale-90" />
                    <span>{total.toLocaleString()}</span>
                  </div>
                </div>
              )}
            </button>
          </div>
        )}
      </div>
    </main>
  );
}