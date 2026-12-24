import { GAME } from "../config/game";
import type { Outcome, XpKind } from "./types";

/** growth（成長期）は経験値だけでは決まらず、進化の記録で決まる */
export type Stage = "egg" | "baby" | "growth" | "legend";
export type Growth = { stage: "egg" | "baby"; level: number; into: number; need: number };

/** 経験値の合計だけから、段階とレベルを決める。同じ記録なら必ず同じ結果になる */
export function growthOf(totalXp: number): Growth {
  if (totalXp < GAME.hatchXp) return { stage: "egg", level: 0, into: totalXp, need: GAME.hatchXp };
  let rest = totalXp - GAME.hatchXp;
  let level = 1;
  while (rest >= GAME.needForNext(level)) rest -= GAME.needForNext(level++);
  return { stage: "baby", level, into: rest, need: GAME.needForNext(level) };
}

/** 仲間のレベル：いっしょに たたかって ためた経験値の合計から。Lv1 から はじまり、自分のモンスターと同じ ふえ方 */
export function friendGrowthOf(totalXp: number): { level: number; into: number; need: number } {
  let rest = Math.max(0, totalXp);
  let level = 1;
  while (rest >= GAME.needForNext(level)) rest -= GAME.needForNext(level++);
  return { level, into: rest, need: GAME.needForNext(level) };
}

/** again：解説を見て一度点が入った問題。合わせても、1回で正解した時と同じ点にする */
export function xpFor(kind: XpKind, outcome: Outcome, sameSkillToday: number, rushed: boolean, again = false): number {
  if (rushed || sameSkillToday >= GAME.sameSkillPerDay) return 0;
  const [full, seen] = GAME.xp[kind];
  if (again) return outcome === "explained" ? 0 : full - seen;
  return outcome === "explained" ? seen : full;
}

export function outcomeOf(p: { tries: number; hintSteps: number; explained: boolean }): Outcome {
  if (p.explained) return "explained";
  if (p.hintSteps > 0) return "hint";
  return p.tries > 1 ? "retry" : "first";
}

/** 端末の時計での日付（例 2026-12-17） */
export function localDay(d: Date): string {
  const z = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())}`;
}
