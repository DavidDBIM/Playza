import { useSearchParams, useNavigate } from "react-router";
import { CheckCircle2, Landmark, Clock, Mail } from "lucide-react";
import { ZASymbol } from "@/components/currency/ZASymbol";

export default function WithdrawSuccess() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const amount = Number(searchParams.get("amount") || "0");
  const reference = searchParams.get("ref") || "";
  const bank = searchParams.get("bank") || "your bank";
  const last4 = searchParams.get("acct") || "";

  return (
    <main className="flex-1 w-full max-w-2xl mx-auto py-8 md:py-16 px-2 md:px-4 flex flex-col items-center justify-center min-h-[60vh] animate-in slide-in-from-bottom-4 duration-500">
      <div className="w-full glass-card rounded-xl py-8 md:py-12 px-4 md:px-12 relative overflow-hidden border border-emerald-500/20 shadow-2xl flex flex-col items-center text-center">
        <div className="absolute -top-32 -left-32 w-64 h-64 bg-emerald-500/10 blur-[100px] rounded-full"></div>

        <div className="w-24 h-24 bg-emerald-500/10 rounded-full flex items-center justify-center mb-6 border border-emerald-500/20 animate-in zoom-in duration-500">
          <CheckCircle2 className="text-emerald-500 w-12 h-12" />
        </div>

        <h2 className="text-3xl md:text-4xl font-black text-slate-900 dark:text-white mb-2 uppercase tracking-tight relative z-10">
          Request <span className="text-emerald-500">Received!</span>
        </h2>

        <p className="text-xs md:text-base text-slate-500 dark:text-slate-400 mb-8 max-w-md font-medium relative z-10 leading-relaxed">
          Your withdrawal of{" "}
          <span className="font-bold text-slate-900 dark:text-white inline-flex items-center gap-1">
            <ZASymbol className="text-[10px] scale-90" />
            {amount.toLocaleString()}
          </span>{" "}
          has been submitted. You will be paid within <b>24 hours</b>.
        </p>

        <div className="w-full max-w-sm bg-slate-50 dark:bg-white/5 rounded-2xl p-4 border border-slate-200 dark:border-white/5 mb-6 space-y-4 text-left relative z-10">
          <div className="flex items-center gap-3">
            <Landmark size={18} className="text-emerald-500 shrink-0" />
            <div>
              <span className="text-[10px] font-black uppercase tracking-widest text-slate-500 block">Paying to</span>
              <span className="font-bold text-sm text-slate-900 dark:text-white">
                {bank}
                {last4 && ` · ****${last4}`}
              </span>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <Clock size={18} className="text-amber-500 shrink-0" />
            <div>
              <span className="text-[10px] font-black uppercase tracking-widest text-slate-500 block">Status</span>
              <span className="font-bold text-sm text-slate-900 dark:text-white">Pending: waiting to be paid</span>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <Mail size={18} className="text-primary shrink-0" />
            <div>
              <span className="text-[10px] font-black uppercase tracking-widest text-slate-500 block">We will email you</span>
              <span className="font-bold text-sm text-slate-900 dark:text-white">as soon as the money is sent</span>
            </div>
          </div>
        </div>

        {reference && <p className="text-[10px] text-slate-400 mb-6 relative z-10">Reference: {reference}</p>}

        <button
          onClick={() => navigate("/wallet", { replace: true })}
          className="bg-primary text-background dark:text-background-dark px-8 py-3 rounded-xl font-black uppercase tracking-widest text-sm relative z-10"
        >
          Back to Wallet
        </button>
      </div>
    </main>
  );
}