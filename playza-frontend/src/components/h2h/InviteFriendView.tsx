import React from 'react';
import { ArrowLeft } from 'lucide-react';
import { ZASymbol } from '@/components/currency/ZASymbol';

interface InviteFriendViewProps {
  inviteMobileTab: "create" | "join" | null;
  setInviteMobileTab: (tab: "create" | "join" | null) => void;
  customStake: string;
  setCustomStake: (val: string) => void;
  addStake: (amt: number) => void;
  handleCreateChallenge: () => void;
  handleJoinByCode: (e: React.FormEvent) => void;
  joinCode: string;
  setJoinCode: (val: string) => void;
  loading: boolean;
  setView: (view: 'hub' | 'quick' | 'invite' | 'bot') => void;
}

const InviteFriendView = ({
  inviteMobileTab, setInviteMobileTab, customStake, setCustomStake,
  handleCreateChallenge, handleJoinByCode, joinCode, setJoinCode, loading, setView,
}: InviteFriendViewProps) => {
  const tab = inviteMobileTab ?? "create";
  const stake = parseInt(customStake) || 0;

  return (
    <div className="w-full max-w-md mx-auto px-4 py-2">
      <button onClick={() => setView("hub")} className="inline-flex items-center gap-1.5 text-sm font-bold text-slate-500 hover:text-slate-900 dark:hover:text-white mb-4">
        <ArrowLeft className="w-4 h-4" /> Back
      </button>
      <h2 className="text-2xl font-black tracking-tight text-slate-900 dark:text-white mb-4">Invite friend</h2>

      <div className="flex rounded-2xl bg-slate-100 dark:bg-white/5 p-1 mb-4">
        {([["create", "Create room"], ["join", "Join with code"]] as const).map(([key, label]) => (
          <button key={key} onClick={() => setInviteMobileTab(key)}
            className={`flex-1 h-11 rounded-xl text-sm font-bold transition ${tab === key ? "bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-sm" : "text-slate-500"}`}>
            {label}
          </button>
        ))}
      </div>

      <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-white/10 shadow-sm p-5">
        {tab === "create" ? (
          <div className="space-y-4">
            <p className="text-xs font-bold uppercase tracking-wider text-slate-500">Stake</p>
            <div className="grid grid-cols-3 gap-2.5">
              {[100, 200, 500].map((amt) => (
                <button key={amt} onClick={() => setCustomStake(String(amt))}
                  className={`h-14 rounded-2xl font-black text-lg transition active:scale-95 ${stake === amt ? "bg-indigo-600 text-white shadow-md shadow-indigo-600/25" : "bg-slate-100 dark:bg-white/5 text-slate-800 dark:text-white"}`}>
                  {amt}
                </button>
              ))}
            </div>
            <div className="relative">
              <span className="absolute left-4 top-1/2 -translate-y-1/2"><ZASymbol className="text-sm" /></span>
              <input value={customStake} onChange={(e) => setCustomStake(e.target.value)} type="number" inputMode="numeric" placeholder="Other amount"
                className="w-full h-12 rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-black/30 pl-12 pr-4 font-bold text-slate-900 dark:text-white outline-none focus:border-indigo-500" />
            </div>
            {stake > 0 && (
              <div className="flex items-center justify-between rounded-2xl bg-emerald-50 dark:bg-emerald-500/10 px-4 py-3">
                <span className="text-sm font-bold text-emerald-800 dark:text-emerald-300">You win</span>
                <span className="flex items-center gap-1 text-lg font-black text-emerald-700 dark:text-emerald-300"><ZASymbol className="text-sm" />{Math.round(stake * 1.8)}</span>
              </div>
            )}
            <button onClick={handleCreateChallenge} disabled={loading}
              className="w-full h-14 rounded-2xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white text-base font-black shadow-lg shadow-indigo-600/25 active:scale-[0.98]">
              {loading ? "Creating…" : "Create room"}
            </button>
          </div>
        ) : (
          <form onSubmit={handleJoinByCode} className="space-y-4">
            <p className="text-xs font-bold uppercase tracking-wider text-slate-500">Room code</p>
            <input value={joinCode} onChange={(e) => setJoinCode(e.target.value.toUpperCase())} maxLength={6} placeholder="ABC123" autoCapitalize="characters" autoComplete="off"
              className="w-full h-16 rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-black/30 text-center font-mono text-3xl font-black tracking-[0.4em] text-slate-900 dark:text-white outline-none focus:border-indigo-500 uppercase" />
            <button type="submit" disabled={joinCode.length < 6 || loading}
              className="w-full h-14 rounded-2xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-40 text-white text-base font-black shadow-lg shadow-indigo-600/25 active:scale-[0.98]">
              {loading ? "Joining…" : "Join room"}
            </button>
          </form>
        )}
      </div>
    </div>
  );
};

export default InviteFriendView;