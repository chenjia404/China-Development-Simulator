import { expect, it } from "vitest";
import { createInitialGameState, getNationalPolicy, validatePolicySelection } from "../../simulation";
import { policySwap, sitePolicies, worldAlerts } from "./advice";

it("地标使用有效国策，满额替换一次提交且不修改原状态", () => {
  for (const id of Object.values(sitePolicies).flat()) expect(getNationalPolicy(id)).toBeDefined();
  const game = createInitialGameState(1949);
  const active = [
    "industry_priority",
    "investment_driven",
    "developmental_finance",
    "vocational_technical_education",
    "education_priority",
  ];
  game.nation.policies = active;
  const rail = getNationalPolicy("rail_priority")!,
    farm = getNationalPolicy("agriculture_priority")!;
  expect(policySwap(game, rail).ids).toBeNull();
  const next = policySwap(game, rail, active[1]);
  expect(next.ids).toHaveLength(5);
  expect(next.ids).not.toContain(active[1]);
  expect(() => validatePolicySelection(next.ids!, game.nation, active)).not.toThrow();
  expect(policySwap(game, farm).removed).toEqual(["industry_priority"]);
  expect(game.nation.policies).toEqual(active);
  expect(policySwap(game, getNationalPolicy("port_hub_development")!, active[0]).ids).toBeNull();
});

it("供应恢复时清除预警", () => {
  const game = createInitialGameState(1949);
  game.nation.resources.foodSupplyRatio = 0.7;
  expect(worldAlerts(game)[0].site).toBe("farm");
  game.nation.resources.foodSupplyRatio = 1;
  expect(worldAlerts(game).some((a) => a.site === "farm")).toBe(false);
});
