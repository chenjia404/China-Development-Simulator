import { expect, it } from "vitest";
import { sites, nearestSite } from "./sites";
import { Workshop, release } from "./models";

it("各地标均可命中，远山不会误触", () => {
  for (const site of sites) expect(nearestSite(site.x, site.z)).toBe(site);
  expect(nearestSite(-25, 20)).toBeUndefined();
});

it("微缩世界静态模型按几何体批量绘制", () => {
  const world = new Workshop();
  world.landscape();
  world.settlement();
  const group = world.finish();
  expect(group.children.length).toBeGreaterThan(1);
  expect(group.children.length).toBeLessThanOrEqual(4);
  release(group);
});
