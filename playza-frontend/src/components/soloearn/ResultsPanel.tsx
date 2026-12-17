import { ZASymbol } from "@/components/currency/ZASymbol";
import { useAuth } from "@/context/auth";
import MatchResultView from "@/components/result/MatchResultView";
import { resultPrimary, resultGhost } from "@/components/result/resultStyles";
import { fmtNum, type ResultData } from "@/components/result/resultTypes";
import type { GameProps } from "./types";

export const ResultsPanel = ({ game, stake, multiplier = 0, onBack, onPlayAgain }: GameProps) => {
  const { user } = useAuth();
  const stakeNum = parseFloat(stake || "0") || 0;
  const isWin = multiplier > 1.0;

  const data: ResultData = {
    outcome: isWin ? "win" : "loss",
    mode: "solo",
    gameName: game?.title ?? "Solo Earn",
    playerName: user?.username,
    // A win pays stake × multiplier. A run at 1.0× or below pays nothing, so the stake is what was lost
    // (this screen used to show stake × multiplier even after a loss).
    amount: isWin ? stakeNum * multiplier : stakeNum,
    detail: isWin ? `${multiplier.toFixed(2)}× payout` : "No payout this run",
    stats: [
      { label: "Stake", value: `ZA ${fmtNum(stakeNum)}` },
      { label: "Multiplier", value: `${multiplier.toFixed(2)}×` },
    ],
  };

  return (
    <MatchResultView data={data}>
      <button onClick={() => onPlayAgain?.()} className={resultPrimary}>
        Play again <span className="inline-flex items-center gap-1 opacity-90">· <ZASymbol className="text-sm" />{stake}</span>
      </button>
      <button onClick={onBack} className={resultGhost}>Back to Solo Earn</button>
    </MatchResultView>
  );
};