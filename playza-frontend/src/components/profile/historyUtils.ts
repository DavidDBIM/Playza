import type { GameHistoryItem } from "@/api/profile.api";

export const resultOf = (m: GameHistoryItem) => {
  const draw = m.status === "draw";
  const win = !draw && (m.status === "win" || m.winnings > 0);
  return { draw, win, loss: !draw && !win };
};

export const cleanName = (name?: string) => (name || "Tournament").replace(/^solo:\s*/i, "");

export const dayLabel = (iso: string) => {
  const d = new Date(iso);
  const start = (x: Date) => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime();
  const diff = Math.round((start(new Date()) - start(d)) / 86400000);
  if (diff === 0) return "Today";
  if (diff === 1) return "Yesterday";
  return d.toLocaleDateString("en-NG", { day: "numeric", month: "short", year: "numeric" });
};

export const groupByDay = (items: GameHistoryItem[]) => {
  const groups: { label: string; items: GameHistoryItem[] }[] = [];
  items.forEach((m) => {
    const label = dayLabel(m.played_at);
    const last = groups[groups.length - 1];
    if (last && last.label === label) last.items.push(m);
    else groups.push({ label, items: [m] });
  });
  return groups;
};