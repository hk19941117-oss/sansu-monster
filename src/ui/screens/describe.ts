import { SPECIAL } from "../../engine/units/kuku";
import type { PracticeSetting } from "../../engine/types";

export const danName = (d: number) => (d === SPECIAL ? "0と10のかけ算" : `${d}の{段|だん}`);
export function describe(s: PracticeSetting): string {
  const what = s.level === 3 ? "九九ぜんぶ" : s.level === 1 ? danName(s.dans[0]) : s.dans.map((d) => (d === SPECIAL ? "0と10" : d)).join("・") + "の{段|だん}";
  return `${what}　${s.count}{問|もん}`;
}
