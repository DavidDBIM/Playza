import { useState } from "react";
import { MdKey, MdChevronRight, MdVisibility, MdVisibilityOff, MdWarning } from "react-icons/md";
import { Link } from "react-router";
import { useAuth } from "@/context/auth";
import { useSecurity } from "@/hooks/profile/useSecurity";
import { useDeactivateUser } from "@/hooks/users/useDeactivateUser";
import { useProfile } from "@/hooks/profile/useProfile";
import { PinModal } from "./PinModal";
import { SectionTitle, Switch } from "./ProfileUI";
import { card, inputCls, btnPrimary, btnGhost } from "./profileStyles";

const Security = () => {
  const { pinStatus, changePassword, updatePreferences, isLoadingPinStatus } = useSecurity();
  const { data: profile } = useProfile();
  const { mutate: deactivateUser, isPending: isDeactivating } = useDeactivateUser();
  const { user } = useAuth();

  const [showDeactivateConfirm, setShowDeactivateConfirm] = useState(false);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [pinModal, setPinModal] = useState<"change" | "create" | null>(null);

  const handleDeactivate = () => {
    if (profile) deactivateUser(profile.id); // the global modal handles the signed-out state
  };

  const handlePasswordUpdate = () => {
    if (!currentPassword || !newPassword) return;
    changePassword({ current_password: currentPassword, new_password: newPassword });
    setCurrentPassword("");
    setNewPassword("");
  };

  const row = "flex items-center justify-between gap-4 p-4 sm:p-5";

  return (
    <>
      {pinModal && <PinModal mode={pinModal} onClose={() => setPinModal(null)} />}

      <div className="space-y-6 max-w-3xl">
        {/* Withdrawals & privacy */}
        <section>
          <SectionTitle title="Withdrawals & privacy" />
          <div className={`${card} divide-y divide-slate-100 dark:divide-white/10`}>
            <div className={row}>
              <div className="flex items-center gap-3 min-w-0">
                <span className="size-11 shrink-0 rounded-2xl bg-[#2f5bff]/10 text-[#2f5bff] flex items-center justify-center text-xl"><MdKey /></span>
                <div className="min-w-0">
                  <p className="font-bold text-slate-900 dark:text-white">Withdrawal PIN</p>
                  <p className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm font-medium text-slate-500 dark:text-slate-400">
                    {isLoadingPinStatus ? (
                      <span className="size-3.5 border-2 border-slate-300 border-t-[#2f5bff] rounded-full animate-spin" />
                    ) : (
                      <span className={`rounded-full px-2 py-0.5 text-[11px] font-bold ${pinStatus?.has_pin ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300" : "bg-red-100 text-red-700 dark:bg-red-500/15 dark:text-red-300"}`}>
                        {pinStatus?.has_pin ? "Active" : "Not set"}
                      </span>
                    )}
                    <span>Needed to withdraw</span>
                  </p>
                </div>
              </div>
              <button onClick={() => setPinModal(pinStatus?.has_pin ? "change" : "create")} className={`${pinStatus?.has_pin ? btnGhost : btnPrimary} h-11! px-4! shrink-0`}>
                {pinStatus?.has_pin ? "Change" : "Create"}
              </button>
            </div>

            <div className={row}>
              <div className="min-w-0">
                <p className="font-bold text-slate-900 dark:text-white">Show my activity</p>
                <p className="mt-0.5 text-sm font-medium text-slate-500 dark:text-slate-400">Let other players see your games</p>
              </div>
              <Switch label="Show my activity" checked={!!user?.show_activity} onChange={(v) => updatePreferences({ show_activity: v })} />
            </div>
          </div>
        </section>

        {/* Password */}
        <section>
          <SectionTitle title="Password" />
          <div className={`${card} p-4 sm:p-5 space-y-4`}>
            <label className="block">
              <span className="mb-1.5 block text-xs font-bold text-slate-600 dark:text-slate-300">Current password</span>
              <input type={showPw ? "text" : "password"} autoComplete="current-password" value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)} placeholder="Current password" className={inputCls} />
            </label>
            <label className="block">
              <span className="mb-1.5 block text-xs font-bold text-slate-600 dark:text-slate-300">New password</span>
              <div className="relative">
                <input type={showPw ? "text" : "password"} autoComplete="new-password" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} placeholder="New password" className={`${inputCls} pr-12`} />
                <button type="button" onClick={() => setShowPw((v) => !v)} aria-label={showPw ? "Hide passwords" : "Show passwords"}
                  className="absolute right-2 top-1/2 -translate-y-1/2 size-9 rounded-xl text-slate-500 dark:text-slate-300 flex items-center justify-center">
                  {showPw ? <MdVisibilityOff className="text-xl" /> : <MdVisibility className="text-xl" />}
                </button>
              </div>
            </label>
            <button onClick={handlePasswordUpdate} disabled={!currentPassword || !newPassword} className={`${btnPrimary} w-full sm:w-auto`}>Update password</button>
          </div>
        </section>

        {/* Legal */}
        <section>
          <SectionTitle title="Legal" />
          <div className={`${card} divide-y divide-slate-100 dark:divide-white/10`}>
            {[["/terms", "Terms & Conditions"], ["/privacy", "Privacy Policy"]].map(([to, label]) => (
              <Link key={to} to={to} className={`${row} font-bold text-slate-900 dark:text-white active:bg-slate-50 dark:active:bg-white/5`}>
                {label}<MdChevronRight className="text-2xl text-slate-400" />
              </Link>
            ))}
          </div>
        </section>

        {/* Danger zone */}
        <section>
          <SectionTitle title="Danger zone" />
          <div className="rounded-3xl border border-red-200 dark:border-red-500/30 bg-red-50 dark:bg-red-500/10 p-4 sm:p-5">
            <div className="flex items-start gap-3">
              <MdWarning className="mt-0.5 shrink-0 text-xl text-red-500" />
              <div>
                <p className="font-black text-slate-900 dark:text-white">Deactivate account</p>
                <p className="mt-1 text-sm font-medium text-slate-600 dark:text-slate-300">
                  You'll be signed out, your wallet is frozen and you're removed from active games. Your data is kept for 90 days, then deleted.
                </p>
              </div>
            </div>
            {!showDeactivateConfirm ? (
              <button onClick={() => setShowDeactivateConfirm(true)} className="mt-4 h-12 w-full sm:w-auto px-6 rounded-2xl border border-red-300 dark:border-red-400/50 bg-white dark:bg-transparent text-sm font-black text-red-600 dark:text-red-300 active:scale-[0.98]">
                Deactivate account
              </button>
            ) : (
              <div className="mt-4 space-y-3">
                <p className="text-sm font-bold text-red-700 dark:text-red-300">Are you sure? This can't be undone.</p>
                <div className="grid grid-cols-2 gap-3">
                  <button onClick={() => setShowDeactivateConfirm(false)} className={btnGhost}>Keep account</button>
                  <button onClick={handleDeactivate} disabled={isDeactivating} className="h-12 rounded-2xl bg-red-600 text-white text-sm font-black active:scale-[0.98] disabled:opacity-50">
                    {isDeactivating ? "Deactivating…" : "Yes, deactivate"}
                  </button>
                </div>
              </div>
            )}
          </div>
        </section>
      </div>
    </>
  );
};

export default Security;