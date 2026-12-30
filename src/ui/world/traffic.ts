import * as T from "three";
import { Workshop } from "./models";
import type { SceneSnapshot } from "./snapshot";

export function traffic(s: SceneSnapshot) {
  const group = new T.Group();
  const train = new Workshop(),
    ship = new Workshop(),
    truck = new Workshop();
  const paint = s.fastTrain ? 0xf3f5ed : s.electricTrain ? 0x286257 : 0x323b3e;
  for (let i = 0; i < 4 + s.rail; i++) {
    const x = -i * 1.47;
    train.box(x, 0.65, 4, 1.37, 0.52, 0.7, i === 0 || s.electricTrain ? paint : 0x924931);
    train.box(x, 0.86, 4, 1.34, 0.09, 0.72, s.fastTrain ? 0x235483 : 0x514b43);
    for (let j = 0; j < 3; j++) train.box(x - 0.45 + j * 0.45, 0.72, 4.36, 0.3, 0.17, 0.04, 0xb3d5d6);
  }
  if (!s.electricTrain) train.box(0.42, 1.11, 4, 0.21, 0.47, 0.21, 0x2d3437);
  ship.box(0, 0.1, 0, 1.06, 0.43, 2.92, 0x914431);
  ship.box(0, 0.35, 0, 1.13, 0.16, 2.89, 0x384853);
  ship.box(0, 0.72, -0.89, 0.84, 0.64, 0.72, 0xf9efdc);
  ship.box(0, 1.22, -0.88, 0.14, 0.41, 0.14, 0x333737);
  for (let i = 0; i < s.shipping; i++)
    ship.box(
      0,
      0.55 + Math.floor(i / 3) * 0.28,
      0.06 + (i % 3) * 0.48,
      0.9,
      0.26,
      0.44,
      i % 2 ? 0xbb6a42 : 0x407797,
    );
  for (let i = 0; i < 5; i++) {
    for (const side of [-1, 1])
      ship.box(side * (0.43 + i * 0.08), -0.052, -1.57 - i * 0.16, 0.15, 0.014, 0.11, 0xb9e4de);
  }
  truck.box(0, 0.41, 0.76, 0.93, 0.38, 0.4, 0x426051);
  truck.box(0.31, 0.63, 0.76, 0.32, 0.3, 0.4, 0xa13421);
  const rail = train.finish(),
    boat = ship.finish(),
    car = truck.finish();
  boat.name = "上游货船";
  group.add(rail, boat, car);
  const steam = new T.InstancedMesh(
    new T.DodecahedronGeometry(0.5),
    new T.MeshBasicMaterial({ color: 0xfaf3dd, transparent: true, opacity: 0.38, depthWrite: false }),
    12,
  );
  steam.frustumCulled = false;
  group.add(steam);
  const cloud = new T.Object3D();
  function move(t: number) {
    rail.position.x = ((t * (s.fastTrain ? 6 : s.electricTrain ? 4 : 2.9) + 24) % 62) - 27;
    // 沿河道往返，在铁路桥上游弯道调头，船艏始终与航向相切。
    const angle = t * (0.09 + s.shipping * 0.012) + 1;
    const z = -11 + 12 * Math.sin(angle);
    const dz = 12 * Math.cos(angle);
    const dx = 0.15 * Math.cos(z * 0.25) * dz - 0.65 * Math.sin(angle);
    boat.position.z = z;
    boat.position.x = 13.66 + Math.sin(z * 0.25) * 0.6 + 0.65 * Math.cos(angle);
    boat.rotation.y = Math.atan2(dx, dz);
    car.position.x = ((t * (2.3 + s.roads * 0.6) + 9) % 34) - 24;
    car.visible = car.position.x < 10;
    steam.count = s.power * 4;
    for (let i = 0; i < steam.count; i++) {
      const phase = (t * 0.42 + i / 12) % 1;
      cloud.position.set(5.36 + (i % 2) * 1.06 + phase * 1.9, 4.57 + phase * 2, -9 - phase * 0.54);
      cloud.scale.setScalar(0.23 + phase * 0.72);
      cloud.updateMatrix();
      steam.setMatrixAt(i, cloud.matrix);
    }
    steam.instanceMatrix.needsUpdate = true;
  }
  return { group, move };
}
