import { useEffect } from "react";
import { MdEdit, MdShare, MdPerson, MdSettings, MdSecurity, MdChevronRight, MdVerified } from "react-icons/md";
import { NavLink, Outlet, useLocation, useNavigate } from "react-router";

import { useProfile } from "../hooks/profile/useProfile";
import { useAuth } from "@/context/auth";
import { type User } from "@/api/users.api";
import { ZASymbol } from "@/components/currency/ZASymbol";
import { ProfileSkeleton } from "@/components/skeletons/ProfileSkeleton";
import SEO from "@/components/SEO";

// Tier thresholds are on PZA points.
const TIERS = [
  { label: "Bronze", min: 0, next: 5000, chip: "bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-200" },
  { label: "Silver", min: 5000, next: 25000, chip: "bg-slate-200 text-slate-700 dark:bg-slate-400/25 dark:text-slate-100" },
  { label: "Gold", min: 25000, next: 100000, chip: "bg-yellow-100 text-yellow-800 dark:bg-yellow-500/20 dark:text-yellow-200" },
  { label: "Platinum", min: 100000, next: null, chip: "bg-cyan-100 text-cyan-800 dark:bg-cyan-500/20 dark:text-cyan-200" },
] as const;

const Profile = () => {
  const { user, isLoading: authLoading } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const { data: profileData, isLoading: profileLoading } = useProfile();

  useEffect(() => {
    if (!authLoading && !profileLoading && !user) {
      navigate("/registration?view=login");
    } else if (location.pathname === "/profile" || location.pathname === "/profile/") {
      navigate("/profile/overview", { replace: true });
    }
  }, [user, authLoading, profileLoading, navigate, location.pathname]);

  const menuItems = [
    { label: "Overview", icon: <MdPerson />, to: "overview" },
    { label: "Settings", icon: <MdSettings />, to: "settings" },
    { label: "Security", icon: <MdSecurity />, to: "security" },
  ];

  if (authLoading || profileLoading) return <ProfileSkeleton />;

  const profile: User | null = profileData
    ? {
        id: profileData.id,
        username: profileData.username,
        email: profileData.email,
        phone: profileData.phone,
        referral_code: profileData.referral_code,
        first_name: profileData.first_name,
        last_name: profileData.last_name,
        avatar_url: profileData.avatar_url,
        created_at: profileData.created_at,
        is_email_verified: profileData.is_email_verified,
        pza_points: profileData.pza_points,
        wallet: profileData.wallet,
        role: "user",
        is_active: true,
        is_verified: true,
        updated_at: profileData.created_at,
      }
    : (user as User | null);

  const pts = profile?.pza_points ?? 0;
  const tier = [...TIERS].reverse().find((t) => pts >= t.min) ?? TIERS[0];
  const progress = tier.next ? Math.min(100, Math.round(((pts - tier.min) / (tier.next - tier.min)) * 100)) : 100;
  const balance = profile?.wallet?.balance ?? 0;
  const fullName = [profile?.first_name, profile?.last_name].filter(Boolean).join(" ");
  const onSettings = location.pathname.includes("/profile/settings");

  const card = "rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10";

  return (
    <div className="relative flex-1 min-w-0 pb-28 md:pb-12">
      <SEO title="My Profile" description="View and manage your Playza profile. Update your details, check your stats and manage account settings." url="/profile" noIndex />

      <div className="mx-auto w-full max-w-5xl px-3 sm:px-4 pt-2">
        <h1 className="text-2xl md:text-3xl font-black tracking-tight text-slate-900 dark:text-white mb-4">Profile</h1>

        <div className="grid gap-4 lg:grid-cols-[340px_1fr] lg:gap-6 items-start">
          {/* ── Left column: identity, balance, referral ── */}
          <div className="space-y-4">
            <section className={`${card} p-5 shadow-[0_10px_34px_-16px_rgba(15,23,42,0.22)]`}>
              <div className="flex items-center gap-4">
                <div className="size-[72px] shrink-0 rounded-full overflow-hidden bg-linear-to-br from-[#2f5bff] to-cyan-400 flex items-center justify-center text-white text-3xl font-black">
                  {profile?.avatar_url ? <img src={profile.avatar_url} alt={profile.username} className="w-full h-full object-cover" /> : (profile?.username?.charAt(0).toUpperCase() || <MdPerson />)}
                </div>
                <div className="min-w-0 flex-1">
                  <h2 className="text-xl font-black text-slate-900 dark:text-white truncate">{profile?.username}</h2>
                  {fullName && <p className="text-sm font-semibold text-slate-600 dark:text-slate-300 truncate">{fullName}</p>}
                  <p className="text-xs font-medium text-slate-500 truncate">{profile?.email}</p>
                </div>
              </div>

              <div className="mt-3 flex flex-wrap items-center gap-1.5">
                {profile?.is_email_verified && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-200 px-2.5 py-1 text-[11px] font-bold"><MdVerified className="text-sm" /> Verified</span>
                )}
                <span className={`rounded-full px-2.5 py-1 text-[11px] font-bold ${tier.chip}`}>{tier.label}</span>
              </div>

              <div className="mt-4">
                <div className="h-2 rounded-full bg-slate-100 dark:bg-white/10 overflow-hidden">
                  <div className="h-full rounded-full bg-[#2f5bff]" style={{ width: `${progress}%` }} />
                </div>
                <p className="mt-1.5 text-xs font-medium text-slate-500">
                  {tier.next ? `${pts.toLocaleString()} / ${tier.next.toLocaleString()} points to next tier` : `${pts.toLocaleString()} points · top tier`}
                </p>
              </div>

              <div className="mt-4 grid grid-cols-2 gap-2.5">
                {!onSettings ? (
                  <button onClick={() => navigate("settings")} className="h-11 rounded-2xl border border-slate-300 dark:border-white/15 text-sm font-bold text-slate-800 dark:text-white flex items-center justify-center gap-1.5 active:scale-[0.98]">
                    <MdEdit /> Edit
                  </button>
                ) : <span />}
                <button
                  onClick={() => { if (navigator.share) navigator.share({ title: "Playza Profile", url: window.location.href }); }}
                  className={`h-11 rounded-2xl bg-[#2f5bff] text-white text-sm font-bold flex items-center justify-center gap-1.5 active:scale-[0.98] ${onSettings ? "col-span-2" : ""}`}
                >
                  <MdShare /> Share
                </button>
              </div>
            </section>

            <section className="rounded-3xl bg-[#2f5bff] text-white p-5 shadow-lg shadow-[#2f5bff]/20">
              <p className="text-xs font-bold uppercase tracking-wider text-white">Balance</p>
              <p className="mt-1 flex items-center gap-2 text-4xl font-black tracking-tight"><ZASymbol className="text-2xl" />{balance.toLocaleString()}</p>
              <div className="mt-4 grid grid-cols-2 gap-2.5">
                <button onClick={() => navigate("/wallet/deposit")} className="h-11 rounded-2xl bg-white text-[#2f5bff] text-sm font-black active:scale-[0.98]">Top up</button>
                <button onClick={() => navigate("/wallet/withdraw")} className="h-11 rounded-2xl bg-black/20 text-white text-sm font-black active:scale-[0.98]">Withdraw</button>
              </div>
            </section>

            <NavLink to="/referral" className="rounded-3xl p-4 flex items-center justify-between border border-amber-200 bg-amber-50 dark:border-amber-400/30 dark:bg-amber-500/10 active:scale-[0.99]">
              <span>
                <span className="block font-black text-slate-900 dark:text-white">Refer &amp; Earn</span>
                <span className="mt-0.5 flex items-center gap-1 text-xs font-semibold text-slate-600 dark:text-slate-300">Get <ZASymbol className="text-[11px]" /> 500 per friend</span>
              </span>
              <MdChevronRight className="text-2xl text-amber-600 dark:text-amber-300" />
            </NavLink>
          </div>

          {/* ── Right column: tabs + page ── */}
          <div className="min-w-0 space-y-4">
            <div className="flex gap-1 rounded-2xl bg-slate-100 dark:bg-white/5 p-1">
              {menuItems.map((item) => (
                <NavLink key={item.label} to={item.to}
                  className={({ isActive }) => `flex-1 h-11 rounded-xl flex items-center justify-center gap-1.5 text-sm font-bold transition ${isActive ? "bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-sm" : "text-slate-500"}`}>
                  <span className="text-base">{item.icon}</span>{item.label}
                </NavLink>
              ))}
            </div>
            <div className="min-w-0"><Outlet /></div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Profile;