"use client";

import { useMemo, useState } from "react";
import {
  annualReviewRequiresNewPlan,
  isStrategicPriorityId,
  getScenarioObjectiveStatus,
  getBlueprintMissionStatus,
  scenarioRatingNames,
  maximumFiveYearPriorities,
  strategicPriorityDefinitions,
  type GameState,
  type StrategicPriorityId,
} from "@/src/simulation";
import { evaluateVictoryPaths } from "@/src/simulation/victory/victory";
import { ShareDialog } from "./share-dialog";
import { formatLarge } from "@/src/ui/format";
import { useSimulationStore } from "@/src/ui/simulation-store";

interface AnnualReviewDialogProps {
  game: GameState;
  busy: boolean;
}

export function AnnualReviewDialog({ game, busy }: AnnualReviewDialogProps) {
  const [sharing, setSharing] = useState(false);
  const planning = game.nation.strategicPlanning;
  const reviewYear = planning.pendingReviewYear;
  const report = useMemo(
    () => game.nation.history.reports.find((item) => item.year === reviewYear),
    [game.nation.history.reports, reviewYear],
  );
  const requiresNewPlan = annualReviewRequiresNewPlan(game.nation);
  const defaultAnnualFocusId =
    [planning.annualFocusId, ...planning.priorityIds].find(
      (id): id is StrategicPriorityId => typeof id === "string" && isStrategicPriorityId(id),
    ) ?? strategicPriorityDefinitions[0].id;
  const [annualFocusId, setAnnualFocusId] = useState<StrategicPriorityId>(defaultAnnualFocusId);
  const [planPriorityIds, setPlanPriorityIds] = useState<StrategicPriorityId[]>(
    planning.priorityIds.filter(isStrategicPriorityId),
  );
  const victoryEvaluations = evaluateVictoryPaths(game);
  const mission = getBlueprintMissionStatus(game);
  const scenarioStatus = getScenarioObjectiveStatus(game);
  const resolveAnnualReview = useSimulationStore((state) => state.resolveAnnualReview);

  if (reviewYear === null || !report) return null;

  const togglePlanPriority = (priorityId: StrategicPriorityId) => {
    setPlanPriorityIds((current) => {
      if (current.includes(priorityId)) {
        return current.filter((id) => id !== priorityId);
      }
      if (current.length >= maximumFiveYearPriorities) return current;
      return [...current, priorityId];
    });
  };
  const now = game.nation.history.annual.find((a) => a.year === reviewYear);
  const last = game.nation.history.annual.find((a) => a.year === reviewYear - 1);
  const change = (value: number, previous?: number) =>
    previous === undefined
      ? formatLarge(value)
      : (value > previous ? "+" : "") + formatLarge(value - previous);
  const canConfirm = !busy && (!requiresNewPlan || planPriorityIds.length > 0);

  return (
    <div className="annual-review-overlay" role="presentation">
      <section
        className="annual-review-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="annual-review-title"
      >
        <header className="annual-review-header">
          <span className="eyebrow">年度复盘 · {reviewYear}</span>
          <h2 id="annual-review-title">{reviewYear} 年 · 建设纪实</h2>
          <p>
            {last ? "与上年末相比" : "本年末记录"} ·{" "}
            {report.majorEvents.slice(0, 3).join("、") || "年度建设进展"}
          </p>
        </header>

        {now && (
          <div className="year-digest">
            <div>
              铁路里程<strong>{change(now.railNetworkKm, last?.railNetworkKm)} 公里</strong>
            </div>
            <div>
              城镇住房<strong>{change(now.urbanHousingUnits, last?.urbanHousingUnits)} 套</strong>
            </div>
            <div>
              教育指数
              <strong>
                {last && now.educationIndex > last.educationIndex ? "+" : ""}
                {(now.educationIndex - (last?.educationIndex ?? 0)).toFixed(2)}
              </strong>
            </div>
          </div>
        )}
        {mission.chain && (
          <p>
            {mission.chain.name} ·{" "}
            {mission.stage
              ? mission.stage.name +
                "（" +
                mission.metrics.filter((m) => m.met).length +
                "/" +
                mission.metrics.length +
                " 项达标）"
              : "全部完成"}
          </p>
        )}
        <p>{report.highlights[0]}</p>
        <p className="annual-review-note">{report.risks[0]}</p>
        {scenarioStatus.rating && <p>剧本评级 · {scenarioRatingNames[scenarioStatus.rating]}</p>}
        <div className="year-actions">
          {!requiresNewPlan && planning.annualFocusId && (
            <button disabled={busy} onClick={() => void resolveAnnualReview(defaultAnnualFocusId)}>
              延续当前方向 · {strategicPriorityDefinitions.find((p) => p.id === defaultAnnualFocusId)?.name}
            </button>
          )}
          <button disabled={busy} onClick={() => setSharing(true)}>
            分享本局
          </button>
        </div>
        {sharing && <ShareDialog game={game} open onClose={() => setSharing(false)} />}
        <details>
          <summary>完整年度报告与目标进度</summary>
          <div className="annual-review-summary">
            {report.highlights.map((item) => (
              <div key={item}>{item}</div>
            ))}
          </div>

          <div className="annual-review-columns">
            <section>
              <h3>本年决策</h3>
              {game.nation.history.historicalEvents
                .filter((e) => e.year === reviewYear)
                .map((e) => (
                  <p key={e.id}>
                    {e.name} · {e.choiceName}
                  </p>
                ))}
              {game.nation.futureEra.decisions
                .filter((e) => e.year === reviewYear)
                .map((e) => (
                  <p key={e.decisionId}>
                    {e.decisionName} · {e.choiceName}
                  </p>
                ))}
              <h3>主要传导原因</h3>
              {report.causalDrivers.map((driver) => (
                <article
                  key={`${driver.label}:${driver.detail}`}
                  className={`annual-driver is-${driver.tone}`}
                >
                  <strong>{driver.label}</strong>
                  <p>{driver.detail}</p>
                </article>
              ))}
              {report.majorEvents.length > 0 ? (
                <p className="annual-review-note">重大事件：{report.majorEvents.join("、")}</p>
              ) : null}
            </section>
            <section>
              <h3>风险预警</h3>
              <ul>
                {report.risks.map((risk) => (
                  <li key={risk}>{risk}</li>
                ))}
              </ul>
            </section>
          </div>

          {reviewYear >= 2027 ? (
            <section className="annual-victory-section">
              <div>
                <h3>未来时代压力</h3>
                <p>这些是持续变化的系统库存，会与政策选择共同影响后续年度。</p>
              </div>
              <div className="future-pressure-strip">
                <span>气候风险 {(game.nation.futureEra.climateRisk * 100).toFixed(0)}%</span>
                <span>老龄压力 {(game.nation.futureEra.ageingPressure * 100).toFixed(0)}%</span>
                <span>适应能力 {(game.nation.futureEra.adaptationCapacity * 100).toFixed(0)}%</span>
                <span>照护能力 {(game.nation.futureEra.careCapacity * 100).toFixed(0)}%</span>
              </div>
            </section>
          ) : null}

          <section className="annual-victory-section">
            <div>
              <h3>国家目标进度</h3>
              <p>
                任一条路线满足全部门槛并连续保持 {game.nation.victory.requiredConsecutiveYears} 年即可获胜。
              </p>
            </div>
            <div className="annual-victory-grid">
              {victoryEvaluations.map((evaluation) => (
                <article key={evaluation.definition.id}>
                  <strong>{evaluation.definition.name}</strong>
                  <span>
                    {evaluation.metrics.filter((metric) => metric.met).length}/{evaluation.metrics.length}{" "}
                    项达标 · 连续 {evaluation.progress.consecutiveQualifiedYears} 年
                  </span>
                  <small>{evaluation.definition.summary}</small>
                </article>
              ))}
            </div>
          </section>

          {scenarioStatus.scenario.short ? (
            <section className="annual-victory-section">
              <div>
                <h3>短剧本目标 · {scenarioStatus.scenario.name}</h3>
                <p>
                  终局 {scenarioStatus.scenario.endYear} 年
                  {scenarioStatus.rating ? ` · ${scenarioRatingNames[scenarioStatus.rating]}` : ""}
                </p>
              </div>
              <div className="scenario-objective-grid">
                {scenarioStatus.objectives.map((objective) => (
                  <article className={objective.met ? "is-met" : ""} key={objective.id}>
                    <strong>{objective.label}</strong>
                    <span>
                      {objective.value.toFixed(2)} / {objective.target.toFixed(2)}
                    </span>
                  </article>
                ))}
              </div>
            </section>
          ) : null}
        </details>
        <details open={requiresNewPlan || !planning.annualFocusId}>
          <summary>{requiresNewPlan ? "确定下一轮五年规划与年度重点" : "调整下一年度重点"}</summary>
          <section className="annual-focus-section">
            <div>
              <h3>下一年度重点</h3>
              <p>选择一项额外聚焦方向，有效期为十二个月。</p>
            </div>
            <div className="annual-priority-grid">
              {strategicPriorityDefinitions.map((priority) => (
                <button
                  type="button"
                  key={priority.id}
                  className={annualFocusId === priority.id ? "is-selected" : ""}
                  onClick={() => setAnnualFocusId(priority.id)}
                  disabled={busy}
                >
                  <strong>{priority.name}</strong>
                  <span>{priority.summary}</span>
                </button>
              ))}
            </div>
          </section>

          {requiresNewPlan ? (
            <section className="five-year-plan-section">
              <div>
                <h3>制定下一轮五年规划</h3>
                <p>
                  选择一至 {maximumFiveYearPriorities} 项长期重点，规划期为 {reviewYear + 1}—
                  {reviewYear + 5} 年。
                </p>
              </div>
              <div className="annual-priority-grid">
                {strategicPriorityDefinitions.map((priority) => {
                  const selected = planPriorityIds.includes(priority.id);
                  return (
                    <button
                      type="button"
                      key={priority.id}
                      className={selected ? "is-selected" : ""}
                      onClick={() => togglePlanPriority(priority.id)}
                      disabled={busy || (!selected && planPriorityIds.length >= maximumFiveYearPriorities)}
                    >
                      <strong>{priority.name}</strong>
                      <span>{selected ? "已纳入规划" : priority.summary}</span>
                    </button>
                  );
                })}
              </div>
            </section>
          ) : (
            <p className="annual-review-note">
              当前五年规划：{planning.planStartYear}—{planning.planEndYear} 年；长期重点保持不变。
            </p>
          )}

          <footer className="annual-review-actions">
            <button
              type="button"
              disabled={!canConfirm}
              onClick={() =>
                void resolveAnnualReview(annualFocusId, requiresNewPlan ? planPriorityIds : undefined)
              }
            >
              确认年度重点并继续
            </button>
          </footer>
        </details>
      </section>
    </div>
  );
}
