import type { SceneSnapshot } from "./snapshot";
import { traffic } from "./traffic";
import * as T from "three";
import { Workshop, release } from "./models";
import { nearestSite, sites, type Site } from "./sites";

export function mountWorld(host: HTMLDivElement, select: (site: Site) => void, fail: () => void) {
  const canvas = document.createElement("canvas");
  const context = canvas.getContext("webgl2", { antialias: true, powerPreference: "low-power" });
  if (!context) throw new Error("此设备无法创建立体场景");
  const renderer = new T.WebGLRenderer({ canvas, context });
  const scene = new T.Scene();
  const camera = new T.OrthographicCamera(-20, 20, 15, -15, 0.1, 180);
  scene.background = new T.Color(0xb6d4cd);
  scene.fog = new T.Fog(0xc6dfd3, 68, 103);
  const sky = new T.HemisphereLight(0xfff9ec, 0xb5c3ce, 1.72);
  const sun = new T.DirectionalLight(0xffe6bf, 2.27);
  sun.position.set(-14, 23, 10);
  sun.castShadow = true;
  Object.assign(sun.shadow.camera, { left: -26, right: 26, bottom: -24, top: 24, near: 0.1, far: 80 });
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.normalBias = 0.038;
  sun.shadow.bias = -0.00024;
  renderer.shadowMap.type = T.PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;
  scene.add(sky, sun);
  let land: T.Group | undefined, town: T.Group | undefined, motion: ReturnType<typeof traffic> | undefined;
  let running = false,
    key = "",
    landscapeKey = "",
    elapsed = 0;
  let current: SceneSnapshot | undefined,
    night = false;
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
  function drop(group: T.Group | undefined) {
    if (group) {
      scene.remove(group);
      release(group);
    }
  }
  function build(snapshot: SceneSnapshot, dark: boolean) {
    const id = JSON.stringify(snapshot) + dark + lightMode;
    if (id === key) return;
    key = id;
    current = snapshot;
    night = dark;
    const terrainId = snapshot.season + ":" + lightMode;
    if (terrainId !== landscapeKey) {
      landscapeKey = terrainId;
      drop(land);
      const ground = new Workshop();
      ground.landscape(snapshot.season, lightMode);
      land = ground.finish();
      scene.add(land);
    }
    drop(town);
    drop(motion?.group);
    const kit = new Workshop();
    kit.settlement(snapshot, dark);
    kit.development(snapshot, dark);
    town = kit.finish();
    motion = traffic(snapshot);
    scene.add(town, motion.group);
    motion.move(elapsed);
    sky.color.set(dark ? 0x859bdf : 0xfff9ec);
    sky.intensity = dark ? 0.92 : 1.72;
    sun.color.set(dark ? 0x9cbfff : 0xffe6bf);
    sun.intensity = dark ? 0.91 : 2.27;
    renderer.shadowMap.needsUpdate = true;
    render();
  }
  host.insertBefore(canvas, host.firstChild);
  canvas.addEventListener("webglcontextlost", fail);
  const labels = sites.map((site) => ({
    site,
    el: host.querySelector<HTMLElement>('[data-site="' + site.id + '"]'),
  }));
  const focus = new T.Vector3(0, 0, 0);
  let width = 1,
    height = 1,
    zoom = 1,
    span = 40;
  let lightMode = host.clientWidth < 700;
  const clamp = T.MathUtils.clamp;
  const render = () => {
    camera.position.copy(focus).add(new T.Vector3(24, 43, 51));
    camera.lookAt(focus);
    camera.zoom = zoom;
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    const shown: { x: number; y: number }[] = [];
    for (const { el, site } of labels) {
      if (!el) continue;
      const v = new T.Vector3(site.x, 1.68, site.z).project(camera);
      const x = (width * (v.x + 1)) / 2,
        y = (height * (1 - v.y)) / 2;
      el.style.left = x + "px";
      el.style.top = y + "px";
      el.hidden =
        x < 26 ||
        x > width - 26 ||
        y < 32 ||
        y > height ||
        shown.some((p) => Math.abs(x - p.x) < 65 && Math.abs(y - p.y) < 36);
      if (!el.hidden) shown.push({ x, y });
    }
    renderer.render(scene, camera);
  };
  const resize = () => {
    width = Math.max(1, host.clientWidth);
    height = Math.max(1, host.clientHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, lightMode ? 1 : 1.65));
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = !lightMode;
    renderer.shadowMap.needsUpdate = true;
    span = Math.max(width < 700 ? 30 : 38, Math.min(80, (27 * width) / height));
    const h = (span * height) / width;
    Object.assign(camera, { left: -span / 2, right: span / 2, top: h / 2, bottom: -h / 2 });
    render();
  };
  let frame = 0,
    last = 0,
    nextDraw = 0;
  function tick(now: number) {
    frame = 0;
    if (!running || document.hidden || reduced.matches) return;
    const diff = now - last;
    if (now >= nextDraw) {
      // 以累计截止时间限帧，避免高刷新率屏幕取整后低于目标帧率。
      const interval = 1000 / (lightMode ? 30 : 60);
      nextDraw = Math.max(nextDraw + interval, now);
      elapsed += Math.min(diff, 90) / 1000;
      last = now;
      motion?.move(elapsed);
      renderer.render(scene, camera);
    }
    frame = requestAnimationFrame(tick);
  }
  function sync() {
    cancelAnimationFrame(frame);
    if (running && !document.hidden && !reduced.matches) {
      last = nextDraw = performance.now();
      frame = requestAnimationFrame(tick);
    }
  }
  document.addEventListener("visibilitychange", sync);
  reduced.addEventListener("change", sync);
  const observer = new ResizeObserver(resize);
  observer.observe(host);
  resize();
  const ray = new T.Raycaster();
  const plane = new T.Plane(new T.Vector3(0, 1, 0), 0);
  function ground(x: number, y: number) {
    const rect = canvas.getBoundingClientRect();
    ray.setFromCamera(
      new T.Vector2((2 * (x - rect.left)) / width - 1, 1 - (2 * (y - rect.top)) / height),
      camera,
    );
    const v = new T.Vector3();
    ray.ray.intersectPlane(plane, v);
    return v;
  }
  const pointers = new Map<number, PointerEvent>();
  let origin: T.Vector3 | undefined;
  let startX = 0,
    startY = 0,
    moved = false,
    pinch = 0;
  function distance() {
    const [a, b] = pointers.values();
    return b ? Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY) : 0;
  }
  const magnify = (factor: number) => {
    zoom = clamp(zoom * factor, 0.72, 3.6);
    render();
  };
  canvas.onwheel = (e) => {
    e.preventDefault();
    magnify(Math.exp(-e.deltaY * 0.0014));
  };
  canvas.onpointerdown = (e) => {
    canvas.setPointerCapture(e.pointerId);
    pointers.set(e.pointerId, e);
    moved = pointers.size > 1;
    startX = e.clientX;
    startY = e.clientY;
    pinch = distance();
    origin = ground(startX, startY);
  };
  canvas.onpointermove = (e) => {
    if (!pointers.has(e.pointerId) || !origin) return;
    pointers.set(e.pointerId, e);
    if (pointers.size > 1) {
      const next = distance();
      if (pinch && next) magnify(next / pinch);
      pinch = next;
      return;
    }
    if (!moved && Math.hypot(e.clientX - startX, e.clientY - startY) < 6) return;
    moved = true;
    focus.add(origin.clone().sub(ground(e.clientX, e.clientY)));
    focus.x = clamp(focus.x, -14, 14);
    focus.z = clamp(focus.z, -11, 11);
    render();
  };
  canvas.onlostpointercapture =
    canvas.onpointerup =
    canvas.onpointercancel =
      (e) => {
        if (!pointers.delete(e.pointerId)) return;
        const point = ground(e.clientX, e.clientY);
        if (!moved && e.type === "pointerup") {
          const site = nearestSite(point.x, point.z);
          if (site) select(site);
        }
        const [left] = pointers.values();
        origin = left ? ground(left.clientX, left.clientY) : undefined;
      };
  return {
    magnify,
    update(snapshot: SceneSnapshot, dark: boolean, playing: boolean) {
      build(snapshot, dark);
      running = playing;
      sync();
    },
    quality(low: boolean) {
      lightMode = low;
      resize();
      if (current) build(current, night);
    },
    center(site?: Site) {
      focus.set(site?.x ?? 0, 0, site?.z ?? 0);
      if (site && width <= 700) {
        // 窄屏操作面板占据下半屏，将建筑留在面板上方。
        const shift = Math.min(11, ((span * height) / width) * 0.19);
        focus.add(new T.Vector3(0.426 * shift, 0, 0.905 * shift));
      } else if (site) {
        focus.add(new T.Vector3(3, 0, -1.41));
      }
      zoom = site ? 1.75 : 1;
      render();
    },
    dispose() {
      cancelAnimationFrame(frame);
      document.removeEventListener("visibilitychange", sync);
      reduced.removeEventListener("change", sync);
      observer.disconnect();
      canvas.removeEventListener("webglcontextlost", fail);
      release(scene);
      sun.shadow.dispose();
      renderer.dispose();
      canvas.remove();
      for (const { el } of labels)
        if (el) {
          el.hidden = false;
          el.style.removeProperty("left");
          el.style.removeProperty("top");
        }
    },
  };
}
