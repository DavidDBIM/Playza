import { useEffect, useState } from "react";
import { MdAccountBalance, MdCheckCircle } from "react-icons/md";
import { walletApi } from "@/api/wallet.api";
import { useAddBankAccount } from "@/hooks/profile/useProfile";
import { SheetModal, Field } from "./ProfileUI";
import { inputCls, btnGhost, btnPrimary } from "./profileStyles";

type AddPaymentMethodModalProps = {
  onClose: () => void;
  onSuccess?: () => void;
};

type Step = "select" | "details" | "success";

export const AddPaymentMethodModal = ({ onClose, onSuccess }: AddPaymentMethodModalProps) => {
  const [step, setStep] = useState<Step>("select");
  const [banks, setBanks] = useState<{ name: string; code: string }[]>([]);
  const [bankCode, setBankCode] = useState("");
  const [bankName, setBankName] = useState("");
  const [accountNumber, setAccountNumber] = useState("");
  const [verifiedName, setVerifiedName] = useState("");
  const [resolvedFor, setResolvedFor] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    walletApi.getBankList().then((data) => setBanks(Array.isArray(data) ? data : [])).catch(() => {});
  }, []);

  const onlyDigits = (v: string) => v.replace(/\D/g, "").slice(0, 10);
  const isVerifying = accountNumber.length === 10 && resolvedFor !== accountNumber;

  useEffect(() => {
    if (accountNumber.length !== 10 || !bankCode) return;
    setVerifiedName("");
    setResolvedFor("");
    const t = setTimeout(async () => {
      setLoading(true);
      try {
        const data = await walletApi.verifyBankAccount(accountNumber, bankCode);
        setVerifiedName(data.account_name);
        setResolvedFor(accountNumber);
      } catch {
        setVerifiedName("");
        setResolvedFor(accountNumber);
        setError("Could not verify account. Check the number and bank.");
      } finally {
        setLoading(false);
      }
    }, 800);
    return () => clearTimeout(t);
  }, [accountNumber, bankCode]);

  const { mutate: addBankAccount, isPending: saving } = useAddBankAccount();

  const handleBankChange = (code: string) => {
    setBankCode(code);
    setBankName(banks.find((b) => b.code === code)?.name ?? "");
    setVerifiedName("");
    setResolvedFor("");
    setError("");
  };

  const handleContinue = () => {
    setError("");
    if (!bankCode) return setError("Please select a bank.");
    if (accountNumber.length < 10) return setError("Enter a valid 10-digit account number.");
    if (isVerifying || !verifiedName) return setError("Account verification still in progress.");
    setStep("details");
  };

  const handleSubmit = () => {
    setError("");
    addBankAccount(
      { bank_name: bankName, bank_code: bankCode, account_number: accountNumber, account_name: verifiedName },
      {
        onSuccess: () => { setStep("success"); onSuccess?.(); setTimeout(onClose, 2000); },
        onError: (err: unknown) => setError(err instanceof Error ? err.message : "Failed to save account"),
      },
    );
  };

  return (
    <SheetModal title={step === "success" ? "Account added" : "Add bank account"} onClose={onClose}>
      {step === "success" && (
        <div className="flex flex-col items-center gap-3 py-8 text-center">
          <MdCheckCircle className="text-6xl text-emerald-500" />
          <p className="text-lg font-black text-slate-900 dark:text-white">{bankName} added</p>
        </div>
      )}

      {step === "select" && (
        <div className="space-y-4">
          <Field label="Bank">
            <select value={bankCode} onChange={(e) => handleBankChange(e.target.value)} className={`${inputCls} appearance-none cursor-pointer`}>
              <option value="">Choose your bank</option>
              {banks.map((b) => <option key={b.code} value={b.code}>{b.name}</option>)}
            </select>
          </Field>
          <Field label="Account number">
            <input type="text" inputMode="numeric" maxLength={10} placeholder="0123456789" value={accountNumber}
              onChange={(e) => { setAccountNumber(onlyDigits(e.target.value)); setError(""); }} className={`${inputCls} tracking-widest`} />
          </Field>

          {(isVerifying || loading || verifiedName) && (
            <div className={`rounded-2xl px-4 py-3 text-sm font-bold ${verifiedName ? "bg-emerald-50 dark:bg-emerald-500/10 text-emerald-700 dark:text-emerald-300" : "bg-slate-100 dark:bg-white/5 text-slate-600 dark:text-slate-300"}`}>
              {isVerifying || loading ? (
                <span className="flex items-center gap-2"><span className="size-4 border-2 border-slate-400/40 border-t-slate-500 rounded-full animate-spin" />Checking account…</span>
              ) : (
                <span className="flex items-center gap-2"><MdCheckCircle className="text-lg" />{verifiedName}</span>
              )}
            </div>
          )}

          {error && <p className="rounded-2xl bg-red-50 dark:bg-red-500/10 px-4 py-3 text-sm font-semibold text-red-600 dark:text-red-300">{error}</p>}
          <div className="grid grid-cols-2 gap-3 pt-1">
            <button onClick={onClose} className={btnGhost}>Cancel</button>
            <button onClick={handleContinue} className={btnPrimary}>Continue</button>
          </div>
        </div>
      )}

      {step === "details" && (
        <div className="space-y-4">
          <div className="rounded-2xl border border-slate-200 dark:border-white/10 divide-y divide-slate-100 dark:divide-white/10">
            <div className="flex items-center gap-3 p-4">
              <span className="size-10 rounded-xl bg-[#2f5bff]/10 text-[#2f5bff] flex items-center justify-center text-xl"><MdAccountBalance /></span>
              <div><p className="text-xs font-bold text-slate-500">Bank</p><p className="font-black text-slate-900 dark:text-white">{bankName}</p></div>
            </div>
            <div className="p-4"><p className="text-xs font-bold text-slate-500">Account number</p><p className="font-black tracking-widest text-slate-900 dark:text-white">{accountNumber}</p></div>
            <div className="p-4"><p className="text-xs font-bold text-slate-500">Account name</p><p className="font-black text-slate-900 dark:text-white">{verifiedName}</p></div>
          </div>
          {error && <p className="rounded-2xl bg-red-50 dark:bg-red-500/10 px-4 py-3 text-sm font-semibold text-red-600 dark:text-red-300">{error}</p>}
          <div className="grid grid-cols-2 gap-3 pt-1">
            <button onClick={() => setStep("select")} className={btnGhost}>Back</button>
            <button onClick={handleSubmit} disabled={saving} className={btnPrimary}>{saving ? "Saving…" : "Save account"}</button>
          </div>
        </div>
      )}
    </SheetModal>
  );
};