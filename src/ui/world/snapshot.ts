import type { GameState } from "../../simulation";

// 只对可见细节分档，不向引擎写入指标或预测产出。
const tier = (value:number,...steps:number[])=>steps.filter(min=>value>=min).length;

export function sceneSnapshot({nation:n}:GameState) {
  const r=n.resources, a=r.agriculture, t=n.transport, s=n.society;
  const year=n.date.year;
  const share=n.sectors.secondary.valueAdded / Math.max(1,n.economy.realGDP);
  const industry=tier(share,.25,.30,.35,.42,.5);
  const urban=tier(s.urbanizationRate,.14,.22,.33,.46,.58,.7);
  const towers=tier(s.urbanHousing.urbanHousingUnits,1.2e7,2e7,5e7,1e8,2e8,4e8);
  return {
    season: Math.floor(n.date.month%12/3),
    industry, urban, towers,
    lights:tier(s.infrastructurePenetration.electricityPenetration,.03,.12,.25,.4,.55,.7),
    education:tier(n.education.index,20,35,55,75,90),
    modern:year>=1980 && n.technology.index>=40,
    science:tier(n.technology.index,15,40,95,175,270),
    machines:tier(a.mechanizationRate,.3,.46,.6,.72,.8),
    canals:tier(a.irrigatedLandRate,.4,.44,.5),
    harvest:tier(a.grainYieldKgPerHectare,1800,3200,4500,6000),
    rail:tier(t.railNetworkKm,40000,58000,90000,140000,190000),
    roads:tier(t.highwayNetworkKm,200000,500000,1000000,2500000),
    expressway:t.expresswayKm>0,
    electricTrain:year>=1970 && n.technology.index>30,
    fastTrain:year>=2008 && n.technology.index>110 && t.railNetworkKm>100000,
    shipping:tier(r.infrastructureResources.portThroughputTonnes,5e6,2e7,2e8,2e9,2e10,1e11),
    freight:tier(t.freightCapacityUtilization,.65,.85,1),
    power:tier(Math.min(r.energySupplyRatio,r.electricity.electricitySupplyRatio),.45,.8,.95),
    future:year>=2027 && n.futureEra.cleanEnergyTransition>0.2,
  };
}
export type SceneSnapshot = ReturnType<typeof sceneSnapshot>;
