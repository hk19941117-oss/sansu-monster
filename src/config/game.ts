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
  growthLevel: 10,
  battle: {
    /** 1回のダメージ */
    hit: 10,
    baseHp: 50,
    hpPerLevel: 10,
    /** 解説を見た問題を、何問あとにもう一度出すか */
    againAfter: 3,
  },
  /** やりすぎ防止：続けてこの分数練習したら、この分数休む */
  rest: { playMin: 20, breakMin: 5 },
  questionCounts: [5, 10, 20, 30, 50],
} as const;
