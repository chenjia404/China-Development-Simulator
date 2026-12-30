"use client";

import { useEffect, useRef, useState } from "react";
import { sites, type Site } from "@/src/ui/world/sites";
import type { SceneSnapshot } from "@/src/ui/world/snapshot";
import type { mountWorld } from "@/src/ui/world/renderer";

export function WorldView({
  onSelect,
  snapshot,
  dark = false,
  playing = true,
  focus,
  alerts = [],
}: {
  onSelect: (site: Site) => void;
  snapshot: SceneSnapshot;
  dark?: boolean;
  playing?: boolean;
  focus?: Site;
  alerts?: { site: string; title: string }[];
}) {
  const host = useRef<HTMLDivElement>(null);
  const view = useRef<ReturnType<typeof mountWorld> | null>(null);
  const [fallback, setFallback] = useState(false);
  const [ready, setReady] = useState(false);
  const [low, setLow] = useState(false);
  const select = useRef(onSelect);
  useEffect(() => {
    select.current = onSelect;
  }, [onSelect]);
  useEffect(() => {
    const root = host.current;
    if (!root || fallback) return;
    let active = true;
    const fail = () => {
      if (active) setFallback(true);
    };
    if (!window.WebGL2RenderingContext) {
      queueMicrotask(fail);
      return () => {
        active = false;
      };
    }
    void import("@/src/ui/world/renderer")
      .then(({ mountWorld }) => {
        if (!active) return;
        view.current = mountWorld(root, (site) => select.current(site), fail);
        setReady(true);
        setLow(root.clientWidth < 700);
      })
      .catch(fail);
    return () => {
      active = false;
      view.current?.dispose();
      view.current = null;
    };
  }, [fallback]);
  useEffect(() => {
    if (ready) view.current?.update(snapshot, dark, playing);
  }, [snapshot, dark, playing, ready]);
  useEffect(() => {
    if (ready) view.current?.center(focus);
  }, [focus, ready]);
  return (
    <div className="mini-world" ref={host} aria-label="国家建设沙盘">
      {fallback && (
        <svg className="flat-world" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
          <defs>
            <pattern id="fields" width="7" height="6" patternUnits="userSpaceOnUse">
              <rect width="6.7" height="5.7" fill="#b9bb64" />
              <path d="M1 0v6M3 0v6M5 0v6" stroke="#d9ca7b" />
            </pattern>
          </defs>
          <rect width="100" height="100" fill={snapshot.season === 0 ? "#d3dccc" : "#99b878"} />
          <rect width="34" height="55" fill="url(#fields)" />
          <path d="M82 -5 Q74 31 89 53 T85 105" fill="none" stroke="#53a8b5" strokeWidth="13" />
          <path d="M0 54H80 M33 0V100 M58 0V100" stroke="#e9cf96" strokeWidth="3" />
          <path d="M0 64H100" stroke="#705642" strokeWidth="2" />
          <path d="M0 64H100" stroke="white" strokeDasharray="1 2" />
          {sites.map((s) => (
            <g key={s.id} transform={`translate(${50 + s.x * 3} ${51 + s.z * 3.3})`}>
              {Array.from(
                { length: s.id === "factory" ? snapshot.industry : s.id === "town" ? snapshot.urban : 2 },
                (_, i) => (
                  <g key={i} transform={`translate(${i % 2 === 0 ? -7 : 5} ${Math.floor(i / 2) * 3})`}>
                    <rect width="3.8" height="2.6" fill="#f6e2bc" />
                    <path d="M0 0L2 -1.5L4 0Z" fill="#78523e" />
                  </g>
                ),
              )}
              <rect width="6" height={5 + (s.id === "town" ? snapshot.towers : 0)} x="-3" fill="#f6e2bc" />
              <path d="M-4 0 L0 -4 L4 0Z" fill="#934a37" />
            </g>
          ))}
        </svg>
      )}
      {sites.map((site) => (
        <button
          key={site.id + (fallback ? "-flat" : "-model")}
          data-site={site.id}
          className="site-pin"
          title={alerts.find((a) => a.site === site.id)?.title}
          style={{ left: 50 + site.x * 3 + "%", top: 49 + site.z * 3.3 + "%" }}
          onClick={() => onSelect(site)}
        >
          {site.label}
          {alerts.some((a) => a.site === site.id) && <i aria-hidden="true">!</i>}
        </button>
      ))}
      {fallback ? (
        <span className="flat-note">二维简图 · 点击地标管理</span>
      ) : (
        <div className="map-tools">
          <button aria-label="放大" onClick={() => view.current?.magnify(1.25)}>
            ＋
          </button>
          <button aria-label="缩小" onClick={() => view.current?.magnify(0.8)}>
            −
          </button>
          <button onClick={() => view.current?.center()}>全景</button>
          <button
            onClick={() => {
              view.current?.quality(!low);
              setLow(!low);
            }}
          >
            {low ? "高清" : "流畅"}
          </button>
        </div>
      )}
    </div>
  );
}
