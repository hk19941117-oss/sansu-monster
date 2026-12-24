import { GAME } from "../config/game";
import type { Outcome, UnitId } from "./types";

/** last：さいごの答えで あたえたダメージ。waza：さいごの答えで わざが出たか。gauge：わざゲージ（0〜GAME.train.gauge） */
export type BattleState = { enemyHp: number; enemyMax: number; myHp: number; myMax: number; end: "win" | "rest" | null; angry: boolean; last: number; waza: boolean; streak: number; gauge: number };

/** わざの倍率：その単元の わざを おぼえていれば その強さ、まだなら「ひっさつ たいあたり」 */
export const wazaMulOf = (waza: Partial<Record<UnitId, number>> | undefined, unit: UnitId | undefined) => (unit && waza?.[unit]) || GAME.train.basic;

/** レベルが上がると、自分のHPも少しずつ増える */
export const maxHpOf = (level: number) => GAME.battle.baseHp + GAME.battle.hpPerLevel * level;

/** ダンジョンの強さ（★）。rank 0 が1周目。受けるダメージの倍率と、制限時間の倍率 */
export const powerOf = (rank = 0) => Math.min(GAME.rank.maxPower, 1 + GAME.rank.powerStep * rank);
export const timeOf = (rank = 0) => Math.max(GAME.rank.minTime, 1 - GAME.rank.timeStep * rank);
/** 記録されたバトルから、計算に使う条件を取り出す */
export const optsOf = (s: { myStart?: number; boss?: boolean; rank?: number; atk?: number; def?: number; waza?: Partial<Record<UnitId, number>> }) => ({ start: s.myStart, boss: s.boss, power: powerOf(s.rank), atk: s.atk, def: s.def, waza: s.waza });

/**
 * 解答記録だけから、バトルの様子を決める。閉じて開き直しても同じ場面に戻る。
 * ・自力、考え直し、ヒントのどれで正解しても、相手に同じダメージ。
 * ・自分のHPは、まちがえた時（1問につき1回）と、解説を見た時・時間切れの時に減る。正解しても戻らない。
 *   ヒントを見るだけなら減らない（わからない時は、当てずっぽうよりヒント）。
 * ・start：冒険で持ちこしたHP。boss：相手のHPが半分を切ると怒り、ダメージが2倍。power：強いダンジョンでのダメージの倍率
 */
export function battleOf(
  target: number,
  myMax: number,
  done: { outcome: Outcome; again: boolean; inputs?: number[]; unit?: UnitId; waza?: boolean }[],
  opt: { start?: number; boss?: boolean; power?: number; atk?: number; def?: number; waza?: Partial<Record<UnitId, number>> } = {},
): BattleState {
  const { hit } = GAME.battle;
  const enemyMax = target * hit;
  // done は出た順に並んでいること（怒っていたかどうかを、その時の相手のHPで決める）
  let dealt = 0;
  let lost = 0;
  let streak = 0;
  let last = 0;
  let waza = false;
  let gauge = 0;
  const need = GAME.train.gauge;
  for (const a of done) {
    const angry = !!opt.boss && enemyMax - dealt <= enemyMax / 2;
    const missed = a.outcome === "explained" || (a.inputs?.length ?? 1) > 1;
    if (missed) lost += angry ? 2 : 1;
    streak = a.outcome === "first" && !missed ? streak + 1 : 0;
    // わざ：ゲージが満タンの時に ボタンを おして正解すると、大ダメージ。正解するたびに ゲージが1つ たまる（ヒントや考え直しでもOK）
    const right = a.outcome !== "explained";
    waza = !!a.waza && right && gauge >= need;
    const mul = waza ? wazaMulOf(opt.waza, a.unit) : 1;
    if (waza) gauge = 0;
    else if (right) gauge = Math.min(need, gauge + 1);
    last = a.outcome === "explained" ? 0 : Math.round(hit * (opt.atk ?? 1) * mul);
    dealt += last;
  }
  const enemyHp = Math.max(0, enemyMax - dealt);
  const myHp = Math.max(0, Math.min(myMax, opt.start ?? myMax) - Math.round(lost * hit * (opt.power ?? 1) * (opt.def ?? 1)));
  return { enemyHp, enemyMax, myHp, myMax, end: enemyHp === 0 ? "win" : myHp === 0 ? "rest" : null, angry: !!opt.boss && enemyHp <= enemyMax / 2 && enemyHp > 0, last, waza, streak, gauge };
}
