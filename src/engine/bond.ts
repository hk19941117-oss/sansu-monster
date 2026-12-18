import { GAME } from "../config/game";

export type Bond = { minutes: number; level: number; max: number; into: number; need: number };

/**
 * 仲良し度。モンスターといっしょに、問題に答えていた時間から決める。
 * 放っておいた時間は入らない（1問は制限時間まで）。1日に数えるのは上限まで。強さや進化には使わない。
 * activeMs がない古い記録は、1問を決まった秒数として数える。
 */
export function bondOf(recs: { day: string; activeMs?: number }[], g = GAME.bond): Bond {
  const perDay = new Map<string, number>();
  for (const a of recs) perDay.set(a.day, (perDay.get(a.day) ?? 0) + (a.activeMs ?? g.oldPerQuestionSec * 1000));
  const minutes = [...perDay.values()].reduce((s, ms) => s + Math.min(ms / 60000, g.perDayMin), 0);
  const lv = g.levels.filter((m) => minutes >= m).length;
  const now = g.levels[lv - 1], next = g.levels[lv];
  return { minutes: Math.floor(minutes), level: lv, max: g.levels.length, into: next === undefined ? 1 : minutes - now, need: next === undefined ? 1 : next - now };
}
