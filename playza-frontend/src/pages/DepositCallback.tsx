import { useEffect, useRef, useState } from "react";
import { useNavigate, useSearchParams } from "react-router";
import { useQueryClient } from "@tanstack/react-query";
import { CheckCircle2, Loader2, XCircle, Clock } from "lucide-react";
import { ZASymbol } from "@/components/currency/ZASymbol";
import { walletApi } from "@/api/wallet.api";

type Phase = "verifying" | "success" | "failed" | "pending" | "error";

const POLL_INTERVAL_MS = 3000;
const MAX_ATTEMPTS = 20; // ~1 minute, then fall back to "we'll credit you automatically"

/**
 * Paystack sends the user here after checkout with ?reference=...&trxref=...
 * We ask the backend to verify (the backend talks to Paystack — never trust the URL),
 * and poll for a bit because bank transfers can take a moment to confirm.
 */
export default function DepositCallback() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const reference = searchParams.get("reference") || searchParams.get("trxref");

  const [phase, setPhase] = useState<Phase>(reference ? "verifying" : "error");
  const [amount, setAmount] = useState<number | undefined>();
  const attempts = useRef(0);

  useEffect(() => {
    if (!reference) return;
    let cancelled = false;
    let timer: ReturnType<typeof setTimeout>;

    const check = async () => {
      attempts.current += 1;
      try {
        const res = await walletApi.verifyDeposit(reference);
        if (cancelled) return;

        if (res.status === "successful") {
          setAmount(res.amount);
          setPhase("success");
          queryClient.invalidateQueries({ queryKey: ["wallet"] });
        } else if (res.status === "failed") {
          setPhase("failed");
        } else if (attempts.current >= MAX_ATTEMPTS) {
          setPhase("pending");
        } else {
          timer = setTimeout(check, POLL_INTERVAL_MS);
        }
      } catch {
        if (cancelled) return;
        // Transient network/server error: retry a few times before giving up.
        if (attempts.current >= 5) setPhase("error");
        else timer = setTimeout(check, POLL_INTERVAL_MS);
      }
    };

    check();
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [reference, queryClient]);

  useEffect(() => {
    if (phase !== "success") return;
    const t = setTimeout(() => navigate("/wallet", { replace: true }), 3000);
    return () => clearTimeout(t);
  }, [phase, navigate]);

  return (
    <main className="flex-1 w-full max-w-2xl mx-auto py-2 md:py-4 flex flex-col animate-in slide-in-from-bottom-4 duration-500">
      <div className="glass-card rounded-xl px-2 py-8 md:p-12 border border-primary/20 shadow-2xl text-center">
        {phase === "verifying" && (
          <div className="flex flex-col items-center gap-4 py-8">
            <Loader2 className="animate-spin text-primary w-12 h-12" />
            <h2 className="text-lg md:text-2xl font-black text-slate-900 dark:text-white">Confirming your payment…</h2>
            <p className="text-xs md:text-sm text-slate-500">Please don't close this page.</p>
          </div>
        )}

        {phase === "success" && (
          <div className="flex flex-col items-center py-4 animate-in zoom-in duration-500">
            <div className="w-24 h-24 bg-emerald-500/10 rounded-full flex items-center justify-center mb-6">
              <CheckCircle2 className="text-emerald-500 w-12 h-12" />
            </div>
            <h2 className="text-lg md:text-2xl font-black text-emerald-500 mb-2">Payment Successful!</h2>
            <div className="flex items-center justify-center gap-2 text-slate-500 dark:text-slate-400 mb-8">
              <ZASymbol className="text-sm" />
              <span className="font-bold text-slate-900 dark:text-white">{(amount ?? 0).toLocaleString()}</span>
              has been added to your Playza wallet.
            </div>
            <Loader2 className="animate-spin text-slate-300 w-5 h-5 mb-2" />
            <span className="text-xs uppercase font-bold tracking-widest text-slate-400">Redirecting to Wallet...</span>
          </div>
        )}

        {phase === "pending" && (
          <div className="flex flex-col items-center gap-4 py-8">
            <Clock className="text-amber-500 w-12 h-12" />
            <h2 className="text-lg md:text-2xl font-black text-slate-900 dark:text-white">Payment still processing</h2>
            <p className="text-xs md:text-sm text-slate-500 max-w-sm">
              We haven't received confirmation yet. If you've paid, your wallet will be credited automatically as soon as
              the payment clears. You can check your transaction history shortly.
            </p>
            <button
              onClick={() => navigate("/wallet", { replace: true })}
              className="mt-2 bg-primary text-background dark:text-background-dark px-6 py-3 rounded-xl font-black uppercase tracking-widest text-sm"
            >
              Back to Wallet
            </button>
          </div>
        )}

        {(phase === "failed" || phase === "error") && (
          <div className="flex flex-col items-center gap-4 py-8">
            <XCircle className="text-red-500 w-12 h-12" />
            <h2 className="text-lg md:text-2xl font-black text-slate-900 dark:text-white">
              {phase === "failed" ? "Payment failed" : "We couldn't confirm your payment"}
            </h2>
            <p className="text-xs md:text-sm text-slate-500 max-w-sm">
              {phase === "failed"
                ? "Your payment wasn't completed and you have not been charged. Please try again."
                : "If money left your account, it will be credited to your wallet automatically. If not, contact support with your reference."}
            </p>
            {reference && <code className="text-xs text-slate-400">{reference}</code>}
            <button
              onClick={() => navigate("/wallet", { replace: true })}
              className="mt-2 bg-primary text-background dark:text-background-dark px-6 py-3 rounded-xl font-black uppercase tracking-widest text-sm"
            >
              Back to Wallet
            </button>
          </div>
        )}
      </div>
    </main>
  );
}