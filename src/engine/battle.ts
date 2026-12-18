import { GAME } from "../config/game";
import type { Outcome } from "./types";

export type BattleState = { enemyHp: number; enemyMax: number; myHp: number; myMax: number; end: "win" | "rest" | null; angry: boolean };

/** レベルが上がると、自分のHPも少しずつ増える */
export const maxHpOf = (level: number) => GAME.battle.baseHp + GAME.battle.hpPerLevel * level;

/**
 * 解答記録だけから、バトルの様子を決める。閉じて開き直しても同じ場面に戻る。
 * ・自力、考え直し、ヒントのどれで正解しても、相手に同じダメージ。
 * ・自分のHPは解説を見た時（時間切れも）に減り、出し直した問題が解けると戻る。
 * ・start：冒険で、前の階から持ちこしたHP。boss：相手のHPが半分を切ると怒り、解説を見た時のダメージが2倍（戻るのは1回分）
 */
export function battleOf(target: number, myMax: number, done: { outcome: Outcome; again: boolean }[], opt: { start?: number; boss?: boolean } = {}): BattleState {
  const { hit } = GAME.battle;
  const enemyMax = target * hit;
  // done は出た順に並んでいること（怒っていたかどうかを、その時の相手のHPで決める）
  let solved = 0;
  let cost = 0;
  let back = 0;
  for (const a of done) {
    const angry = !!opt.boss && (target - solved) * hit <= enemyMax / 2;
    if (a.outcome === "explained") cost += angry ? 2 : 1;
    else {
      solved++;
      // 解説のあとに出し直した問題が解けたら、1回分もどる
      if (a.again) back++;
    }
  }
  const lost = Math.max(0, cost - back);
  const enemyHp = Math.max(0, target - solved) * hit;
  const myHp = Math.max(0, Math.min(myMax, opt.start ?? myMax) - lost * hit);
  return { enemyHp, enemyMax, myHp, myMax, end: enemyHp === 0 ? "win" : myHp === 0 ? "rest" : null, angry: !!opt.boss && enemyHp <= enemyMax / 2 && enemyHp > 0 };
}
