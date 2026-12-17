import { blurbOf, bigFigure, headlineOf, type ResultData, type ResultOutcome } from "./resultTypes";

// Draws the shareable result image (1080 × 1350, the 4:5 portrait most social apps show in full).
const W = 1080;
const H = 1350;
const FONT = 'Inter, system-ui, -apple-system, "Segoe UI", Roboto, Arial, sans-serif';

const THEME: Record<ResultOutcome, { from: string; to: string; accent: string; onAccent: string; value: string }> = {
  win: { from: "#071a3d", to: "#0b6b4a", accent: "#34d399", onAccent: "#052e22", value: "#ffffff" },
  loss: { from: "#12141c", to: "#2b3050", accent: "#fb7185", onAccent: "#3b0a14", value: "#fda4af" },
  draw: { from: "#0b1230", to: "#6b4a12", accent: "#fbbf24", onAccent: "#3a2a05", value: "#ffffff" },
  score: { from: "#0b1230", to: "#4338ca", accent: "#a78bfa", onAccent: "#1e1b4b", value: "#ffffff" },
};

function loadImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function spacing(ctx: CanvasRenderingContext2D, px: number) {
  if ("letterSpacing" in ctx) (ctx as unknown as { letterSpacing: string }).letterSpacing = `${px}px`;
}

function wrap(ctx: CanvasRenderingContext2D, text: string, maxW: number): string[] {
  const words = text.split(/\s+/);
  const lines: string[] = [];
  let line = "";
  for (const w of words) {
    const test = line ? `${line} ${w}` : w;
    if (ctx.measureText(test).width > maxW && line) { lines.push(line); line = w; } else line = test;
  }
  if (line) lines.push(line);
  return lines;
}

/** Shrinks the font until `text` fits `maxW`. */
function fit(ctx: CanvasRenderingContext2D, text: string, weight: number, size: number, maxW: number, min = 28) {
  let s = size;
  ctx.font = `${weight} ${s}px ${FONT}`;
  while (ctx.measureText(text).width > maxW && s > min) { s -= 2; ctx.font = `${weight} ${s}px ${FONT}`; }
  return s;
}

export async function renderResultPoster(d: ResultData): Promise<Blob> {
  try { await document.fonts?.load(`800 48px ${FONT}`); await document.fonts?.ready; } catch { /* fall back to system font */ }
  const logo = await loadImage("/logo.webp");

  const canvas = document.createElement("canvas");
  canvas.width = W; canvas.height = H;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas not supported");
  const t = THEME[d.outcome];
  ctx.textAlign = "center";
  ctx.textBaseline = "alphabetic";

  // Background
  const bg = ctx.createLinearGradient(0, 0, W * 0.5, H);
  bg.addColorStop(0, t.from); bg.addColorStop(1, t.to);
  ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
  const glow = (x: number, y: number, r: number, a: string) => {
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, `${t.accent}${a}`); g.addColorStop(1, `${t.accent}00`);
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  };
  glow(W / 2, 560, 640, "38"); glow(W - 40, 80, 420, "22");
  ctx.fillStyle = "rgba(255,255,255,0.05)";
  for (let y = 40; y < H; y += 60) for (let x = 40; x < W; x += 60) { ctx.beginPath(); ctx.arc(x, y, 2.2, 0, Math.PI * 2); ctx.fill(); }

  // Logo
  if (logo) {
    const lw = 430; const lh = (lw * logo.height) / logo.width;
    ctx.drawImage(logo, (W - lw) / 2, 78, lw, lh);
  } else {
    ctx.fillStyle = "#fff"; ctx.font = `900 96px ${FONT}`; spacing(ctx, 10); ctx.fillText("PLAYZA", W / 2, 170); spacing(ctx, 0);
  }

  // Outcome pill
  const label = headlineOf(d).toUpperCase();
  ctx.font = `800 44px ${FONT}`; spacing(ctx, 8);
  const pw = ctx.measureText(label).width + 110;
  ctx.fillStyle = t.accent; roundRect(ctx, (W - pw) / 2, 290, pw, 92, 46); ctx.fill();
  ctx.fillStyle = t.onAccent; ctx.fillText(label, W / 2 + 4, 352); spacing(ctx, 0);

  // Game
  ctx.fillStyle = "#ffffff";
  fit(ctx, d.gameName, 800, 76, 900);
  ctx.fillText(d.gameName, W / 2, 478);

  // Big figure
  const fig = bigFigure(d);
  const value = `${fig.prefix}${fig.value}`;
  let size = 200;
  const unitSize = () => Math.round(size * 0.46);
  const measure = () => {
    ctx.font = `900 ${size}px ${FONT}`; const a = ctx.measureText(value).width;
    ctx.font = `italic 900 ${unitSize()}px ${FONT}`; const b = ctx.measureText(fig.unit).width;
    return a + 26 + b;
  };
  while (measure() > 940 && size > 80) size -= 6;
  const total = measure();
  let x = (W - total) / 2;
  ctx.textAlign = "left";
  ctx.font = `900 ${size}px ${FONT}`; ctx.fillStyle = t.value; ctx.fillText(value, x, 690);
  x += ctx.measureText(value).width + 26;
  ctx.font = `italic 900 ${unitSize()}px ${FONT}`;
  const gold = ctx.createLinearGradient(x, 560, x + 200, 700); gold.addColorStop(0, "#fde047"); gold.addColorStop(1, "#f59e0b");
  ctx.fillStyle = gold; ctx.fillText(fig.unit, x, 690);
  ctx.textAlign = "center";

  // Detail line
  if (d.detail) {
    ctx.fillStyle = "rgba(255,255,255,0.78)";
    fit(ctx, d.detail, 600, 46, 900);
    ctx.fillText(d.detail, W / 2, 770);
  }

  // Stat cards
  const stats = d.stats.slice(0, 3);
  if (stats.length) {
    const gap = 24, left = 90, cw = (W - left * 2 - gap * (stats.length - 1)) / stats.length, top = 830, ch = 160;
    stats.forEach((s, i) => {
      const cx = left + i * (cw + gap);
      ctx.fillStyle = "rgba(255,255,255,0.09)"; roundRect(ctx, cx, top, cw, ch, 30); ctx.fill();
      ctx.strokeStyle = "rgba(255,255,255,0.16)"; ctx.lineWidth = 2; roundRect(ctx, cx, top, cw, ch, 30); ctx.stroke();
      ctx.fillStyle = "rgba(255,255,255,0.62)"; ctx.font = `700 26px ${FONT}`; spacing(ctx, 3);
      ctx.fillText(s.label.toUpperCase(), cx + cw / 2, top + 54); spacing(ctx, 0);
      ctx.fillStyle = "#ffffff"; fit(ctx, s.value, 800, 54, cw - 40, 26);
      ctx.fillText(s.value, cx + cw / 2, top + 122);
    });
  }

  // Short write-up
  ctx.fillStyle = "#e2e8f0"; ctx.font = `600 44px ${FONT}`;
  wrap(ctx, blurbOf(d), 860).slice(0, 2).forEach((line, i) => ctx.fillText(line, W / 2, 1072 + i * 58));

  if (d.playerName) {
    ctx.fillStyle = t.accent; ctx.font = `700 34px ${FONT}`;
    ctx.fillText(`Played by ${d.playerName}`, W / 2, 1198);
  }

  // Footer
  ctx.fillStyle = "rgba(0,0,0,0.28)"; ctx.fillRect(0, 1236, W, H - 1236);
  ctx.fillStyle = "#ffffff"; ctx.font = `800 50px ${FONT}`;
  ctx.fillText("playza.games", W / 2, 1296);
  ctx.fillStyle = "rgba(255,255,255,0.7)"; ctx.font = `600 30px ${FONT}`; spacing(ctx, 4);
  ctx.fillText("PLAY  ·  COMPETE  ·  WIN", W / 2, 1334); spacing(ctx, 0);

  return new Promise<Blob>((resolve, reject) => canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("Could not create the image"))), "image/jpeg", 0.92));
}