import { GAME } from "../config/game";
import type { Outcome } from "./types";

export type BattleState = { enemyHp: number; enemyMax: number; myHp: number; myMax: number; end: "win" | "rest" | null };

/** レベルが上がると、自分のHPも少しずつ増える */
export const maxHpOf = (level: number) => GAME.battle.baseHp + GAME.battle.hpPerLevel * level;

/**
 * 解答記録だけから、バトルの様子を決める。閉じて開き直しても同じ場面に戻る。
 * ・自力、考え直し、ヒントのどれで正解しても、相手に同じダメージ。
 * ・自分のHPは解説を見た時に減り、出し直した問題が解けると戻る。
 */
export function battleOf(target: number, myMax: number, done: { outcome: Outcome; again: boolean }[]): BattleState {
  const { hit } = GAME.battle;
  const solved = done.filter((a) => a.outcome !== "explained").length;
  const back = done.filter((a) => a.again && a.outcome !== "explained").length;
  // 解説を見るたびに減るので、バトルはどんな解き方でも必ず終わる
  const open = done.filter((a) => a.outcome === "explained").length - back;
  const enemyHp = Math.max(0, target - solved) * hit;
  const myHp = Math.max(0, myMax - open * hit);
  return { enemyHp, enemyMax: target * hit, myHp, myMax, end: enemyHp === 0 ? "win" : myHp === 0 ? "rest" : null };
}
