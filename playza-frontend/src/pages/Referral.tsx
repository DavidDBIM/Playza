import { useState, useMemo } from "react";
import { Link } from "react-router";
import {
  MdContentCopy, MdShare, MdCheckCircle, MdHourglassEmpty, MdCancel, MdSearch, MdEmojiEvents,
  MdGroupAdd, MdChevronLeft, MdChevronRight, MdInfoOutline, MdPeopleAlt,
} from "react-icons/md";
import { FaWhatsapp, FaTwitter, FaTelegram } from "react-icons/fa";
import { useAuth } from "@/context/auth";
import { ZASymbol } from "@/components/currency/ZASymbol";
import { useReferralStats } from "@/hooks/referral/useReferralStats";
import { useRequestReferralPayout, useReferralPayoutRequests } from "../hooks/referral/useRequestReferralPayout";
import { ReferralSkeleton } from "@/components/skeletons/ReferralSkeleton";
import { type ReferralRecord } from "@/api/referral.api";
import { SheetModal } from "@/components/profile/ProfileUI";
import { card } from "@/components/profile/profileStyles";
import SEO from "@/components/SEO";

const REWARD = 500; // ZA per friend who finishes a tournament (matches the server)
const PER_PAGE = 6;

type RowStatus = "earned" | "waiting" | "unverified" | "failed";
const STATUS_UI: Record<RowStatus, { label: string; cls: string }> = {
  earned: { label: "Earned", cls: "bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300" },
  waiting: { label: "Needs a tournament", cls: "bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-200" },
  unverified: { label: "Email not verified", cls: "bg-slate-100 text-slate-600 dark:bg-white/10 dark:text-slate-300" },
  failed: { label: "Inactive", cls: "bg-slate-100 text-slate-600 dark:bg-white/10 dark:text-slate-300" },
};

/* ─── Share sheet ─────────────────────────────────────────────────────────── */
function ShareSheet({ referralLink, onClose }: { referralLink: string; onClose: () => void }) {
  const [copied, setCopied] = useState(false);
  const text = encodeURIComponent("Join me on Playza and compete for real cash: ");

  const copy = () => {
    navigator.clipboard?.writeText(referralLink);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };
  const nativeShare = async () => {
    try { await navigator.share({ title: "Join Playza", text: "Join me on Playza and compete for real cash!", url: referralLink }); } catch { /* dismissed */ }
  };

  const socials = [
    { href: `https://wa.me/?text=${text}${referralLink}`, Icon: FaWhatsapp, label: "WhatsApp", color: "#25D366" },
    { href: `https://twitter.com/intent/tweet?text=${text}&url=${referralLink}`, Icon: FaTwitter, label: "Twitter", color: "#1DA1F2" },
    { href: `https://t.me/share/url?url=${referralLink}&text=${text}`, Icon: FaTelegram, label: "Telegram", color: "#0088cc" },
  ];

  return (
    <SheetModal title="Share your link" onClose={onClose}>
      <div className="flex items-center gap-2 rounded-2xl border border-slate-200 dark:border-white/15 bg-slate-50 dark:bg-white/5 p-2 pl-4">
        <span className="flex-1 min-w-0 truncate font-mono text-xs text-slate-600 dark:text-slate-300">{referralLink}</span>
        <button onClick={copy} className={`h-10 shrink-0 rounded-xl px-4 text-sm font-black text-white ${copied ? "bg-emerald-600" : "bg-[#2f5bff]"}`}>{copied ? "Copied" : "Copy"}</button>
      </div>

      {typeof navigator !== "undefined" && "share" in navigator && (
        <button onClick={nativeShare} className="mt-3 h-12 w-full rounded-2xl bg-[#2f5bff] text-sm font-black text-white flex items-center justify-center gap-2 active:scale-[0.98]">
          <MdShare className="text-lg" /> Share…
        </button>
      )}

      <div className="mt-3 grid grid-cols-3 gap-3">
        {socials.map(({ href, Icon, label, color }) => (
          <a key={label} href={href} target="_blank" rel="noreferrer"
            className="flex flex-col items-center gap-1.5 rounded-2xl border border-slate-200 dark:border-white/15 py-4 active:scale-[0.97]">
            <Icon className="text-2xl" style={{ color }} />
            <span className="text-xs font-bold text-slate-700 dark:text-slate-200">{label}</span>
          </a>
        ))}
      </div>
    </SheetModal>
  );
}

/* ─── Page ────────────────────────────────────────────────────────────────── */
const Referral = () => {
  const { user, isLoading: authLoading } = useAuth();
  const { data: stats, isLoading: statsLoading } = useReferralStats();
  const { mutateAsync: requestPayout, isPending: requestingPayout } = useRequestReferralPayout();
  const { data: payoutRequests } = useReferralPayoutRequests();

  const [shareOpen, setShareOpen] = useState(false);
  const [payoutError, setPayoutError] = useState<string | null>(null);
  const [payoutSuccess, setPayoutSuccess] = useState(false);
  const [copied, setCopied] = useState(false);
  const [filter, setFilter] = useState<"All" | "Earned" | "Waiting">("All");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);

  const rows = useMemo(() => (stats?.referrals ?? []).map((r: ReferralRecord) => {
    const name = r.users?.username || "Unknown";
    const status: RowStatus = r.status === "rewarded" ? "earned" : r.status === "email_verified" ? "waiting" : r.status === "pending" ? "unverified" : "failed";
    return {
      id: r.id, name, initial: name.charAt(0).toUpperCase(), status,
      date: new Date(r.created_at).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "2-digit" }),
    };
  }), [stats?.referrals]);

  const filtered = useMemo(() => rows.filter((r) => {
    const okStatus = filter === "All" || (filter === "Earned" ? r.status === "earned" : r.status !== "earned");
    return okStatus && r.name.toLowerCase().includes(search.toLowerCase());
  }), [rows, filter, search]);

  if (authLoading || (user && statsLoading)) return <ReferralSkeleton />;

  /* ── Signed-out ── */
  if (!user) {
    return (
      <div className="relative flex-1 min-w-0 flex items-center justify-center min-h-[70vh] px-4 pb-28">
        <div className={`${card} w-full max-w-sm p-8 text-center shadow-[0_10px_34px_-16px_rgba(15,23,42,0.22)]`}>
          <div className="mx-auto size-16 rounded-2xl bg-[#2f5bff]/10 text-[#2f5bff] dark:text-blue-300 flex items-center justify-center text-3xl"><MdGroupAdd /></div>
          <h1 className="mt-4 text-2xl font-black tracking-tight text-slate-900 dark:text-white">Refer &amp; Earn</h1>
          <p className="mt-1 text-sm font-semibold text-slate-600 dark:text-slate-300">Earn <span className="inline-flex items-center gap-1 whitespace-nowrap"><ZASymbol className="text-xs" />{REWARD}</span> for every friend who joins</p>
          <div className="mt-6 grid gap-3">
            <Link to="/registration?view=signup" className="h-12 rounded-2xl bg-[#2f5bff] text-sm font-black text-white flex items-center justify-center">Create account</Link>
            <Link to="/registration?view=login" className="h-12 rounded-2xl border border-slate-300 dark:border-white/20 text-sm font-bold text-slate-800 dark:text-white flex items-center justify-center">Log in</Link>
          </div>
        </div>
      </div>
    );
  }

  const referralLink = `${window.location.origin}/registration?referral_code=${stats?.referral_code || user?.referralCode || ""}`;
  const total = stats?.total_referrals ?? 0;
  const qualified = stats?.verified_referrals ?? 0;
  const waiting = Math.max(0, total - qualified);
  const pendingZa = stats?.pending_za ?? 0;
  const totalZaEarned = stats?.total_za_earned ?? 0;
  const hasPendingRequest = (payoutRequests ?? []).some((r) => r.status === "pending");
  const totalPages = Math.ceil(filtered.length / PER_PAGE);
  const paginated = filtered.slice((page - 1) * PER_PAGE, page * PER_PAGE);

  const handleCopy = () => {
    navigator.clipboard?.writeText(referralLink);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  async function handleRequestPayout() {
    if (pendingZa <= 0 || hasPendingRequest || requestingPayout) return;
    setPayoutError(null);
    setPayoutSuccess(false);
    try {
      await requestPayout();
      setPayoutSuccess(true);
      setTimeout(() => setPayoutSuccess(false), 5000);
    } catch (err: unknown) {
      const e = err as { response?: { data?: { message?: string } } };
      setPayoutError(e.response?.data?.message ?? "Request failed. Please try again.");
    }
  }

  const steps = [
    { t: "Share your link", d: "Send it to friends on WhatsApp, Telegram or anywhere." },
    { t: "They sign up", d: "They join with your link and verify their email." },
    { t: "They finish a tournament", d: "A chess or quiz tournament. Head-to-head matches don't count." },
    { t: `You earn ZA ${REWARD}`, d: "Request your earnings and they're added to your wallet." },
  ];

  return (
    <div className="relative flex-1 min-w-0 pb-28 md:pb-12">
      <SEO title="Refer & Earn" description="Invite friends to Playza and earn ZA when they play." url="/referral" noIndex />
      {shareOpen && <ShareSheet referralLink={referralLink} onClose={() => setShareOpen(false)} />}

      <div className="mx-auto w-full max-w-5xl px-3 sm:px-4 pt-2 space-y-4">
        {/* Header */}
        <div className="flex items-start justify-between gap-3">
          <div>
            <h1 className="text-2xl md:text-3xl font-black tracking-tight text-slate-900 dark:text-white">Refer &amp; Earn</h1>
            <p className="mt-1 text-sm font-semibold text-slate-600 dark:text-slate-300">Earn <span className="inline-flex items-center gap-1 whitespace-nowrap"><ZASymbol className="text-xs" />{REWARD}</span> for every friend who finishes a tournament</p>
          </div>
          <Link to="/leaderboard?tab=Referral" className="shrink-0 h-11 px-4 rounded-2xl border border-slate-300 dark:border-white/20 text-sm font-bold text-slate-800 dark:text-white flex items-center gap-1.5 active:scale-[0.98]">
            <MdEmojiEvents className="text-lg text-amber-500" /><span className="hidden sm:inline">Leaderboard</span>
          </Link>
        </div>

        <div className="grid gap-4 lg:grid-cols-[1fr_380px] items-start">
          {/* ── Main column ── */}
          <div className="space-y-4 min-w-0 lg:order-1 order-2">
            {/* How it works */}
            <section className={`${card} p-5`}>
              <h2 className="text-lg font-black tracking-tight text-slate-900 dark:text-white">How it works</h2>
              <ol className="mt-4 space-y-4">
                {steps.map((s, i) => (
                  <li key={s.t} className="flex gap-3.5">
                    <span className="size-8 shrink-0 rounded-full bg-[#2f5bff] text-white text-sm font-black flex items-center justify-center">{i + 1}</span>
                    <div className="min-w-0">
                      <p className="font-black text-slate-900 dark:text-white">{s.t}</p>
                      <p className="mt-0.5 text-sm font-medium text-slate-600 dark:text-slate-300">{s.d}</p>
                    </div>
                  </li>
                ))}
              </ol>
            </section>

            {/* Friends */}
            <section className={`${card} overflow-hidden`}>
              <div className="p-4 sm:p-5 space-y-3">
                <h2 className="text-lg font-black tracking-tight text-slate-900 dark:text-white">Your friends</h2>
                {rows.length > 0 && (
                  <div className="flex flex-col sm:flex-row gap-2.5">
                    <div className="flex rounded-2xl bg-slate-100 dark:bg-white/5 p-1 sm:w-72">
                      {(["All", "Earned", "Waiting"] as const).map((f) => (
                        <button key={f} onClick={() => { setFilter(f); setPage(1); }}
                          className={`flex-1 h-10 rounded-xl text-sm font-bold transition ${filter === f ? "bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-sm" : "text-slate-600 dark:text-slate-300"}`}>{f}</button>
                      ))}
                    </div>
                    <div className="relative flex-1">
                      <MdSearch className="absolute left-3.5 top-1/2 -translate-y-1/2 text-lg text-slate-500" />
                      <input value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} placeholder="Search friends"
                        className="w-full h-12 pl-10 pr-3 rounded-2xl border border-slate-200 dark:border-white/15 bg-white dark:bg-slate-950 text-sm font-semibold text-slate-900 dark:text-white placeholder:text-slate-500 dark:placeholder:text-slate-400 outline-none focus:border-[#2f5bff]" />
                    </div>
                  </div>
                )}
              </div>

              {rows.length === 0 ? (
                <div className="px-6 pb-10 pt-2 text-center">
                  <MdPeopleAlt className="mx-auto text-5xl text-slate-300 dark:text-slate-600" />
                  <p className="mt-2 font-black text-slate-800 dark:text-white">No friends yet</p>
                  <p className="mt-1 text-sm font-medium text-slate-500 dark:text-slate-400">Share your link to get started.</p>
                  <button onClick={() => setShareOpen(true)} className="mt-4 h-12 px-6 rounded-2xl bg-[#2f5bff] text-sm font-black text-white active:scale-[0.98]">Share link</button>
                </div>
              ) : paginated.length === 0 ? (
                <p className="px-6 pb-10 pt-2 text-center text-sm font-bold text-slate-500 dark:text-slate-400">No friends match this filter</p>
              ) : (
                <div className="divide-y divide-slate-100 dark:divide-white/10 border-t border-slate-100 dark:border-white/10">
                  {paginated.map((r) => (
                    <div key={r.id} className="flex items-center gap-3 px-4 sm:px-5 py-3.5">
                      <span className="size-11 shrink-0 rounded-2xl bg-[#2f5bff]/10 text-[#2f5bff] dark:text-blue-300 text-base font-black flex items-center justify-center">{r.initial}</span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate font-bold text-slate-900 dark:text-white">{r.name}</p>
                        <p className="text-xs font-medium text-slate-500 dark:text-slate-400">Joined {r.date}</p>
                      </div>
                      <div className="shrink-0 text-right">
                        {r.status === "earned" && <p className="flex items-center justify-end gap-1 font-black text-emerald-700 dark:text-emerald-400">+<ZASymbol className="text-xs" />{REWARD}</p>}
                        <span className={`mt-0.5 inline-block rounded-full px-2.5 py-0.5 text-[11px] font-bold ${STATUS_UI[r.status].cls}`}>{STATUS_UI[r.status].label}</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {totalPages > 1 && (
                <div className="flex items-center justify-between p-4 border-t border-slate-100 dark:border-white/10">
                  <button onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={page === 1} className="h-11 px-4 rounded-2xl border border-slate-300 dark:border-white/20 text-sm font-bold text-slate-800 dark:text-white flex items-center gap-1 disabled:opacity-40"><MdChevronLeft /> Prev</button>
                  <span className="text-sm font-semibold text-slate-600 dark:text-slate-300">Page {page} of {totalPages}</span>
                  <button onClick={() => setPage((p) => Math.min(totalPages, p + 1))} disabled={page === totalPages} className="h-11 px-4 rounded-2xl border border-slate-300 dark:border-white/20 text-sm font-bold text-slate-800 dark:text-white flex items-center gap-1 disabled:opacity-40">Next <MdChevronRight /></button>
                </div>
              )}
            </section>
          </div>

          {/* ── Side column: link, earnings, stats ── */}
          <div className="space-y-4 min-w-0 lg:order-2 order-1">
            {/* Link */}
            <section className="rounded-3xl bg-[#2f5bff] p-5 text-white shadow-lg shadow-[#2f5bff]/20">
              <p className="text-xs font-bold uppercase tracking-wider text-white">Your link</p>
              <p className="mt-2 truncate rounded-2xl bg-black/20 px-4 py-3 font-mono text-xs text-white">{referralLink}</p>
              <div className="mt-3 grid grid-cols-2 gap-2.5">
                <button onClick={handleCopy} className="h-12 rounded-2xl bg-white text-[#2f5bff] text-sm font-black flex items-center justify-center gap-1.5 active:scale-[0.98]">
                  <MdContentCopy className="text-lg" />{copied ? "Copied" : "Copy"}
                </button>
                <button onClick={() => setShareOpen(true)} className="h-12 rounded-2xl bg-black/20 text-white text-sm font-black flex items-center justify-center gap-1.5 active:scale-[0.98]">
                  <MdShare className="text-lg" /> Share
                </button>
              </div>
            </section>

            {/* Stats */}
            <div className="grid grid-cols-3 gap-3">
              {[{ l: "Joined", v: total }, { l: "Earned", v: qualified, t: "text-emerald-700 dark:text-emerald-400" }, { l: "Waiting", v: waiting }].map((s) => (
                <div key={s.l} className={`${card} p-4 text-center`}>
                  <p className={`text-2xl font-black tracking-tight ${s.t ?? "text-slate-900 dark:text-white"}`}>{s.v}</p>
                  <p className="mt-0.5 text-[11px] font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">{s.l}</p>
                </div>
              ))}
            </div>

            {/* Earnings */}
            <section className={`${card} p-5 space-y-4`}>
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">Available to request</p>
                <p className="mt-1 flex items-center gap-2 text-4xl font-black tracking-tight text-slate-900 dark:text-white"><ZASymbol className="text-2xl" />{pendingZa.toLocaleString()}</p>
                <p className="mt-1 flex items-center gap-1 text-sm font-semibold text-slate-600 dark:text-slate-300">All-time earned <ZASymbol className="text-[11px]" />{totalZaEarned.toLocaleString()}</p>
              </div>

              <p className="flex items-start gap-2 rounded-2xl bg-amber-50 dark:bg-amber-500/10 px-4 py-3 text-sm font-semibold text-amber-900 dark:text-amber-200">
                <MdInfoOutline className="mt-0.5 shrink-0 text-lg" />
                Requests are reviewed, then added to your wallet. This usually takes up to 24 hours.
              </p>

              {payoutError && <p className="flex items-center gap-2 rounded-2xl bg-red-50 dark:bg-red-500/10 px-4 py-3 text-sm font-semibold text-red-700 dark:text-red-300"><MdCancel className="shrink-0 text-lg" />{payoutError}</p>}
              {payoutSuccess && <p className="flex items-center gap-2 rounded-2xl bg-emerald-50 dark:bg-emerald-500/10 px-4 py-3 text-sm font-semibold text-emerald-800 dark:text-emerald-300"><MdCheckCircle className="shrink-0 text-lg" />Request sent. We'll review it shortly.</p>}

              {hasPendingRequest ? (
                <p className="flex h-12 items-center justify-center gap-2 rounded-2xl bg-amber-50 dark:bg-amber-500/10 text-sm font-black text-amber-900 dark:text-amber-200"><MdHourglassEmpty className="text-lg" />Request pending review</p>
              ) : (
                <button onClick={handleRequestPayout} disabled={pendingZa <= 0 || requestingPayout}
                  className="h-12 w-full rounded-2xl bg-[#2f5bff] text-sm font-black text-white active:scale-[0.98] disabled:bg-slate-100 disabled:text-slate-500 dark:disabled:bg-white/10 dark:disabled:text-slate-400 disabled:cursor-not-allowed">
                  {requestingPayout ? "Sending…" : pendingZa <= 0 ? "Nothing to request yet" : `Request ZA ${pendingZa.toLocaleString()}`}
                </button>
              )}

              {(payoutRequests ?? []).length > 0 && (
                <div>
                  <p className="text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-300">Recent requests</p>
                  <div className="mt-1 divide-y divide-slate-100 dark:divide-white/10">
                    {(payoutRequests ?? []).slice(0, 3).map((r) => (
                      <div key={r.id} className="flex items-center justify-between py-2.5">
                        <span className="text-sm font-semibold text-slate-700 dark:text-slate-200">{new Date(r.created_at).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "2-digit" })}</span>
                        <span className="flex items-center gap-2">
                          <span className="flex items-center gap-1 font-black text-slate-900 dark:text-white"><ZASymbol className="text-[10px]" />{r.amount.toLocaleString()}</span>
                          <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold capitalize ${r.status === "approved" ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-500/20 dark:text-emerald-300" : r.status === "pending" ? "bg-amber-100 text-amber-800 dark:bg-amber-500/20 dark:text-amber-200" : "bg-red-100 text-red-700 dark:bg-red-500/20 dark:text-red-300"}`}>{r.status}</span>
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </section>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Referral;