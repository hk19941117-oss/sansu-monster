import { SPECIAL } from "../../engine/units/kuku";
import { dungeonOf, FLOORS } from "../../engine/adventure";
import type { PracticeSetting } from "../../engine/types";
import { UNITS } from "../../engine/units";

export const LEVEL_NAME = { 1: "やさしい", 2: "ふつう", 3: "むずかしい" } as const;

export const danName = (d: number) => (d === SPECIAL ? "0と10のかけ算" : `${d}の{段|だん}`);
export function describe(s: PracticeSetting): string {
  if (s.mode === "tower") return "{無限|むげん}タワー";
  if (s.mode === "adventure") return `${dungeonOf(s.dungeon ?? "").name}${(s.floor ?? 0) >= FLOORS ? "　ボス" : ""}`;
  if (s.mode === "nigate") return `{苦手|にがて}{克服|こくふく}　${s.count}{問|もん}`;
  if (!UNITS[s.unit].dans) return `${UNITS[s.unit].name}・${LEVEL_NAME[s.level]}　${s.count}{問|もん}`;
  const what = s.level === 3 ? "九九ぜんぶ" : s.level === 1 ? danName(s.dans[0]) : s.dans.map((d) => (d === SPECIAL ? "0と10" : d)).join("・") + "の{段|だん}";
  return `${what}　${s.count}{問|もん}`;
}
