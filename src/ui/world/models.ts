import type { SceneSnapshot } from "./snapshot";
import * as T from "three";

// 固定种植位置与地貌，不消耗模拟随机流。相同几何体合并为一次实例绘制。
const noise = (i: number) => (((Math.sin(i * 78.233 + 17) * 4298.11) % 1) + 1) % 1;
export class Workshop {
  private parts = new Map<T.BufferGeometry, { matrix: T.Matrix4; color: number }[]>();
  private cube = new T.BoxGeometry();
  private ball = new T.DodecahedronGeometry(0.5);
  private pole = new T.CylinderGeometry(0.42, 0.5, 1, 8);
  private pine = new T.ConeGeometry(0.5, 1, 7);
  private part = new T.Object3D();

  box(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    color: number,
    tilt = 0,
    shape: T.BufferGeometry = this.cube,
    roll = 0,
  ) {
    const p = this.part;
    p.position.set(x, y, z);
    p.scale.set(w, h, d);
    p.rotation.set(tilt, 0, roll);
    p.updateMatrix();
    const batch = this.parts.get(shape) ?? [];
    batch.push({ matrix: p.matrix.clone(), color });
    this.parts.set(shape, batch);
  }

  finish() {
    const group = new T.Group();
    const paint = new T.MeshLambertMaterial({ flatShading: true });
    for (const [shape, parts] of this.parts) {
      const batch = new T.InstancedMesh(shape, paint, parts.length);
      parts.forEach(({ matrix, color }, i) => {
        batch.setMatrixAt(i, matrix);
        batch.setColorAt(i, new T.Color(color));
      });
      batch.castShadow = batch.receiveShadow = true;
      group.add(batch);
    }
    return group;
  }

  tree(x: number, z: number, h: number, i: number, leaf: number) {
    this.box(x, h * 0.28, z, 0.115, h * 0.57, 0.115, 0x77573a);
    if (i % 3) {
      this.box(x, h * 0.72, z, h * 0.61, h * 0.78, h * 0.61, leaf, 0, this.ball);
    } else {
      this.box(x, h * 0.67, z, h * 0.68, h, h * 0.68, 0x386550, 0, this.pine);
      this.box(x, h * 0.93, z, h * 0.48, h * 0.68, h * 0.48, 0x528060, 0, this.pine);
    }
  }

  home(x: number, z: number, w: number, d: number, h: number, roof: number, wall = 0xffe7b6, lit = false) {
    const b = this.box.bind(this);
    b(x, h / 2, z, w, h, d, wall);
    b(x, 0.11, z, w + 0.1, 0.19, d + 0.1, 0x977a61);
    b(x, h * 0.32, z + d / 2, 0.25, h * 0.64, 0.05, 0x714b3c);
    const glass = lit ? 0xffdf78 : 0x355462;
    for (const s of [-1, 1]) {
      b(x + s * w * 0.31, h * 0.59, z + d / 2, 0.27, h * 0.34, 0.06, glass);
      b(x + w / 2, h * 0.56, z + s * d * 0.25, 0.04, h * 0.34, 0.24, glass);
      b(x, h + 0.135, z + s * d * 0.255, w + 0.24, 0.11, d * 0.64, roof, s * 0.45);
    }
    b(x, h + 0.29, z, w + 0.27, 0.08, 0.1, roof);
    b(x, h + 0.085, z, w, 0.18, d * 0.6, wall);
  }

  development(s: SceneSnapshot, night: boolean) {
    const b = this.box.bind(this);
    const tower = (x: number, z: number, w: number, floors: number) => {
      const h = 0.5 * floors;
      b(x, h / 2, z, w, h, 1.36, s.modern ? 0xe0e3dd : 0xd6b085);
      b(x, h, z, w + 0.13, 0.15, 1.49, 0x677783);
      for (let k = 0; k < floors; k++) {
        const glass = night && k % 6 < s.lights ? 0xffcd69 : s.modern ? 0x497384 : 0x645044;
        b(x, 0.25 + k * 0.5, z + 0.69, w * 0.78, 0.24, 0.03, glass);
        b(x + w / 2, 0.25 + k * 0.5, z, 0.035, 0.27, 1, glass);
      }
    };
    for (let i = 0; i < s.urban; i++)
      tower(
        -5 + (i % 3) * 2,
        -5.6 + Math.floor(i / 3) * 1.98,
        1.66,
        3 + Math.min(s.modern ? 9 : 3, s.towers + (i % 3)),
      );
    for (let i = 0; i < s.towers; i++) tower(-12 + (i % 3) * 2, -10 + Math.floor(i / 3) * 2.2, 1.58, 3 + i);
    for (let i = 0; i < s.canals; i++) b(-11, 0.15, -8.22 + i * 3.17, 7.5, 0.08, 0.24, 0x4a939d);
    for (let i = 0; i < s.machines; i++) {
      const x = -14 + i * 1.38,
        z = -4.7 + (i % 2) * 2;
      b(x, 0.42, z, 0.48, 0.38, 0.9, 0xb74427);
      b(x, 0.73, z - 0.2, 0.41, 0.34, 0.42, 0x536466);
      for (const off of [-0.31, 0.31]) {
        b(x + off, 0.32, z - 0.23, 0.23, 0.55, 0.55, 0x403c38, 0, this.ball);
        b(x + off, 0.28, z + 0.27, 0.17, 0.34, 0.34, 0x403c38, 0, this.ball);
      }
    }
    for (let i = 0; i < s.harvest; i++) b(-13 + i * 1.16, 0.65, 10.4, 1, 1.35, 1, 0xd2a965, 0, this.pole);
    if (s.education) tower(2.55, 10.26, 1.86, s.education + 2);
    if (s.science) tower(5.35, -0.46, 2.28, 2 + s.science);
    if (s.modern)
      for (let i = 0; i < s.industry; i++) b(3.1, 2.1, -10 + i * 0.97, 2.5, 0.15, 0.67, 0x44647f);
    for (let i = 0; i < s.lights; i++) {
      const x = -10 + i * 3.29;
      b(x, 1, 0.39, 0.07, 2, 0.07, 0x595854);
      b(x, 2, 0.39, 0.32, 0.43, 0.32, night ? 0xffcf57 : 0xf4eace, 0, this.ball);
    }
    if (s.roads > 0) {
      b(-12, 0.167, 1, 45, 0.04, 1.13, 0x85817b);
      for (let i = -30; i < 11; i++) b(i, 0.19, 1, 0.55, 0.013, 0.039, 0xffefba);
    }
    // 低桥之间的泊位保留一条卸货驳船，远端船只在上游掉头。
    b(12.98, 0.11, 7.8, 1.02, 0.36, 2.82, 0x794233);
    b(12.98, 0.36, 7.8, 1.04, 0.14, 2.9, 0x344854);
    b(12.98, 0.68, 8.67, 0.78, 0.55, 0.72, 0xefe1c6);
    for (let i = 0; i < Math.min(4, s.shipping + 1); i++)
      b(12.98, 0.58, 6.8 + i * 0.39, 0.83, 0.3, 0.34, i % 2 ? 0xa65839 : 0x42768a);
    if (s.expressway) {
      b(0, 0.29, 12, 65, 0.34, 1.72, 0x6b7273);
      for (const z of [11.21, 12, 12.79]) b(0, 0.5, z, 65, 0.1, 0.08, 0xc6c7bf);
    }
    if (s.rail >= 2) {
      b(0, 0.15, 4.99, 66, 0.25, 0.86, 0x827a69);
      for (const z of [4.76, 5.24]) b(0, 0.32, z, 66, 0.08, 0.07, 0x363f44);
    }
    for (let i = 0; i < s.freight * 3; i++)
      b(-4.9 + (i % 3) * 0.48, 0.52 + Math.floor(i / 3) * 0.32, 2.46, 0.44, 0.32, 0.49, 0xa86333);
    for (let i = 0; i < s.shipping; i++) {
      b(
        9.24,
        0.45 + (i % 2) * 0.41,
        -1 + Math.floor(i / 2) * 0.88,
        1.61,
        0.41,
        0.78,
        [0xa5523d, 0x395774, 0xd99544][i % 3],
      );
    }
    if (s.shipping > 2)
      for (const z of [-5, -8]) {
        b(10, 2, z, 0.36, 4, 0.36, 0xf29a3a);
        b(11, 4, z, 4.8, 0.26, 0.36, 0xe59726);
        b(12.8, 3, z, 0.05, 2, 0.05, 0x3a423b);
      }
    if (s.future) for (let i = 0; i < 6; i++) b(4.2, 0.68, -13 - i, 5, 0.1, 0.88, 0x386392, 0.26);
  }

  landscape(season = 1, low = false) {
    const b = this.box.bind(this);
    b(0, -0.58, 0, 125, 1, 118, 0x50a6af);
    b(-25, -0.26, 0, 70, 0.52, 110, season === 0 ? 0xc7d4be : season === 3 ? 0xb8b168 : 0xa3b870);
    b(46, -0.26, 0, 58, 0.52, 110, season === 0 ? 0xc8d4be : 0x8bac68);
    for (let i = 0; i < 140; i++) {
      const z = i * 0.63 - 43;
      const bend = Math.sin(z * 0.25) * 1.2 + Math.sin(z * 0.44) * 0.4;
      for (const x of [10 + bend * 0.45, 17 + bend]) {
        b(x, -0.13, z, 2.2, 0.24, 0.65, 0xd6c087);
        b(x + (x < 14 ? -0.52 : 0.52), -0.1, z, 2, 0.2, 0.65, 0x92ae65);
      }
      if (i % 3) b(12 + noise(i) * 3, -0.069, z, noise(i + 35) * 0.84 + 0.25, 0.01, 0.046, 0x99d5ce);
    }
    for (let i = 0; i < 155; i++) {
      const x = noise(i) * 82 - 43,
        z = noise(i + 999) * 74 - 36;
      if (
        (x > -21 && x < 23 && z > -17 && z < 22) ||
        (x > 6 && x < 21) ||
        Math.abs(z - 4) < 5 ||
        Math.abs(z - 12) < 3
      )
        continue;
      const h = 2 + noise(i + 752) * 6;
      b(x, -1, z, 6 + noise(i + 72) * 11, h * 1.6, 10, [0x658863, 0x78956a, 0x547964][i % 3], 0, this.ball);
    }
    // 田垄、沟渠、林带及远景农舍。
    for (let row = 0; row < 10; row++)
      for (let col = 0; col < 12; col++) {
        const x = col * 3.15 - 24,
          z = row * 3.17 - 13;
        if (x > 9 || (x > -7 && z < 11) || (x > -14 && z > 2 && z < 10) || Math.abs(z - 4) < 1.7) continue;
        b(x, 0.025, z, 3, 0.05, 3, [0xabbd60, 0xc9b458, 0xc4a16a, 0x7bab56][(col + row * 3) % 4]);
        for (let j = 0; j < 9; j += low ? 2 : 1)
          b(
            x - 1.32 + j * 0.33,
            0.08,
            z,
            low ? 0.41 : 0.19,
            0.09,
            2.84,
            [0xdce3ce, 0x96ba57, 0x709b42, 0xf0bf52][season],
          );
      }
    for (let i = 0; i < (low ? 340 : 730); i++) {
      const x = noise(i + 162) * 52 - 25,
        z = noise(i + 931) * 39 - 19;
      if (
        (x > -16 && x < 17 && z > -12 && z < 12) ||
        (x > 10 && x < 18) ||
        Math.abs(z - 4.5) < 1.35 ||
        Math.abs(z - 12) < 1.55 ||
        Math.abs(z - 1) < 1
      )
        continue;
      this.tree(
        x,
        z,
        1 + noise(i + 573) * 1.7,
        i,
        season === 3
          ? [0xbf612c, 0xe0a344, 0x81944a][i % 3]
          : season === 0
            ? 0xb0c8b5
            : [0x57864d, 0x749748, 0x528050, 0x85a243][i % 4],
      );
    }
    for (let i = 0; i < 11; i++)
      this.home(19 + (i % 3) * 1.9, -9 + Math.floor(i / 3) * 2, 1.4, 1, 0.8, 0x805946);
    b(-7.2, 0.1, -4, 0.31, 0.045, 15, 0x599d9c);
    // 道路、铁轨与跨江铁路桥。
    b(-12, 0.12, 1, 45, 0.07, 1.12, 0xdac08c);
    for (const x of [-6.4, 1.05, 7.68]) b(x, 0.111, 0, 0.86, 0.05, 24, 0xdac08c);
    for (let i = 0; i < 21; i++) {
      const x = i * 1.84 - 18;
      if (x > 10 && x < 17) continue;
      b(x, 1, 1.65, 0.068, 1.9, 0.068, 0x77543e);
      b(x, 1.78, 1.65, 0.08, 0.09, 0.68, 0x795d49);
      if (x < 8) b(x + 0.92, 1.8, 1.65, 1.85, 0.025, 0.025, 0x575a4b);
    }
    b(0, 0.15, 4, 75, 0.23, 1.12, 0x837c72);
    for (let i = -95; i < 95; i++) b(i * 0.32, 0.28, 4, 0.135, 0.055, 0.82, 0x684c3b);
    for (const z of [3.73, 4.27]) b(0, 0.324, z, 75, 0.056, 0.06, 0x394351);
    for (const z of [3.43, 4.57]) {
      b(13.65, 1.73, z, 6.9, 0.12, 0.1, 0x914b36);
      for (let i = 0; i < 7; i++) {
        b(10.65 + i, 1, z, 0.09, 1.76, 0.1, 0xb05139, 0, this.cube, i % 2 ? 0.61 : -0.61);
        b(10.15 + i, 1, z, 0.1, 1.5, 0.1, 0x9e503a);
      }
    }
    for (let i = 0; i < 5; i++) b(10.25 + i * 1.65, 0.05, 4, 0.43, 0.5, 1.54, 0x7e7568);
  }

  settlement(s?: SceneSnapshot, night = false) {
    const b = this.box.bind(this);
    const roofs = [0x485867, 0x78544a, 0xa85437, 0x52616a];
    for (let i = 0; i < 12; i++) {
      const x = -13 + (i % 4) * 1.81,
        z = 5.65 + Math.floor(i / 4) * 1.62;
      if (i === 5 || i === 10) this.tree(x, z, 1.65, i, 0x699447);
      else
        this.home(
          x,
          z,
          1.42,
          1,
          s && s.urban > 2 ? 1.28 : 0.75,
          s && s.towers > 1 ? 0xbc674a : roofs[i % 4],
          0xffe7b6,
          night && !!s && i % 6 < s.lights,
        );
    }
    for (let i = 0; i < 38; i++) {
      const z = -11 + Math.floor(i / 2) * 1.21;
      if (Math.abs(z - 4.5) < 1.35 || Math.abs(z - 1) < 0.8) continue;
      this.tree(-6.98 + (i % 2) * 7.45, z, 1.48, i, 0x628849);
    }
    for (let i = 0; i < 9; i++)
      if (!s || i >= s.urban)
        this.home(-5 + (i % 3) * 2, -5.6 + Math.floor(i / 3) * 1.98, 1.76, 1.29, 1, roofs[i % 4]);
    // 市政厅、红旗与站台。
    this.home(-2.5, -0.04, 4.36, 1.1, 1.75, 0x803c32, 0xd7a167);
    b(-2.5, 2.38, 0, 0.045, 1.95, 0.045, 0x725442);
    b(-2.1, 3.14, 0, 0.8, 0.45, 0.05, 0xc53926);
    for (let i = 0; i < 6; i++) b(-4.25 + i * 0.7, 0.85, 0.62, 0.1, 1.7, 0.11, 0x973d2e);
    b(-2, 0.2, 2.6, 6.2, 0.23, 1.37, 0xc6b59c);
    this.home(-2, 2.5, 3.32, 1, 1.3, 0x435565, 0xd78e5b);
    for (const x of [-4.7, 0.68]) b(x, 0.78, 2.69, 0.1, 1.19, 0.1, 0x413933);
    b(-2, 1.38, 2.75, 5.79, 0.09, 1.21, 0x495960);
    // 站前广场的小花园和货场。
    b(-2.5, 0.05, 8.3, 5.78, 0.08, 5.45, 0x89a455);
    for (let i = 0; i < 12; i++)
      this.tree(-4.9 + (i % 4) * 1.6, 6.2 + Math.floor(i / 4) * 1.8, 1.5 + noise(i), i, 0x5f873e);
    b(-2.5, 0.14, 8.96, 5.8, 0.06, 0.33, 0xe5cb9b);
    b(-2.5, 0.14, 8.3, 0.33, 0.08, 5.45, 0xe5cb9b);
    // 校舍、操场和研究所。
    b(4.4, 0.045, 8.1, 5.68, 0.08, 4.65, 0xca9562);
    this.home(4.4, 6.7, 4.8, 1.24, 1.42, 0x974938, 0xffe1a3);
    for (const x of [2, 6.8]) b(x, 1, 8.9, 0.064, 2, 0.064, 0x574132);
    b(4.4, 2, 8.9, 4.88, 0.05, 0.05, 0xe2daba);
    for (const z of [8, 9.74]) b(4.4, 0.1, z, 4.85, 0.013, 0.06, 0xffe7b0);
    this.home(4.32, -2.54, 3.69, 2.21, 1.51, 0x36576b);
    b(4.32, 1.95, -2.54, 1.64, 1.49, 1.64, 0x8fa6a9, 0, this.ball);
    // 锯齿屋顶的厂房、锅炉塔、烟囱。
    for (let i = 0; i < 3; i++) this.home(3.1, -10 + i * 2.08, 2.79, 1.69, 1.63, 0x53636a, 0xc78557);
    for (let i = 0; i < 2; i++) {
      const x = 5.36 + i * 1.06;
      b(x, 2.32, -9, 0.68, 4.64, 0.68, 0x9d4c34, 0, this.pole);
      for (let j = 0; j < 3; j++) b(x, 3.31 + j * 0.47, -9, 0.63, 0.17, 0.63, 0xf3d0a4, 0, this.pole);
      b(x, 0.94, -6, 1, 1.9, 1, 0xc6bfaa, 0, this.pole);
    }
    for (let i = 0; i < (s?.industry ?? 0) + 1; i++)
      this.home(-5 + (i % 3) * 2, -10.4 + Math.floor(i / 3) * 2.1, 1.8, 1.52, 1.2, 0x6f6862, 0xc59374);
    // 木栈桥、货栈、吊机和岸边木箱。
    b(10, 0.16, 7, 3.6, 0.26, 4.52, 0x987551);
    this.home(9.33, 8.2, 1.8, 1.5, 1.4, 0x6e4939);
    b(10.9, 1.47, 6, 0.24, 2.7, 0.25, 0xd88c34);
    b(11.45, 2.6, 6, 2.52, 0.17, 0.2, 0xf4ad45, 0, this.cube, 0.35);
    b(12.48, 2.46, 6, 0.04, 1, 0.04, 0x4b443d);
    for (let i = 0; i < 4 + (s?.shipping ?? 0); i++)
      b(9 + (i % 3) * 0.51, 0.51, 5.4 + Math.floor(i / 3) * 0.54, 0.46, 0.44, 0.47, 0xc49b65);
  }
}

export function release(group: T.Object3D) {
  group.traverse((child) => {
    if (child instanceof T.Mesh) {
      if (child instanceof T.InstancedMesh) child.dispose();
      child.geometry.dispose();
      for (const mat of Array.isArray(child.material) ? child.material : [child.material]) mat.dispose();
    }
  });
}
