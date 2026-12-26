import { GAME } from "../config/game";
import { effOf, type Eff, type ElementId } from "../monsters/elements";
import type { Outcome, UnitId } from "./types";

/** 冒険の手持ち（1体目が 自分のモンスター）。me：自分のモンスター（しゅぎょうの こうげき・まもりが きく） */
export type Member = { id: string; level: number; element: ElementId; max: number; me?: boolean };
export type Foe = { level: number; element: ElementId };
export type TeamHp = { id: string; hp: number; max: number };

/**
 * last：さいごの答えで あたえたダメージ。waza：さいごの答えで わざが出たか。gauge：わざゲージ（0〜GAME.train.gauge）
 * 冒険（手持ちあり）だけ：team・active（いま たたかっている手持ち）、foeLast（さいごの ターンに 相手から うけた ダメージ）、
 * fell（さいごの ターンに たおれた手持ち）、eff（さいごの こうげきの 相性）、next（次の ターンに 相手から うける ダメージ）
 */
export type BattleState = {
  enemyHp: number;
  enemyMax: number;
  myHp: number;
  myMax: number;
  end: "win" | "rest" | null;
  angry: boolean;
  last: number;
  waza: boolean;
  streak: number;
  gauge: number;
  team?: TeamHp[];
  active?: number;
  foeLast?: number;
  fell?: number | null;
  eff?: Eff;
  next?: { normal: number; missed: number };
  /** 時間で区切る ターン：いまの ターンで 正解した数（ためた ちから）、さいごの ターンの 正解の数、いまの ターンで わざが きまっているか */
  turnHits?: number;
  lastHits?: number;
  armed?: boolean;
};

/** 冒険：レベルの こうげきの 倍率 */
export const atkOfLevel = (level: number) => 1 + GAME.team.atkStep * (Math.max(1, level) - 1);
/** わざゲージの 満タンの数（冒険の ターン制は 1ターンに たくさん 答えるので 多め） */
export const gaugeNeedOf = (timed: boolean): number => (timed ? GAME.team.gauge : GAME.train.gauge);

/** 冒険：相手の HP（同じレベルで、ふつうは10回・ボスは30回 正解すると たおせる） */
export const foeMaxOf = (foe: Foe, boss = false, trueBoss = false) => Math.round(GAME.battle.hit * atkOfLevel(foe.level) * (trueBoss ? GAME.team.trueTurns : boss ? GAME.team.bossTurns : GAME.team.turns));
/** 冒険：相手の こうげき（1ターン） */
export const foeAtkOf = (foe: Foe) => maxHpOf(foe.level) * GAME.team.foeHit;
/** 相性の倍率 */
export const effMul = (e: Eff) => (e === "good" ? GAME.team.strong : e === "bad" ? GAME.team.weak : 1);

/** わざの倍率：その単元の わざを おぼえていれば その強さ、まだなら「ひっさつ たいあたり」 */
export const wazaMulOf = (waza: Partial<Record<UnitId, number>> | undefined, unit: UnitId | undefined) => (unit && waza?.[unit]) || GAME.train.basic;

/** レベルが上がると、自分のHPも少しずつ増える */
export const maxHpOf = (level: number) => GAME.battle.baseHp + GAME.battle.hpPerLevel * level;

/** ダンジョンの強さ（★）。rank 0 が1周目。受けるダメージの倍率と、制限時間の倍率 */
export const powerOf = (rank = 0) => Math.min(GAME.rank.maxPower, 1 + GAME.rank.powerStep * rank);
export const timeOf = (rank = 0) => Math.max(GAME.rank.minTime, 1 - GAME.rank.timeStep * rank);
/** 記録されたバトルから、計算に使う条件を取り出す */
export const optsOf = (s: { myStart?: number; boss?: boolean; rank?: number; atk?: number; def?: number; waza?: Partial<Record<UnitId, number>>; team?: Member[]; foe?: Foe; teamDmg?: Record<string, number>; trueBoss?: boolean; turns?: number }) => ({
  start: s.myStart,
  boss: s.boss,
  power: powerOf(s.rank),
  atk: s.atk,
  def: s.def,
  waza: s.waza,
  team: s.team,
  foe: s.foe,
  teamDmg: s.teamDmg,
  trueBoss: s.trueBoss,
  turns: s.team ? (s.turns ?? 0) : undefined,
});
type Opt = ReturnType<typeof optsOf> | { start?: number; boss?: boolean; power?: number; atk?: number; def?: number; waza?: Partial<Record<UnitId, number>>; team?: Member[]; foe?: Foe; teamDmg?: Record<string, number>; trueBoss?: boolean; turns?: number };
/** turn：時間で区切る ターンの 番号（0から） */
type Done = { outcome: Outcome; again: boolean; inputs?: number[]; unit?: UnitId; waza?: boolean; turn?: number };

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
  done: Done[],
  opt: Opt = {},
): BattleState {
  if (opt.team?.length && opt.foe) return opt.turns !== undefined ? timedBattleOf(done, { ...opt, team: opt.team, foe: opt.foe }, opt.turns) : teamBattleOf(done, { ...opt, team: opt.team, foe: opt.foe });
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

/**
 * 冒険のバトル（ターン制・手持ち3体）。1問が1ターン。
 * ・正解すると こうげき（レベル・しゅぎょう・わざ・相性で ダメージが かわる）。まちがえても、考え直して正解すれば こうげきできる。
 * ・相手は 毎ターン こうげきしてくる。まちがえた ターン（解説・時間切れも）は、すきが できて こうげきが 強くなる。
 *   相手の こうげきは、その ターンに こちらが こうげきする前の 相手の ようすで きまる（まちがえた時に 先に 見せても 同じ数になる）。
 * ・手持ちの HPが 0になると、次の手持ちが 出る。みんな 0になると 入口にもどる。
 */
function teamBattleOf(done: Done[], opt: Opt & { team: Member[]; foe: Foe }): BattleState {
  const t = GAME.team;
  const { hit } = GAME.battle;
  const enemyMax = foeMaxOf(opt.foe, !!opt.boss, !!opt.trueBoss);
  const hp = opt.team.map((m) => Math.max(0, m.max - (opt.teamDmg?.[m.id] ?? 0)));
  // HPが のこっていない手持ちは、はじめから たおれている（みんな 0なら 1体目を 1で）
  if (hp.every((h) => h <= 0)) hp[0] = 1;
  let active = hp.findIndex((h) => h > 0);
  let dealt = 0;
  let streak = 0;
  let last = 0;
  let waza = false;
  let gauge = 0;
  let foeLast = 0;
  let fell: number | null = null;
  let eff: Eff = null;
  const need = GAME.train.gauge;
  const counter = (i: number, angry: boolean, missed: boolean) => {
    const m = opt.team[i];
    // レベルの差：相手の方が 高いほど 強く、低いほど 弱い
    const gap = Math.min(t.gapMax, Math.max(t.gapMin, opt.foe.level / Math.max(1, m.level)));
    const mul = gap * effMul(effOf(opt.foe.element, m.element)) * (missed ? t.miss : 1) * (angry ? t.angry : 1) * (m.me ? (opt.def ?? 1) : 1);
    return Math.max(1, Math.round(foeAtkOf(opt.foe) * mul));
  };
  for (const a of done) {
    if (active < 0 || dealt >= enemyMax) break;
    const angry = !!opt.boss && enemyMax - dealt <= enemyMax / 2;
    const missed = a.outcome === "explained" || (a.inputs?.length ?? 1) > 1;
    const right = a.outcome !== "explained";
    streak = a.outcome === "first" && !missed ? streak + 1 : 0;
    waza = !!a.waza && right && gauge >= need;
    const mul = waza ? wazaMulOf(opt.waza, a.unit) : 1;
    if (waza) gauge = 0;
    else if (right) gauge = Math.min(need, gauge + 1);
    // こちらの こうげき
    const m = opt.team[active];
    eff = right ? effOf(m.element, opt.foe.element) : null;
    last = right ? Math.round(hit * atkOfLevel(m.level) * (m.me ? (opt.atk ?? 1) : 1) * mul * effMul(eff)) : 0;
    dealt += last;
    // 相手の こうげき（たおしていなければ）
    fell = null;
    foeLast = 0;
    if (dealt < enemyMax) {
      foeLast = counter(active, angry, missed);
      hp[active] = Math.max(0, hp[active] - foeLast);
      if (hp[active] === 0) {
        fell = active;
        active = hp.findIndex((h) => h > 0);
      }
    }
  }
  const enemyHp = Math.max(0, enemyMax - dealt);
  const end = enemyHp === 0 ? "win" : active < 0 ? "rest" : null;
  const cur = active < 0 ? (fell ?? 0) : active;
  const angryNow = !!opt.boss && enemyHp <= enemyMax / 2 && enemyHp > 0;
  const team = opt.team.map((m, i) => ({ id: m.id, hp: hp[i], max: m.max }));
  return {
    enemyHp,
    enemyMax,
    myHp: hp[cur],
    myMax: opt.team[cur].max,
    end,
    angry: angryNow,
    last,
    waza,
    streak,
    gauge,
    team,
    active: cur,
    foeLast,
    fell,
    eff,
    next: active < 0 ? { normal: 0, missed: 0 } : { normal: counter(active, angryNow, false), missed: counter(active, angryNow, true) },
  };
}

/** 冒険のあと：手持ちごとの うけた ダメージ（洞くつで 持ちこす） */
export const teamDmgOf = (s: BattleState): Record<string, number> => Object.fromEntries((s.team ?? []).filter((m) => m.hp < m.max).map((m) => [m.id, m.max - m.hp]));

/** 冒険の ターンの 時間（ミリ秒）。考える 問題ほど 長い */
export const turnMsOf = (unit: UnitId, rankTime = 1) => GAME.team.turnSec * (unit === "mix" || unit === "mirai" ? GAME.team.mixPace : (GAME.time.pace[unit] ?? 1)) * rankTime * 1000;

/** 1ターンの こうげきの 倍率：正解した数 ×（2問目から 1問ごとに +10%） */
export const comboOf = (hits: number) => (hits <= 0 ? 0 : hits * (1 + GAME.team.combo * (hits - 1)));

/**
 * 冒険のバトル（時間で区切る ターン・手持ち3体・相性）。
 * ・1ターンの 時間の あいだに 正解して「ちからを ためる」。ターンが おわると、ためた数に おうじた 1回の こうげき（たくさん 正解するほど 大きい）。
 *   まちがえると 考え直す 時間が かかるだけ（上乗せの ダメージは ない）。
 * ・こちらの こうげきの あと、相手が のこっていれば 相手が 1回 こうげきしてくる（turns：おわった ターンの数）。
 * ・手持ちの HPが 0になると 次の手持ち。みんな 0なら 入口へ。
 */
function timedBattleOf(done: Done[], opt: Opt & { team: Member[]; foe: Foe }, turns: number): BattleState {
  const t = GAME.team;
  const { hit } = GAME.battle;
  const enemyMax = foeMaxOf(opt.foe, !!opt.boss, !!opt.trueBoss);
  const hp = opt.team.map((m) => Math.max(0, m.max - (opt.teamDmg?.[m.id] ?? 0)));
  if (hp.every((h) => h <= 0)) hp[0] = 1;
  let active = hp.findIndex((h) => h > 0);
  let dealt = 0;
  let streak = 0;
  let last = 0;
  let waza = false;
  let gauge = 0;
  let foeLast = 0;
  let fell: number | null = null;
  let eff: Eff = null;
  let lastHits = 0;
  const need = GAME.team.gauge;
  const counter = (i: number, angry: boolean) => {
    const m = opt.team[i];
    const gap = Math.min(t.gapMax, Math.max(t.gapMin, opt.foe.level / Math.max(1, m.level)));
    return Math.max(1, Math.round(foeAtkOf(opt.foe) * gap * effMul(effOf(opt.foe.element, m.element)) * (angry ? t.angry : 1) * (m.me ? (opt.def ?? 1) : 1)));
  };
  // ターンごとに、正解の数と わざを まとめる（わざゲージは 正解ごとに たまる）
  const byTurn = new Map<number, { hits: number; waza: number }>();
  for (const a of done) {
    const turn = a.turn ?? 0;
    const cur = byTurn.get(turn) ?? { hits: 0, waza: 0 };
    const missed = a.outcome === "explained" || (a.inputs?.length ?? 1) > 1;
    const right = a.outcome !== "explained";
    streak = a.outcome === "first" && !missed ? streak + 1 : 0;
    if (a.waza && right && gauge >= need && !cur.waza) {
      cur.waza = wazaMulOf(opt.waza, a.unit);
      gauge = 0;
    } else if (right) gauge = Math.min(need, gauge + 1);
    if (right) cur.hits++;
    byTurn.set(turn, cur);
  }
  for (let turn = 0; turn < turns; turn++) {
    if (active < 0 || dealt >= enemyMax) break;
    const { hits, waza: wz } = byTurn.get(turn) ?? { hits: 0, waza: 0 };
    // こちらの こうげき（ためた数に おうじて 1回）
    const m = opt.team[active];
    eff = hits > 0 ? effOf(m.element, opt.foe.element) : null;
    last = hits > 0 ? Math.round(hit * atkOfLevel(m.level) * (m.me ? (opt.atk ?? 1) : 1) * comboOf(hits) * (wz || 1) * effMul(eff)) : 0;
    waza = wz > 0 && hits > 0;
    lastHits = hits;
    dealt += last;
    // 相手の こうげき
    foeLast = 0;
    fell = null;
    if (dealt < enemyMax) {
      const angry = !!opt.boss && enemyMax - dealt <= enemyMax / 2;
      foeLast = counter(active, angry);
      hp[active] = Math.max(0, hp[active] - foeLast);
      if (hp[active] === 0) {
        fell = active;
        active = hp.findIndex((h) => h > 0);
      }
    }
  }
  const enemyHp = Math.max(0, enemyMax - dealt);
  const end = enemyHp === 0 ? "win" : active < 0 ? "rest" : null;
  const cur = active < 0 ? (fell ?? 0) : active;
  const angryNow = !!opt.boss && enemyHp <= enemyMax / 2 && enemyHp > 0;
  const now = byTurn.get(turns) ?? { hits: 0, waza: 0 };
  return {
    enemyHp,
    enemyMax,
    myHp: hp[cur],
    myMax: opt.team[cur].max,
    end,
    angry: angryNow,
    last,
    waza,
    streak,
    gauge,
    team: opt.team.map((mm, i) => ({ id: mm.id, hp: hp[i], max: mm.max })),
    active: cur,
    foeLast,
    fell,
    eff,
    next: active < 0 ? { normal: 0, missed: 0 } : { normal: counter(active, angryNow), missed: counter(active, angryNow) },
    turnHits: now.hits,
    lastHits,
    armed: now.waza > 0,
  };
}
