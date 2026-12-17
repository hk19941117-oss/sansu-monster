import { GAME } from "../config/game";
import type { Outcome, XpKind } from "./types";

export type Stage = "egg" | "baby";
export type Growth = { stage: Stage; level: number; into: number; need: number };

/** 経験値の合計だけから、段階とレベルを決める。同じ記録なら必ず同じ結果になる */
export function growthOf(totalXp: number): Growth {
  if (totalXp < GAME.hatchXp) return { stage: "egg", level: 0, into: totalXp, need: GAME.hatchXp };
  let rest = totalXp - GAME.hatchXp;
  let level = 1;
  while (rest >= GAME.needForNext(level)) rest -= GAME.needForNext(level++);
  return { stage: "baby", level, into: rest, need: GAME.needForNext(level) };
}

export function xpFor(kind: XpKind, outcome: Outcome, sameSkillToday: number, rushed: boolean): number {
  if (rushed || sameSkillToday >= GAME.sameSkillPerDay) return 0;
  return GAME.xp[kind][outcome === "explained" ? 1 : 0];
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
