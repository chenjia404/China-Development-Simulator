export const sites = [
  { id: "farm", label: "田野", x: -11, z: -5, section: "agriculture" },
  { id: "village", label: "村庄", x: -10, z: 6, section: "population" },
  { id: "town", label: "县城", x: -2, z: -2, section: "fiscal" },
  { id: "factory", label: "工业区", x: 3, z: -8, section: "industry" },
  { id: "station", label: "车站", x: -2, z: 4, section: "transport" },
  { id: "school", label: "学校", x: 3, z: 8, section: "education" },
  { id: "lab", label: "研究院", x: 5, z: -1, section: "technology" },
  { id: "port", label: "港口", x: 10, z: 5, section: "diplomacy" },
] as const;
export type Site = (typeof sites)[number];
export type SiteId = Site["id"];
export function nearestSite(x: number, z: number) {
  let distance = 4.6;
  let selected: Site | undefined;
  for (const site of sites) {
    const d = Math.hypot(site.x - x, site.z - z);
    if (d < distance) {
      distance = d;
      selected = site;
    }
  }
  return selected;
}
