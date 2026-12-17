// One description of a finished game, used by the on-screen result card AND the shareable image.
export type ResultOutcome = "win" | "loss" | "draw" | "score";
export type ResultMode = "h2h" | "solo" | "tournament";

export interface ResultStat { label: string; value: string }

export interface ResultData {
  outcome: ResultOutcome;
  mode: ResultMode;
  gameName: string;
  playerName?: string;
  /** ZA: the payout (win), the refund (draw) or the stake lost (loss). Always a positive number. */
  amount?: number;
  /** For tournament games: the score and leaderboard rank. */
  score?: number;
  rank?: number;
  /** One short line under the main figure, e.g. "vs Nova_X". */
  detail?: string;
  stats: ResultStat[];
  /** Replaces the default heading (Victory / Defeat / Draw / Game over). */
  headline?: string;
}

const LABEL: Record<ResultOutcome, string> = { win: "Victory", loss: "Defeat", draw: "Draw", score: "Game over" };
export const headlineOf = (d: ResultData) => d.headline ?? LABEL[d.outcome];

export const fmtNum = (n: number) => n.toLocaleString(undefined, { maximumFractionDigits: 2 });

/** The big number: +ZA 180, -ZA 100, or 4,200 pts. */
export function bigFigure(d: ResultData): { prefix: string; value: string; unit: "ZA" | "pts" } {
  if (d.outcome === "score") return { prefix: "", value: fmtNum(d.score ?? 0), unit: "pts" };
  return { prefix: d.outcome === "loss" ? "-" : "+", value: fmtNum(d.amount ?? 0), unit: "ZA" };
}

/** The short write-up printed on the shared image. */
export function blurbOf(d: ResultData): string {
  switch (d.outcome) {
    case "win": return "Play skill games and win real money on Playza.";
    case "loss": return "Not my day, but I'm coming back for a rematch.";
    case "draw": return "Dead level. Think you can break the tie?";
    default: return "Think you can beat my score? Come and play.";
  }
}

/** The message that goes with the image (and the link, when there is one). */
export function buildShareText(d: ResultData, link: string): string {
  let text: string;
  switch (d.outcome) {
    case "win": text = `I just won ZA ${fmtNum(d.amount ?? 0)} playing ${d.gameName} on Playza! Think you can beat me?`; break;
    case "loss": text = `Tough match of ${d.gameName} on Playza. I'm coming back for a rematch!`; break;
    case "draw": text = `A draw in ${d.gameName} on Playza. Think you can break the tie?`; break;
    default: text = `I scored ${fmtNum(d.score ?? 0)} points in ${d.gameName} on Playza${d.rank ? ` and I'm ranked #${d.rank}` : ""}. Can you beat that?`;
  }
  return link ? `${text} ${link}` : text;
}