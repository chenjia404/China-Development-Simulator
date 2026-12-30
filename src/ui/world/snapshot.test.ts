import { it, expect } from "vitest";
import { createInitialGameState } from "../../simulation/state/initial-state";
import { sceneSnapshot } from "./snapshot";
import { Workshop, release } from "./models";
import { traffic } from "./traffic";

it("相同年份按实际建设水平显示发展差异，缺电时减弱生产活动", () => {
  const game = createInitialGameState(1949);
  const before = sceneSnapshot(game);
  const n = game.nation;
  n.society.urbanizationRate = 0.74;
  n.sectors.secondary.valueAdded = n.economy.realGDP * 0.45;
  n.resources.energySupplyRatio = 0;
  n.transport.railNetworkKm = 150000;
  const after = sceneSnapshot(game);
  expect(after.urban).toBeGreaterThan(before.urban);
  expect(after.industry).toBeGreaterThan(before.industry);
  expect(after.power).toBe(0);
  expect(after.fastTrain).toBe(false);
  const model = new Workshop();
  model.development(after, false);
  model.settlement(after);
  release(model.finish());
  const vehicles = traffic(after);
  // 检查一段完整往返轨迹，货船任意朝向都应留出桥体净空。
  const boat = vehicles.group.getObjectByName("上游货船");
  if (!boat) throw new Error("缺少货船模型");
  for (let i = 0; i < 800; i++) {
    vehicles.move(i / 10);
    expect(boat.position.z + 1.6).toBeLessThan(3.43);
  }
  release(vehicles.group);
});
it("场景读取不改变存档，季节切换不会解锁技术", () => {
  const game = createInitialGameState(1949);
  const original = structuredClone(game);
  const winter = sceneSnapshot(game);
  expect(game).toEqual(original);
  game.nation.date.month = 7;
  expect(sceneSnapshot(game)).toEqual({ ...winter, season: 2 });
});
