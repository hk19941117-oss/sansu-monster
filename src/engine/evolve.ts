import { GAME } from "../config/game";
import type { Outcome, Question, UnitId } from "./types";
import { UNITS } from "./units";

/** 学び方。セラ＝精密（確かめながら正確に）、ガル＝克服（まちがいにもどる）、ルカ＝探究（はば広く・ヒントを生かす） */
export type Branch = "sera" | "garu" | "ruka";
export const BRANCHES: Branch[] = ["sera", "garu", "ruka"];

/** 判定に使う解答記録の項目 */
export type Rec = { at: string; day: string; unit: UnitId; level: number; question: Question; outcome: Outcome; hintSteps: number; again: boolean; selfSolvedLater: boolean; timedOut?: boolean };

/** 点のもとになった数。児童に見せる理由の文は、すべてここから作る */
export type Facts = {
  questions: number;
  days: number;
  firstRight: number;
  firstHalf: { n: number; right: number };
  secondHalf: { n: number; right: number };
  misses: number;
  backAfterMiss: number;
  missedItems: number;
  laterSolvedItems: number;
  kinds: { unit: UnitId; level: number; n: number }[];
  hintUsed: number;
  hintSolved: number;
};
export type Scores = Record<Branch, number | null>;
export type Judgement = {
  facts: Facts;
  scores: Scores;
  /** auto：自動で決まる。close：上位2つが近いので児童が選ぶ。low：どれも低いので3つから児童が選ぶ */
  mode: "auto" | "close" | "low";
  /** auto の時は1つ、そうでなければ児童が選ぶ候補 */
  choices: Branch[];
  rules: typeof GAME.ways;
};

const clamp = (x: number, lo = 0, hi = 100) => Math.max(lo, Math.min(hi, x));
const round = (x: number) => Math.round(x * 10) / 10;

export function factsOf(recs: Rec[]): Facts {
  const all = [...recs].sort((a, b) => (a.at < b.at ? -1 : 1));
  // 解説のあとに出し直した問題は、同じ1問として数えない
  const xs = all.filter((a) => !a.again);
  const right = (ys: Rec[]) => ys.filter((a) => a.outcome === "first").length;
  const half = Math.floor(xs.length / 2);
  const missed = xs.filter((a) => a.outcome !== "first");
  const item = (a: Rec) => UNITS[a.unit].itemOf(a.question);
  const missedItems = new Map<string, string>();
  for (const a of missed) if (!missedItems.has(item(a))) missedItems.set(item(a), a.day);
  // まちがえた日より後の日に、自分の力で正解できた問題
  const laterSolved = [...missedItems].filter(([it, day]) => all.some((a) => a.day > day && item(a) === it && a.outcome === "first")).length;
  const kinds = new Map<string, { unit: UnitId; level: number; n: number }>();
  for (const a of xs) {
    const k = `${a.unit}:${a.level}`;
    kinds.set(k, { unit: a.unit, level: a.level, n: (kinds.get(k)?.n ?? 0) + 1 });
  }
  const hinted = all.filter((a) => a.hintSteps > 0);
  return {
    questions: xs.length,
    days: new Set(all.map((a) => a.day)).size,
    firstRight: right(xs),
    firstHalf: { n: half, right: right(xs.slice(0, half)) },
    secondHalf: { n: xs.length - half, right: right(xs.slice(half)) },
    misses: missed.filter((a) => !a.timedOut).length,
    backAfterMiss: missed.filter((a) => a.outcome === "retry" || a.outcome === "hint").length,
    missedItems: missedItems.size,
    laterSolvedItems: laterSolved,
    kinds: [...kinds.values()].sort((a, b) => b.n - a.n),
    hintUsed: hinted.length,
    hintSolved: hinted.filter((a) => a.outcome === "hint").length,
  };
}

export function scoresOf(f: Facts, w = GAME.ways): Scores {
  const rate = f.questions ? f.firstRight / f.questions : 0;
  const r1 = f.firstHalf.n ? f.firstHalf.right / f.firstHalf.n : 0;
  const r2 = f.secondHalf.n ? f.secondHalf.right / f.secondHalf.n : 0;
  const gain = (r2 - r1) * 100;
  const sera = Math.max(clamp(((rate - w.sera.rate0) / (1 - w.sera.rate0)) * w.sera.rateTop, 0, w.sera.rateTop), clamp(((gain - w.sera.gain0) / (w.sera.gain100 - w.sera.gain0)) * 100));
  const garu =
    f.misses < w.garu.minMiss ? null : 100 * (w.garu.back * (f.backAfterMiss / f.misses) + w.garu.later * (f.missedItems ? f.laterSolvedItems / f.missedItems : 0));
  const kinds = f.kinds.filter((k) => k.n >= w.ruka.each).length;
  const wide = clamp(((kinds - w.ruka.kinds0) / (w.ruka.kinds100 - w.ruka.kinds0)) * 100);
  const ruka = f.hintUsed < w.ruka.minHints ? wide : w.ruka.kinds * wide + w.ruka.hints * 100 * (f.hintSolved / f.hintUsed);
  return { sera: round(sera), garu: garu === null ? null : round(garu), ruka: round(ruka) };
}

export function judge(recs: Rec[], w = GAME.ways): Judgement {
  const facts = factsOf(recs);
  const scores = scoresOf(facts, w);
  const ranked = BRANCHES.filter((b) => scores[b] !== null).sort((a, b) => scores[b]! - scores[a]! || BRANCHES.indexOf(a) - BRANCHES.indexOf(b));
  const [top, second] = ranked;
  let mode: Judgement["mode"] = "auto";
  let choices = [top];
  if (scores[top]! < w.low) {
    mode = "low";
    choices = [...BRANCHES];
  } else if (second && scores[top]! - scores[second]! < w.close) {
    mode = "close";
    choices = [top, second];
  }
  return { facts, scores, mode, choices, rules: w };
}

/** 成長期へ進化できるか。レベルと、取り組んだ日数で決める */
export const canGrow = (level: number, days: number) => level >= GAME.growthLevel && days >= GAME.growthDays;
