import type { GameState } from "../simulation";
import { getGamePlayableEndYear, isPastPlayableHorizon } from "./playable-horizon";

export function pendingDecision({ nation }: GameState) {
  if (nation.strategicPlanning.pendingReviewYear !== null) return "年度复盘";
  if (nation.pendingHistoricalEventId) return "重大决策";
  if (nation.famineMortality?.pendingReport) return "死亡报告确认";
  if (nation.futureEra.pendingDecisionId) return "未来路线决策";
  return null;
}

export function clockDelay(game: GameState | null, speed: 1 | 5 | 10) {
  if (
    !game ||
    pendingDecision(game) ||
    isPastPlayableHorizon(game.nation.date, getGamePlayableEndYear(game))
  )
    return null;
  return 3000 / speed;
}
