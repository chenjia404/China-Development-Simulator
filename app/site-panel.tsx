"use client";
import { useState } from "react";
import {
  economicRegionDefinitions,
  getNationalPolicy,
  technologyTreeDefinitions,
  technologyResearchRequirements,
  industrialCategoryDefinitions,
  industrialPolicyChangeCooldownRemaining,
  getTechnologyNode,
  type FiscalBudget,
  type GameState,
  type NationalPolicyDefinition,
} from "@/src/simulation";
import { formatLarge, formatPercent } from "@/src/ui/format";
import { observations, sitePolicies, policySwap, worldAlerts } from "@/src/ui/world/advice";
import { sites, type Site } from "@/src/ui/world/sites";
import { useSimulationStore } from "@/src/ui/simulation-store";

function PolicyOrder({ game, policy: p }: { game: GameState; policy: NationalPolicyDefinition }) {
  const [retire, choose] = useState<string>();
  const store = useSimulationStore();
  const n = game.nation;
  const active = n.policies.includes(p.id);
  const { removed, needsSlot, blockers, ids } = policySwap(game, p, retire);
  const progress = n.policyProgress[p.id] ?? 0;
  return (
    <details className="order">
      <summary>
        {p.name}{" "}
        <small>
          {active
            ? "执行 " + formatPercent(progress, 0)
            : blockers.length
              ? "条件未满足"
              : progress
                ? "退出中"
                : "查看方案"}
        </small>
      </summary>
      <p>{p.description}</p>
      <p>
        逐步生效 · {p.transitionMonths} 个月{progress > 0 ? " · 当前强度 " + formatPercent(progress) : ""}
      </p>
      {active ? (
        <button
          disabled={store.busy}
          onClick={() => void store.setPolicies(n.policies.filter((id) => id !== p.id))}
        >
          逐步退出{p.name}
        </button>
      ) : blockers.length ? (
        <p className="caution">{blockers.join("，")}</p>
      ) : (
        <>
          {needsSlot && (
            <fieldset>
              <legend>名额已满，选择一项退出</legend>
              {n.policies.map((id) => (
                <button key={id} aria-pressed={retire === id} onClick={() => choose(id)}>
                  {getNationalPolicy(id)?.name}
                </button>
              ))}
            </fieldset>
          )}
          {removed.length > 0 && (
            <p className="caution">
              {!needsSlot ? "政策互斥，" : ""}将逐步退出
              {removed.map((id) => getNationalPolicy(id)?.name).join("、")}
            </p>
          )}
          <button
            className="issue"
            disabled={store.busy || !ids}
            onClick={() => {
              if (ids) void store.setPolicies(ids);
            }}
          >
            确认实施{p.name}
          </button>
        </>
      )}
    </details>
  );
}

const budgets: Partial<Record<Site["id"], [keyof FiscalBudget, string]>> = {
  farm: ["agriculture", "农业"],
  school: ["education", "教育"],
  lab: ["research", "科研"],
  village: ["housing", "住房"],
  station: ["transport", "交通"],
  factory: ["industry", "工业"],
};

export function SitePanel({ game, site, close }: { game: GameState; site: Site; close: () => void }) {
  const store = useSimulationStore();
  const n = game.nation;
  const budget = budgets[site.id];
  const [draft, setDraft] = useState<number>();
  const research = n.technology.activeResearchId;
  const opportunities = technologyTreeDefinitions.filter(
    (node) =>
      !n.technology.completedTechnologyIds.includes(node.id) &&
      node.id !== research &&
      !technologyResearchRequirements(n, node).length,
  );
  const warning = worldAlerts(game).find((a) => a.site === site.id);
  return (
    <aside className="field-panel" aria-label={site.label + "建设方案"}>
      <header>
        <div>
          <small>全国建设 · 时间暂停</small>
          <h2>{site.label}</h2>
        </div>
        <button onClick={close} aria-label="关闭方案">
          ×
        </button>
      </header>
      <p>{observations(game)[site.id]}</p>
      {warning && <p className="caution">{warning.title}</p>}
      {store.error && <p role="alert">{store.error}</p>}
      {site.id === "town" && (
        <details className="order">
          <summary>六大经济区域</summary>
          {economicRegionDefinitions.map(({ id, name }) => {
            const r = n.regionalEconomy.regions[id];
            return (
              <p key={id}>
                <strong>{name}</strong> · 人口 {formatLarge(r.population)} · 城镇化{" "}
                {formatPercent(r.urbanizationRate)}
                <br />
                投资 {formatLarge(r.investment)} 元 · 跨区净迁移 {formatLarge(r.netInterregionalMigration)}{" "}
                人
              </p>
            );
          })}
        </details>
      )}
      <h3>调整全国方向</h3>
      {sitePolicies[site.id].map((id) => {
        const policy = getNationalPolicy(id);
        return policy ? <PolicyOrder key={id} game={game} policy={policy} /> : null;
      })}
      {budget && (
        <details className="order">
          <summary>
            {budget[1]}投入 <small>{formatPercent(n.fiscal.budget[budget[0]])}</small>
          </summary>
          <p>手动调整将停止自动对齐史实预算。提高投入可能扩大财政赤字。</p>
          <label>
            财政支出占比 {formatPercent(draft ?? n.fiscal.budget[budget[0]])}
            <input
              type="range"
              min={0}
              max={0.5}
              step={0.005}
              value={draft ?? n.fiscal.budget[budget[0]]}
              onChange={(e) => setDraft(e.currentTarget.valueAsNumber)}
            />
          </label>
          <button
            disabled={store.busy || draft === undefined || draft === n.fiscal.budget[budget[0]]}
            onClick={() => {
              if (draft !== undefined) void store.updateBudget(budget[0], draft);
            }}
          >
            调整{budget[1]}预算
          </button>
        </details>
      )}
      {site.id === "factory" && (
        <details className="order">
          <summary>重点扶持行业</summary>
          <p>扶持会分摊财政配额并可能积累产业错配。已有政策逐步退出。</p>
          {industrialCategoryDefinitions.map(({ id, name }) => {
            const wait = industrialPolicyChangeCooldownRemaining(n, id);
            const support = n.industrialPolicy.categories[id].stance === "support";
            return (
              <button
                key={id}
                disabled={store.busy || wait > 0}
                onClick={() => void store.setIndustrialPolicy(id, support ? "neutral" : "support")}
              >
                {support ? "取消扶持" : "扶持"}
                {name}
                {wait > 0 ? " · 冷却 " + wait + " 月" : ""}
              </button>
            );
          })}
        </details>
      )}
      {site.id === "lab" && (
        <details className="order" open>
          <summary>科研目标</summary>
          <p>
            当前研究 · {research ? getTechnologyNode(research)?.name : "暂无"}。更换目标将清空本项研究进度。
          </p>
          {opportunities.slice(0, 4).map((node) => (
            <button
              key={node.id}
              disabled={store.busy}
              onClick={() => void store.selectTechnologyResearch(node.id)}
            >
              研究{node.name} · {node.researchCost} 点
            </button>
          ))}
          {!opportunities.length && <p>暂无其他可选课题，可到科技树查看前置门槛。</p>}
        </details>
      )}
      <button
        className="open-report"
        onClick={() => {
          close();
          store.setActiveSection(site.section);
        }}
      >
        查看{site.label}相关报告 →
      </button>
      <button className="issue" onClick={close}>
        返回沙盘
      </button>
    </aside>
  );
}

export function Dispatches({
  game,
  close,
  select,
}: {
  game: GameState;
  close: () => void;
  select: (site?: Site) => void;
}) {
  const n = game.nation;
  const alerts = worldAlerts(game);
  const report = n.history.reports.at(-1);
  return (
    <aside className="field-panel" aria-label="建设消息">
      <header>
        <h2>建设消息</h2>
        <button onClick={close} aria-label="关闭消息">
          ×
        </button>
      </header>
      <h3>当前动向</h3>
      {alerts.length === 0 && <p>当前没有紧急事项。</p>}
      {alerts.map((a) => (
        <button
          key={a.site}
          onClick={() => {
            close();
            select(sites.find((s) => s.id === a.site));
          }}
        >
          {a.title} →
        </button>
      ))}
      <h3>最近的决定</h3>
      {n.futureEra.decisions
        .slice(-3)
        .reverse()
        .map((e) => (
          <p key={e.decisionId}>
            {e.year} 年 · {e.decisionName} · {e.choiceName}
          </p>
        ))}
      {n.history.historicalEvents
        .slice(-5)
        .reverse()
        .map((e) => (
          <p key={e.id}>
            {e.year} 年 {e.month} 月 · {e.name} · {e.choiceName}
          </p>
        ))}
      {n.policies.map((id) => (
        <p key={id}>
          {getNationalPolicy(id)?.name} · 执行 {formatPercent(n.policyProgress[id] ?? 0)}
        </p>
      ))}
      {report && (
        <>
          <h3>{report.year} 年纪要</h3>
          {[...report.highlights, ...report.risks].map((t) => (
            <p key={t}>{t}</p>
          ))}
        </>
      )}
    </aside>
  );
}
