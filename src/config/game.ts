// 経験値・成長の目安値。プログラムを変えずに、ここだけで調整する。
export const GAME = {
  xp: {
    // [正解までたどり着いた, 正解と解説を確認した]
    fact: [10, 5],
    division: [15, 8],
    written: [20, 10],
  },
  /** 同じ問題で経験値が入る回数（1日） */
  sameSkillPerDay: 3,
  /** これより短い時間の誤答が続いた時は、考えるように声をかける */
  rushMs: 800,
  rushCount: 3,
  /** 卵がかえるまでの経験値 */
  hatchXp: 50,
  /** 次のレベルに必要な経験値 */
  needForNext: (level: number) => 50 + 5 * (level - 1),
  /** 成長期への進化：レベルと、取り組んだ日数（続けてでなくてよい） */
  growthLevel: 10,
  growthDays: 3,
  /** 学び方の点の出し方（提案書 5章）。0〜100点 */
  ways: {
    /** 精密：初回自力正答率 60%で0点、100%で上限の80点。前半から後半への伸び 5ポイントで0点、25ポイントで100点 */
    sera: { rate0: 0.6, rateTop: 80, gain0: 5, gain100: 25 },
    /** 克服：自分からもどった誤答の割合を7割、後日に自力正解できた割合を3割。誤答がこれより少ない時は計算しない */
    garu: { back: 0.7, later: 0.3, minMiss: 3 },
    /** 探究：5問以上解いた「単元×むずかしさ」の数（1つで0点、6つで満点）を6割、ヒントの後に正解できた割合を4割。ヒントが5回未満なら割合は外す */
    ruka: { each: 5, kinds0: 1, kinds100: 6, kinds: 0.6, hints: 0.4, minHints: 5 },
    /** 1位と2位の差がこれ未満なら、児童が2つから選ぶ */
    close: 5,
    /** どれもこれ未満なら、児童が3つから選ぶ */
    low: 40,
  },
  battle: {
    /** 1回のダメージ */
    hit: 10,
    baseHp: 50,
    hpPerLevel: 10,
    /** 解説を見た問題を、何問あとにもう一度出すか */
    againAfter: 3,
  },
  /** 1問の制限時間（秒）。むずかしさ（1〜3）ごとの長さに、練習ごとの倍率をかける。時間切れはHPが減って次の問題へ */
  time: {
    base: { 1: 30, 2: 20, 3: 15 } as Record<number, number>,
    pace: { kuku: 1, gyaku: 1, nanju: 1.2, tashizan: 1.3, hikizan: 1.3, warizan: 1.3, amari: 1.6, tani: 1.6, tokei: 1.8, mix: 1 } as Record<string, number>,
  },
  /** 冒険：1〜5階のむずかしさ、問題の数、次の階へ進む時に回復するHP、ボスにまぜる苦手な問題の数 */
  adventure: { levels: [1, 1, 2, 2, 3], floorCount: 5, bossCount: 15, heal: 20, bossWeak: 5 },
  /** 無限タワー：はじめの制限時間（秒）、1階ごとに短くする秒、いちばん短い秒、用意しておく問題の数 */
  tower: { startSec: 20, perFloorSec: 0.3, minSec: 5, length: 400 },
  /** 苦手克服で、1回に出す問題の数（多くても） */
  weakMax: 10,
  /** 仲良し度：答えている時間だけを数える。1日の上限（分）と、レベルごとに必要な合計（分） */
  bond: { perDayMin: 20, oldPerQuestionSec: 8, levels: [0, 10, 30, 60, 100, 150, 210, 280, 360, 450] },
  /** やりすぎ防止：続けてこの分数練習したら、この分数休む */
  rest: { playMin: 20, breakMin: 5 },
  questionCounts: [5, 10, 20, 30, 50],
} as const;
