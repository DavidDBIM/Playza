import { useState, useEffect, useRef } from "react";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { profileSchema, type ProfileFormValues } from "@/schemas/user.schema";
import { MdAdd, MdCheck, MdDelete, MdInfoOutline } from "react-icons/md";
import {
  useProfile,
  useUpdateProfile,
  useBankAccounts,
  useSetPrimaryBankAccount,
  useRemoveBankAccount,
} from "../../hooks/profile/useProfile";
import { useAuth } from "../../context/auth";
import type { BankAccount } from "../../api/profile.api";

import { AddPaymentMethodModal } from "./AddPaymentMethodModal";
import { SheetModal, Field, SectionTitle } from "./ProfileUI";
import { card, inputCls } from "./profileStyles";

const AVATARS = [
  "https://api.dicebear.com/7.x/bottts/svg?seed=playza1&backgroundColor=b6e3f4",
  "https://api.dicebear.com/7.x/bottts/svg?seed=playza2&backgroundColor=c0aede",
  "https://api.dicebear.com/7.x/bottts/svg?seed=playza3&backgroundColor=d1f4d0",
  "https://api.dicebear.com/7.x/bottts/svg?seed=playza4&backgroundColor=ffd6a5",
  "https://api.dicebear.com/7.x/bottts/svg?seed=playza5&backgroundColor=ffccd5",
  "https://api.dicebear.com/7.x/bottts/svg?seed=playza6&backgroundColor=b6e3f4",
  "https://api.dicebear.com/7.x/adventurer/svg?seed=felix&backgroundColor=b6e3f4",
  "https://api.dicebear.com/7.x/adventurer/svg?seed=aneka&backgroundColor=c0aede",
  "https://api.dicebear.com/7.x/adventurer/svg?seed=liam&backgroundColor=d1f4d0",
  "https://api.dicebear.com/7.x/adventurer/svg?seed=jade&backgroundColor=ffd6a5",
  "https://api.dicebear.com/7.x/adventurer/svg?seed=zara&backgroundColor=ffccd5",
  "https://api.dicebear.com/7.x/adventurer/svg?seed=kobe&backgroundColor=b6e3f4",
  "https://api.dicebear.com/7.x/pixel-art/svg?seed=gamer1&backgroundColor=1a1a2e",
  "https://api.dicebear.com/7.x/pixel-art/svg?seed=gamer2&backgroundColor=16213e",
  "https://api.dicebear.com/7.x/pixel-art/svg?seed=gamer3&backgroundColor=0f3460",
  "https://api.dicebear.com/7.x/pixel-art/svg?seed=gamer4&backgroundColor=533483",
  "https://api.dicebear.com/7.x/pixel-art/svg?seed=gamer5&backgroundColor=e94560",
  "https://api.dicebear.com/7.x/pixel-art/svg?seed=gamer6&backgroundColor=1a1a2e",
  "https://api.dicebear.com/7.x/fun-emoji/svg?seed=joy",
  "https://api.dicebear.com/7.x/fun-emoji/svg?seed=zap",
  "https://api.dicebear.com/7.x/fun-emoji/svg?seed=fire",
  "https://api.dicebear.com/7.x/fun-emoji/svg?seed=king",
  "https://api.dicebear.com/7.x/fun-emoji/svg?seed=wolf",
  "https://api.dicebear.com/7.x/fun-emoji/svg?seed=lion",
  "https://api.dicebear.com/7.x/lorelei/svg?seed=ace&backgroundColor=b6e3f4",
  "https://api.dicebear.com/7.x/lorelei/svg?seed=nova&backgroundColor=c0aede",
  "https://api.dicebear.com/7.x/lorelei/svg?seed=lyra&backgroundColor=d1f4d0",
  "https://api.dicebear.com/7.x/lorelei/svg?seed=orion&backgroundColor=ffd6a5",
  "https://api.dicebear.com/7.x/micah/svg?seed=zeus&backgroundColor=b6e3f4",
  "https://api.dicebear.com/7.x/micah/svg?seed=ares&backgroundColor=c0aede",
];

const Settings = () => {
  const { data: profile, isLoading } = useProfile();
  const { mutate: updateProfile, isPending } = useUpdateProfile();
  const { updateProfile: updateAuthState } = useAuth();

  const [showAddMethod, setShowAddMethod] = useState(false);

  const { data: bankAccounts = [], refetch: refetchBanks } = useBankAccounts();
  const { mutate: setPrimary } = useSetPrimaryBankAccount();
  const { mutate: removeAccount } = useRemoveBankAccount();

  const handleSetPrimary = (accountId: string) => {
    setPrimary(accountId);
  };

  const handleRemoveAccount = (accountId: string) => {
    if (!confirm("Remove this bank account?")) return;
    removeAccount(accountId);
  };

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    control,
    formState: { errors, isDirty },
  } = useForm<ProfileFormValues>({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      firstName: profile?.first_name || "",
      lastName: profile?.last_name || "",
      phone: profile?.phone || "",
      avatarUrl: profile?.avatar_url || "",
      tagline: profile?.tagline || "",
      bio: profile?.bio || "",
      showActivity: profile?.show_activity ?? true,
    },
  });

  const avatarUrl = useWatch({ control, name: "avatarUrl" });
  const [showAvatarPicker, setShowAvatarPicker] = useState(false);

  const initialized = useRef(false);

  useEffect(() => {
    if (profile && !initialized.current) {
      reset({
        firstName: profile.first_name || "",
        lastName: profile.last_name || "",
        phone: profile.phone || "",
        avatarUrl: profile.avatar_url || "",
        tagline: profile.tagline || "",
        bio: profile.bio || "",
        showActivity: profile.show_activity ?? true,
      });
      initialized.current = true;
    }
  }, [profile, reset]);

  const onProfileSubmit = (data: ProfileFormValues) => {
    // reset form to remove dirty state instantly
    reset(data);

    updateProfile(
      {
        first_name: data.firstName,
        last_name: data.lastName,
        phone: data.phone,
        avatar_url: data.avatarUrl,
        tagline: data.tagline,
        bio: data.bio,
      },
      {
        onSuccess: () => {
          updateAuthState({
            firstName: data.firstName,
            lastName: data.lastName,
            phone: data.phone,
            avatarUrl: data.avatarUrl,
          });
        },
        onError: () => {},
      },
    );
  };

  if (isLoading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[40vh] gap-3">
        <div className="size-9 border-[3px] border-[#2f5bff] border-t-transparent rounded-full animate-spin" />
        <p className="text-sm font-bold text-slate-500">Loading settings…</p>
      </div>
    );
  }

  const currentAvatar = avatarUrl || profile?.avatar_url;

  return (
    <>
      {showAddMethod && <AddPaymentMethodModal onClose={() => setShowAddMethod(false)} onSuccess={() => refetchBanks()} />}

      {showAvatarPicker && (
        <SheetModal title="Choose your avatar" onClose={() => setShowAvatarPicker(false)}>
          <div className="grid grid-cols-4 sm:grid-cols-5 gap-3">
            {AVATARS.map((url) => {
              const selected = currentAvatar === url;
              return (
                <button key={url} type="button" aria-label="Choose avatar"
                  onClick={() => {
                    setValue("avatarUrl", url, { shouldDirty: true });
                    updateAuthState({ avatarUrl: url });
                    updateProfile({ avatar_url: url });
                    setShowAvatarPicker(false);
                  }}
                  className={`relative aspect-square rounded-2xl overflow-hidden border-2 active:scale-95 transition ${selected ? "border-[#2f5bff]" : "border-slate-200 dark:border-white/15"}`}>
                  <img src={url} alt="" loading="lazy" className="w-full h-full object-cover bg-slate-100 dark:bg-slate-800" />
                  {selected && <span className="absolute inset-0 bg-[#2f5bff]/25 flex items-center justify-center"><span className="size-6 rounded-full bg-[#2f5bff] text-white flex items-center justify-center"><MdCheck /></span></span>}
                </button>
              );
            })}
          </div>
        </SheetModal>
      )}

      <form onSubmit={handleSubmit(onProfileSubmit)} className="space-y-6 max-w-3xl">
        {/* Profile */}
        <section>
          <SectionTitle title="Profile" />
          <div className={`${card} p-4 sm:p-5 space-y-5`}>
            <div className="flex items-center gap-4">
              <button type="button" onClick={() => setShowAvatarPicker(true)} aria-label="Change avatar"
                className="size-20 shrink-0 rounded-full overflow-hidden bg-slate-100 dark:bg-white/10 border-2 border-slate-200 dark:border-white/15 flex items-center justify-center text-3xl">
                {currentAvatar ? <img src={currentAvatar} alt="Your avatar" className="w-full h-full object-cover" /> : "🎮"}
              </button>
              <div>
                <p className="font-black text-slate-900 dark:text-white">{profile?.username}</p>
                <button type="button" onClick={() => setShowAvatarPicker(true)} className="mt-1 text-sm font-bold text-[#2f5bff] dark:text-blue-400">Change avatar</button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Field label="First name" locked={!!profile?.first_name} error={errors.firstName?.message}>
                <input {...register("firstName")} readOnly={!!profile?.first_name} type="text" placeholder="First name" autoComplete="given-name" className={inputCls} />
              </Field>
              <Field label="Last name" locked={!!profile?.last_name} error={errors.lastName?.message}>
                <input {...register("lastName")} readOnly={!!profile?.last_name} type="text" placeholder="Last name" autoComplete="family-name" className={inputCls} />
              </Field>
            </div>

            <p className="flex items-start gap-2 rounded-2xl bg-amber-50 dark:bg-amber-500/10 px-4 py-3 text-sm font-semibold text-amber-800 dark:text-amber-200">
              <MdInfoOutline className="mt-0.5 shrink-0 text-lg" />
              Your name must match your bank account name, or withdrawals will fail.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Field label="Email" locked><input type="email" value={profile?.email || ""} readOnly className={inputCls} /></Field>
              <Field label="Phone" locked={!!profile?.phone} error={errors.phone?.message}>
                <input {...register("phone")} readOnly={!!profile?.phone} type="tel" placeholder="080 000 0000" autoComplete="tel" className={inputCls} />
              </Field>
              <Field label="Nickname" locked><input type="text" value={profile?.username || ""} readOnly className={inputCls} /></Field>
              <Field label="Tagline"><input {...register("tagline")} type="text" placeholder="The Subway Legend" className={inputCls} /></Field>
            </div>

            <Field label="About me">
              <textarea {...register("bio")} rows={4} placeholder="Tell other players about yourself" className={`${inputCls} h-auto py-3 resize-none`} />
            </Field>
          </div>
        </section>

        {/* Bank accounts */}
        <section id="financial-methods">
          <SectionTitle title="Bank accounts" hint="Where your winnings are paid" />
          <div className="space-y-3">
            {bankAccounts.map((acc: BankAccount) => (
              <div key={acc.id} className={`${card} p-4 ${acc.is_primary ? "border-[#2f5bff]/50!" : ""}`}>
                <div className="flex items-center gap-3">
                  <span className="size-12 shrink-0 rounded-2xl bg-[#2f5bff]/10 text-[#2f5bff] dark:text-blue-300 flex items-center justify-center text-lg font-black">{acc.bank_name?.[0]}</span>
                  <div className="min-w-0 flex-1">
                    <p className="flex flex-wrap items-center gap-2 font-black text-slate-900 dark:text-white">
                      <span className="truncate">{acc.bank_name}</span>
                      {acc.is_primary && <span className="rounded-full bg-[#2f5bff]/10 px-2 py-0.5 text-[11px] font-bold text-[#2f5bff] dark:text-blue-300">Primary</span>}
                    </p>
                    <p className="mt-0.5 text-sm font-semibold tracking-wider text-slate-500 dark:text-slate-400">{acc.account_number}</p>
                  </div>
                </div>
                <div className="mt-3 grid grid-cols-2 gap-2">
                  {!acc.is_primary ? (
                    <button type="button" onClick={() => handleSetPrimary(acc.id)} className="h-11 rounded-xl border border-slate-300 dark:border-white/20 text-sm font-bold text-slate-800 dark:text-white active:scale-[0.98]">Make primary</button>
                  ) : <span />}
                  <button type="button" onClick={() => handleRemoveAccount(acc.id)} aria-label="Remove account"
                    className="h-11 rounded-xl bg-red-50 dark:bg-red-500/15 text-sm font-bold text-red-700 dark:text-red-300 flex items-center justify-center gap-1.5 active:scale-[0.98] col-start-2">
                    <MdDelete className="text-lg" /> Remove
                  </button>
                </div>
              </div>
            ))}

            <button type="button" onClick={() => setShowAddMethod(true)}
              className="w-full h-14 rounded-3xl border-2 border-dashed border-slate-300 dark:border-white/20 text-sm font-black text-slate-700 dark:text-slate-200 flex items-center justify-center gap-2 active:scale-[0.99]">
              <MdAdd className="text-xl" /> Add bank account
            </button>
          </div>
        </section>

        {/* Save bar — only when something changed; sits above the bottom navigation on phones */}
        {isDirty && (
          <div className="sticky bottom-24 md:bottom-4 z-20">
            <div className="flex items-center justify-between gap-3 rounded-3xl bg-slate-900 dark:bg-white text-white dark:text-slate-900 p-3 pl-5 shadow-2xl">
              <span className="text-sm font-bold">Unsaved changes</span>
              <div className="flex gap-2">
                <button type="button" onClick={() => reset()} className="h-11 px-4 rounded-2xl text-sm font-bold bg-white/15 dark:bg-slate-900/10 active:scale-[0.98]">Reset</button>
                <button type="submit" disabled={isPending} className="h-11 px-5 rounded-2xl text-sm font-black bg-[#2f5bff] text-white active:scale-[0.98] disabled:opacity-50">{isPending ? "Saving…" : "Save"}</button>
              </div>
            </div>
          </div>
        )}
      </form>
    </>
  );
};

export default Settings;