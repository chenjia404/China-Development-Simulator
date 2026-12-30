import {
  getNationalPolicy,
  maximumActivePolicies,
  nationalPolicyRequirementBlockers,
  type GameState,
  type NationalPolicyDefinition,
} from "../../simulation";
import { formatLarge as num, formatPercent as pct } from "../format";
import type { SiteId } from "./sites";

export const sitePolicies: Record<SiteId, string[]> = {
  farm: ["agriculture_priority", "rural_road_connectivity", "abolish_agricultural_tax"],
  village: ["public_housing_skills", "livelihood_priority", "family_support"],
  town: ["urbanization_reform", "consumption_stimulus", "austerity"],
  station: ["rail_priority", "highway_national_network", "public_transit_priority"],
  port: ["port_hub_development", "expand_opening", "export_oriented"],
  school: ["education_priority", "vocational_technical_education", "compulsory_education_implementation"],
  lab: ["technology_priority", "research_university_network", "electronics_science_parks"],
  factory: ["industry_priority", "industrial_upgrading", "green_development"],
};

export function policySwap(game: GameState, p: NationalPolicyDefinition, retire?: string) {
  const active = game.nation.policies;
  const conflicts = active.filter(
    (id) => p.conflictsWith.includes(id) || getNationalPolicy(id)?.conflictsWith.includes(p.id),
  );
  const needsSlot = active.length >= maximumActivePolicies && !conflicts.length;
  const removed = needsSlot && retire && active.includes(retire) ? [retire] : conflicts;
  const blockers = nationalPolicyRequirementBlockers(game.nation, p.id);
  const next = active.filter((id) => !removed.includes(id));
  return {
    removed,
    needsSlot,
    blockers,
    ids:
      blockers.length || active.includes(p.id) || next.length >= maximumActivePolicies
        ? null
        : [...next, p.id],
  };
}

export function observations({ nation: n }: GameState): Record<SiteId, string> {
  const a = n.resources.agriculture,
    t = n.transport,
    h = n.society.urbanHousing;
  return {
    farm:
      "粮食供应 " +
      pct(n.resources.foodSupplyRatio) +
      " · 机械化 " +
      pct(a.mechanizationRate) +
      " · 储备 " +
      a.reserveCoverageMonths.toFixed(1) +
      " 个月",
    village: "城镇住房 " + num(h.urbanHousingUnits) + " 套 · 缺口 " + num(h.housingShortageUnits) + " 套",
    town: "城市化 " + pct(n.society.urbanizationRate) + " · 财政余额 " + num(n.fiscal.balance) + " 元",
    factory:
      "第二产业增加值 " +
      num(n.sectors.secondary.valueAdded) +
      " 元 · 能源供应 " +
      pct(n.resources.energySupplyRatio),
    station: "铁路 " + num(t.railNetworkKm) + " 公里 · 货运能力利用 " + pct(t.freightCapacityUtilization),
    school:
      "识字率 " +
      pct(n.education.literacyRate) +
      " · 平均受教育 " +
      n.education.averageYearsOfSchooling.toFixed(1) +
      " 年",
    lab:
      "已掌握 " +
      n.technology.completedTechnologyIds.length +
      " 项技术 · 技术采用率 " +
      pct(n.technology.adoptionRate),
    port:
      "吞吐量 " +
      num(n.resources.infrastructureResources.portThroughputTonnes) +
      " 吨 · 开放度 " +
      pct(n.trade.openness),
  };
}

export function worldAlerts({ nation: n }: GameState) {
  const list: { site: SiteId; title: string }[] = [];
  if (n.resources.foodSupplyRatio < 0.95) list.push({ site: "farm", title: "粮食供应不足" });
  if (Math.min(n.resources.energySupplyRatio, n.resources.electricity.electricitySupplyRatio) < 0.95)
    list.push({ site: "factory", title: "能源或电力供应紧张" });
  if (n.transport.freightCapacityUtilization >= 0.95) list.push({ site: "station", title: "货运压力较高" });
  if (n.society.urbanHousing.housingShortageUnits > 0)
    list.push({ site: "village", title: "城镇住房存在缺口" });
  if (n.fiscal.balance < 0) list.push({ site: "town", title: "财政出现赤字" });
  const annual = n.history.annual;
  if (
    annual.length > 1 &&
    annual[annual.length - 1].completedTechnologyCount > annual[annual.length - 2].completedTechnologyCount
  )
    list.push({ site: "lab", title: "上个年度取得技术突破" });
  return list;
}
