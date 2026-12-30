import { describe, expect, it } from "vitest";
import { createSimulationEngine } from "../simulation/core/engine";
import { createInitialGameState } from "../simulation/state/initial-state";
import { clockDelay } from "./world-clock";

describe("沙盘时钟", () => {
  it("倍速按月计算，等待决定或跨越终局时不再派发", () => {
    const game = createInitialGameState(1949);
    expect(([1, 5, 10] as const).map((speed) => clockDelay(game, speed))).toEqual([3000, 600, 300]);
    game.nation.futureEra.pendingDecisionId = "待决";
    expect(clockDelay(game, 1)).toBeNull();
    game.nation.futureEra.pendingDecisionId = null;
    game.nation.date.year = 2051;
    expect(clockDelay(game, 1)).toBeNull();
  });

  it("交互模式逐月与批量推进结果一致，同月的两项决策都须处理", () => {
    function run(months: number) {
      const engine = createSimulationEngine();
      engine.dispatch({
        type: "CREATE_GAME",
        seed: 1949,
        startYear: 1949,
        historicalEventDecisionMode: "interactive",
      });
      const stops: string[] = [];
      for (let i = 0; i < 48; i++) {
        const game = engine.getState();
        const n = game.nation;
        if (n.date.year === 1951) break;
        if (n.pendingHistoricalEventId) {
          expect(clockDelay(game, 1)).toBeNull();
          stops.push(n.pendingHistoricalEventId);
          engine.dispatch({
            type: "RESOLVE_HISTORICAL_EVENT",
            eventId: n.pendingHistoricalEventId,
            choiceId: "historical_path",
          });
        } else if (n.strategicPlanning.pendingReviewYear !== null) {
          expect(clockDelay(game, 1)).toBeNull();
          engine.dispatch({
            type: "RESOLVE_ANNUAL_REVIEW",
            annualFocusId: "education",
            nextPlanPriorityIds: ["education"],
          });
        } else engine.dispatch({ type: "ADVANCE_MONTHS", months });
      }
      expect(stops).toContain("land_reform_1950");
      expect(stops).toContain("korean_war_1950");
      return engine.exportState();
    }
    expect(run(1)).toEqual(run(12));
  });
});
