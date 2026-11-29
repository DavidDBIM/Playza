import { useState } from "react";
import { MdCheckCircle } from "react-icons/md";
import { useSecurity } from "@/hooks/profile/useSecurity";
import { SheetModal, Field } from "./ProfileUI";
import { inputCls, btnGhost, btnPrimary } from "./profileStyles";

type PinModalProps = {
  mode: "change" | "create";
  onClose: () => void;
};

const pinInput = `${inputCls} text-center text-2xl tracking-[0.6em] font-black`;

export const PinModal = ({ mode, onClose }: PinModalProps) => {
  const { createPin, changePin, isCreatingPin, isChangingPin } = useSecurity();
  const [oldPin, setOldPin] = useState("");
  const [newPin, setNewPin] = useState("");
  const [confirmPin, setConfirmPin] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);

  const loading = isCreatingPin || isChangingPin;
  const onlyDigits = (v: string) => v.replace(/\D/g, "").slice(0, 4);

  const fail = (err: unknown) => {
    const e = err as { response?: { data?: { message?: string } } };
    setError(e.response?.data?.message || "Something went wrong");
  };
  const done = () => { setSuccess(true); setTimeout(onClose, 1800); };

  const handleSubmit = () => {
    setError("");
    if (mode === "change" && oldPin.length < 4) return setError("Enter your current 4-digit PIN.");
    if (newPin.length < 4) return setError("New PIN must be 4 digits.");
    if (newPin !== confirmPin) return setError("PINs do not match.");
    if (mode === "change" && oldPin === newPin) return setError("New PIN must be different from the current PIN.");

    if (mode === "create") createPin(newPin, { onSuccess: done, onError: fail });
    else changePin({ oldPin, newPin }, { onSuccess: done, onError: fail });
  };

  return (
    <SheetModal title={mode === "change" ? "Change PIN" : "Create PIN"} onClose={onClose}>
      {success ? (
        <div className="flex flex-col items-center gap-3 py-8 text-center">
          <MdCheckCircle className="text-6xl text-emerald-500" />
          <p className="text-lg font-black text-slate-900 dark:text-white">PIN {mode === "change" ? "updated" : "created"}</p>
          <p className="text-sm font-medium text-slate-500 dark:text-slate-400">You'll use it to confirm withdrawals.</p>
        </div>
      ) : (
        <div className="space-y-4">
          {mode === "change" && (
            <Field label="Current PIN">
              <input type="password" inputMode="numeric" maxLength={4} placeholder="••••" value={oldPin} onChange={(e) => setOldPin(onlyDigits(e.target.value))} className={pinInput} />
            </Field>
          )}
          <Field label="New PIN">
            <input type="password" inputMode="numeric" maxLength={4} placeholder="••••" value={newPin} onChange={(e) => setNewPin(onlyDigits(e.target.value))} className={pinInput} />
          </Field>
          <Field label="Confirm new PIN">
            <input type="password" inputMode="numeric" maxLength={4} placeholder="••••" value={confirmPin} onChange={(e) => setConfirmPin(onlyDigits(e.target.value))}
              className={`${pinInput} ${confirmPin && confirmPin !== newPin ? "border-red-500!" : ""}`} />
          </Field>
          {error && <p className="rounded-2xl bg-red-50 dark:bg-red-500/10 px-4 py-3 text-sm font-semibold text-red-600 dark:text-red-300">{error}</p>}
          <div className="grid grid-cols-2 gap-3 pt-1">
            <button onClick={onClose} className={btnGhost}>Cancel</button>
            <button onClick={handleSubmit} disabled={loading} className={btnPrimary}>{loading ? "Saving…" : mode === "change" ? "Update PIN" : "Create PIN"}</button>
          </div>
        </div>
      )}
    </SheetModal>
  );
};