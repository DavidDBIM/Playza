import React, { useState } from "react";
import { MdReceiptLong, MdSearch, MdContentCopy, MdCheckCircle, MdCancel } from "react-icons/md";
import { ZASymbol } from "../components/currency/ZASymbol";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "../components/ui/table";
import {
  useAdminWithdrawals,
  useMarkWithdrawalPaid,
  useRejectWithdrawal,
} from "../hooks/use-withdrawals";
import type { WithdrawalRecord } from "../types/withdrawal";

const FILTERS = [
  { id: "pending", label: "To pay" },
  { id: "successful", label: "Paid" },
  { id: "failed", label: "Rejected" },
  { id: "all", label: "All" },
];

const STATUS_STYLE: Record<WithdrawalRecord["status"], string> = {
  pending: "bg-amber-500/10 text-amber-500 border-amber-500/20",
  successful: "bg-emerald-500/10 text-emerald-500 border-emerald-500/20",
  failed: "bg-rose-500/10 text-rose-500 border-rose-500/20",
};
const STATUS_LABEL: Record<WithdrawalRecord["status"], string> = {
  pending: "Waiting to be paid",
  successful: "Paid",
  failed: "Rejected",
};

const fmtDate = (d: string | null) =>
  d ? new Date(d).toLocaleString("en-NG", { dateStyle: "medium", timeStyle: "short" }) : "";

const Withdrawals: React.FC = () => {
  const [status, setStatus] = useState("pending");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [paying, setPaying] = useState<WithdrawalRecord | null>(null);
  const [rejecting, setRejecting] = useState<WithdrawalRecord | null>(null);
  const [reason, setReason] = useState("");
  const [notice, setNotice] = useState<{ ok: boolean; text: string } | null>(null);

  const { data, isLoading, isError } = useAdminWithdrawals({ status, page, limit: 20, search });
  const markPaid = useMarkWithdrawalPaid();
  const reject = useRejectWithdrawal();

  const stats = data?.stats;
  const withdrawals = data?.withdrawals ?? [];
  const totalPages = Math.max(1, Math.ceil((data?.total ?? 0) / 20));

  const errText = (e: unknown) =>
    (e as { response?: { data?: { message?: string } } })?.response?.data?.message || "Something went wrong";

  const confirmPaid = async () => {
    if (!paying) return;
    try {
      const res = await markPaid.mutateAsync(paying.id);
      setNotice({ ok: true, text: res.message });
    } catch (e) {
      setNotice({ ok: false, text: errText(e) });
    }
    setPaying(null);
  };

  const confirmReject = async () => {
    if (!rejecting || !reason.trim()) return;
    try {
      const res = await reject.mutateAsync({ id: rejecting.id, reason: reason.trim() });
      setNotice({ ok: true, text: res.message });
    } catch (e) {
      setNotice({ ok: false, text: errText(e) });
    }
    setRejecting(null);
    setReason("");
  };

  const copy = (text: string) => navigator.clipboard?.writeText(text);

  const cards = [
    { label: "To pay", value: String(stats?.pendingCount ?? 0), money: false },
    { label: "Amount to pay", value: (stats?.pendingTotal ?? 0).toLocaleString(), money: true },
    { label: "Paid today", value: (stats?.paidToday ?? 0).toLocaleString(), money: true },
    { label: "Total paid out", value: (stats?.totalPaid ?? 0).toLocaleString(), money: true },
  ];

  return (
    <main className="p-4 space-y-4">
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-2xl bg-linear-to-br from-primary to-blue-600 flex items-center justify-center shadow-md shadow-primary/30">
          <MdReceiptLong className="w-5 h-5 text-white" />
        </div>
        <div>
          <h1 className="text-2xl font-black text-foreground tracking-tight uppercase">Withdrawals</h1>
          <p className="text-xs text-muted-foreground font-medium">
            Send the money to the account shown, then click “Mark as paid”. The player is emailed automatically.
          </p>
        </div>
      </div>

      {notice && (
        <div
          className={`rounded-xl px-4 py-3 text-sm font-bold border flex items-center justify-between ${
            notice.ok
              ? "bg-emerald-500/10 text-emerald-600 border-emerald-500/20"
              : "bg-rose-500/10 text-rose-600 border-rose-500/20"
          }`}
        >
          <span>{notice.text}</span>
          <button onClick={() => setNotice(null)} className="text-xs underline">
            dismiss
          </button>
        </div>
      )}

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {cards.map((c) => (
          <div key={c.label} className="bg-card border border-border rounded-2xl px-4 py-3 shadow-sm">
            <p className="text-xs text-muted-foreground font-black uppercase tracking-wider mb-1">{c.label}</p>
            <h3 className="text-2xl font-black text-foreground flex items-center gap-1">
              {c.money && <ZASymbol className="scale-75" />}
              {c.value}
            </h3>
          </div>
        ))}
      </div>

      <div className="bg-card border border-border rounded-2xl shadow-sm overflow-hidden">
        <div className="p-4 border-b border-border flex flex-wrap items-center justify-between gap-3 bg-muted/30">
          <div className="flex gap-2 flex-wrap">
            {FILTERS.map((f) => (
              <button
                key={f.id}
                onClick={() => {
                  setStatus(f.id);
                  setPage(1);
                }}
                className={`px-4 py-2 rounded-xl text-[11px] font-black uppercase tracking-wider border transition-colors ${
                  status === f.id
                    ? "bg-primary text-white border-primary"
                    : "bg-muted text-muted-foreground border-border hover:text-foreground"
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
          <div className="relative min-w-60 flex-1 max-w-sm">
            <MdSearch className="-translate-y-1/2 absolute left-3 top-1/2 text-muted-foreground text-lg" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search name, email, account, reference..."
              className="w-full pl-9 pr-4 py-2.5 rounded-xl bg-muted border border-border text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary font-medium"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/30 border-border">
                {["Player", "Amount", "Pay to (bank details)", "Status", "Requested", "Action"].map((h) => (
                  <TableHead
                    key={h}
                    className="px-4 py-4 text-[10px] uppercase tracking-wider h-auto font-black text-muted-foreground whitespace-nowrap"
                  >
                    {h}
                  </TableHead>
                ))}
              </TableRow>
            </TableHeader>
            <TableBody className="divide-y divide-border">
              {isLoading && (
                <TableRow>
                  <TableCell colSpan={6} className="text-center py-10 text-muted-foreground text-sm">
                    Loading withdrawals...
                  </TableCell>
                </TableRow>
              )}
              {isError && (
                <TableRow>
                  <TableCell colSpan={6} className="text-center py-10 text-rose-500 text-sm font-bold">
                    Could not load withdrawals. Make sure the backend is deployed and migration 003 has been run.
                  </TableCell>
                </TableRow>
              )}
              {!isLoading && !isError && withdrawals.length === 0 && (
                <TableRow>
                  <TableCell colSpan={6} className="text-center py-10 text-muted-foreground text-sm">
                    Nothing here.
                  </TableCell>
                </TableRow>
              )}
              {withdrawals.map((w) => (
                <TableRow key={w.id} className="hover:bg-muted/30 border-border align-top">
                  <TableCell className="px-4 py-3.5">
                    <div className="flex flex-col">
                      <span className="text-sm font-bold text-foreground">@{w.username}</span>
                      <span className="text-[11px] text-muted-foreground">{w.email}</span>
                    </div>
                  </TableCell>
                  <TableCell className="px-4 py-3.5">
                    <span className="text-base font-black text-foreground flex items-center gap-1 whitespace-nowrap">
                      <ZASymbol className="scale-75" />
                      {w.amount.toLocaleString()}
                    </span>
                  </TableCell>
                  <TableCell className="px-4 py-3.5">
                    <div className="flex flex-col gap-0.5 text-sm">
                      <span className="font-bold text-foreground">{w.bankName}</span>
                      <button
                        onClick={() => copy(w.accountNumber)}
                        title="Copy account number"
                        className="font-mono font-bold text-primary flex items-center gap-1 w-fit"
                      >
                        {w.accountNumber}
                        <MdContentCopy className="text-xs" />
                      </button>
                      <span className="text-[11px] uppercase text-muted-foreground">{w.accountName}</span>
                    </div>
                  </TableCell>
                  <TableCell className="px-4 py-3.5">
                    <span
                      className={`inline-block text-[10px] font-black uppercase tracking-wide px-2 py-1 rounded-lg border ${STATUS_STYLE[w.status]}`}
                    >
                      {STATUS_LABEL[w.status]}
                    </span>
                    {w.status === "failed" && w.reason && (
                      <p className="text-[10px] text-muted-foreground mt-1 max-w-40">{w.reason}</p>
                    )}
                    {w.processedAt && (
                      <p className="text-[10px] text-muted-foreground mt-1">{fmtDate(w.processedAt)}</p>
                    )}
                  </TableCell>
                  <TableCell className="px-4 py-3.5 text-xs text-muted-foreground whitespace-nowrap">
                    {fmtDate(w.requestedAt)}
                  </TableCell>
                  <TableCell className="px-4 py-3.5">
                    {w.status === "pending" ? (
                      <div className="flex gap-2">
                        <button
                          onClick={() => setPaying(w)}
                          className="flex items-center gap-1 px-3 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white text-[11px] font-black uppercase tracking-wide"
                        >
                          <MdCheckCircle /> Mark as paid
                        </button>
                        <button
                          onClick={() => setRejecting(w)}
                          className="flex items-center gap-1 px-3 py-2 rounded-xl bg-muted hover:bg-rose-500/10 text-rose-500 border border-border text-[11px] font-black uppercase tracking-wide"
                        >
                          <MdCancel /> Reject
                        </button>
                      </div>
                    ) : (
                      <span className="text-[10px] font-mono text-muted-foreground">{w.reference}</span>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>

        {totalPages > 1 && (
          <div className="p-4 border-t border-border flex items-center justify-between text-xs font-bold text-muted-foreground">
            <button disabled={page <= 1} onClick={() => setPage((p) => p - 1)} className="px-3 py-2 rounded-lg bg-muted disabled:opacity-40">
              Previous
            </button>
            <span>
              Page {page} of {totalPages}
            </span>
            <button disabled={page >= totalPages} onClick={() => setPage((p) => p + 1)} className="px-3 py-2 rounded-lg bg-muted disabled:opacity-40">
              Next
            </button>
          </div>
        )}
      </div>

      {paying && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4" onClick={() => setPaying(null)}>
          <div className="bg-card border border-border rounded-2xl p-6 max-w-sm w-full space-y-4" onClick={(e) => e.stopPropagation()}>
            <h3 className="text-lg font-black text-foreground">Confirm you have paid</h3>
            <p className="text-sm text-muted-foreground">
              Only continue after the transfer has left your account. This emails <b>{paying.email}</b> that they have been paid.
            </p>
            <div className="rounded-xl bg-muted p-3 text-sm space-y-1">
              <p className="font-black text-foreground">₦{paying.amount.toLocaleString()}</p>
              <p>{paying.bankName} · {paying.accountNumber}</p>
              <p className="uppercase text-xs text-muted-foreground">{paying.accountName}</p>
            </div>
            <div className="flex gap-2 justify-end">
              <button onClick={() => setPaying(null)} className="px-4 py-2 rounded-xl bg-muted text-sm font-bold">
                Cancel
              </button>
              <button
                onClick={confirmPaid}
                disabled={markPaid.isPending}
                className="px-4 py-2 rounded-xl bg-emerald-500 text-white text-sm font-black disabled:opacity-60"
              >
                {markPaid.isPending ? "Saving..." : "Yes, mark as paid"}
              </button>
            </div>
          </div>
        </div>
      )}

      {rejecting && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4" onClick={() => setRejecting(null)}>
          <div className="bg-card border border-border rounded-2xl p-6 max-w-sm w-full space-y-4" onClick={(e) => e.stopPropagation()}>
            <h3 className="text-lg font-black text-foreground">Reject and refund</h3>
            <p className="text-sm text-muted-foreground">
              ₦{rejecting.amount.toLocaleString()} goes back to @{rejecting.username}'s wallet and they are emailed your reason.
            </p>
            <textarea
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              rows={3}
              placeholder="Reason (e.g. bank account name does not match)"
              className="w-full rounded-xl bg-muted border border-border p-3 text-sm focus:outline-none focus:ring-2 focus:ring-primary"
            />
            <div className="flex gap-2 justify-end">
              <button onClick={() => { setRejecting(null); setReason(""); }} className="px-4 py-2 rounded-xl bg-muted text-sm font-bold">
                Cancel
              </button>
              <button
                onClick={confirmReject}
                disabled={!reason.trim() || reject.isPending}
                className="px-4 py-2 rounded-xl bg-rose-500 text-white text-sm font-black disabled:opacity-50"
              >
                {reject.isPending ? "Saving..." : "Reject & refund"}
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
};

export default Withdrawals;