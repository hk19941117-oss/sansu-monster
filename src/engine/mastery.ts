import type { Outcome, Question, UnitId } from "./types";

/** 習熟度。・まだ　△練習中　○習得済み　↻要復習 */
export type MasteryState = "none" | "practice" | "mastered" | "review";
export const MARK: Record<MasteryState, string> = { none: "・", practice: "△", mastered: "○", review: "↻" };

type Rec = { at: string; day: string; unit: UnitId; skill: string; level: number; question: Question; outcome: Outcome };
export type Mastery = {
  skill: string;
  unit: UnitId;
  state: MasteryState;
  /** 最後に出た問題と、その時のむずかしさ（練習に使う） */
  last: Question;
  level: number;
  /** 復習する日（習得済みの時）。YYYY-MM-DD */
  due: string | null;
  tries: number;
  selfRight: number;
  history: { day: string; outcome: Outcome }[];
};

/** 復習の間かく（日）。自力正解のたびに次へ、まちがえたら1日にもどる */
export const REVIEW_DAYS = [1, 3, 7, 14, 30];
const addDays = (day: string, n: number) => {
  const d = new Date(`${day}T12:00:00`);
  d.setDate(d.getDate() + n);
  const z = (x: number) => String(x).padStart(2, "0");
  return `${d.getFullYear()}-${z(d.getMonth() + 1)}-${z(d.getDate())}`;
};

/**
 * 1つの型（九九は1問）の習熟度。
 * 習得済み：別々の2日以上で自力正解し、いちばん新しい解答も自力正解。1問ずつでない型は、直近6問中5問以上の自力正解も必要。
 * 要復習：習得済みになった後でまちがえた、または復習日を過ぎた。
 */
export function masteryOne(xs: Rec[], today: string, single: boolean): Mastery {
  const h = [...xs].sort((a, b) => (a.at < b.at ? -1 : 1));
  let ever = false;
  let step = 0;
  let due = null as string | null;
  const selfDays = new Set<string>();
  let state = "practice" as MasteryState;
  h.forEach((a, i) => {
    const self = a.outcome === "first";
    if (self) {
      selfDays.add(a.day);
      // 同じ日に何回正解しても、間かくは1つだけ進む
      if (i === 0 || h[i - 1].day !== a.day || h[i - 1].outcome !== "first") step = Math.min(step + 1, REVIEW_DAYS.length);
      due = addDays(a.day, REVIEW_DAYS[step - 1]);
    } else {
      step = 0;
      due = addDays(a.day, 1);
    }
    const recent = h.slice(Math.max(0, i - 5), i + 1);
    // 型の時は、直近6問のうちまちがいが1問まで（6問に足りない時も同じ）
    const ok = self && selfDays.size >= 2 && (single || recent.filter((r) => r.outcome !== "first").length <= 1);
    if (ok) {
      ever = true;
      state = "mastered";
    } else state = ever && !self ? "review" : ever ? "mastered" : "practice";
  });
  if (state === "mastered" && due && today > due) state = "review";
  const last = h.at(-1)!;
  return {
    skill: last.skill,
    unit: last.unit,
    state,
    last: last.question,
    level: last.level,
    due: ever ? due : null,
    tries: h.length,
    selfRight: h.filter((a) => a.outcome === "first").length,
    history: h.map((a) => ({ day: a.day, outcome: a.outcome })),
  };
}

/** すべての型の習熟度。九九・逆九九・わり算は1問ずつ、ほかは型ごと */
export function masteryOf(recs: Rec[], today: string): Map<string, Mastery> {
  const by = new Map<string, Rec[]>();
  for (const a of recs) by.set(a.skill, [...(by.get(a.skill) ?? []), a]);
  const out = new Map<string, Mastery>();
  for (const [skill, xs] of by) out.set(skill, masteryOne(xs, today, /^(kuku|gyaku|warizan|nanju):/.test(skill)));
  return out;
}

/** 苦手克服で出す型。要復習を先に（復習日が古い順）、次に練習中で、まちがえたことがあるもの */
export function weakOf(m: Map<string, Mastery>, max: number): Mastery[] {
  const xs = [...m.values()];
  const review = xs.filter((x) => x.state === "review").sort((a, b) => (a.due ?? "").localeCompare(b.due ?? ""));
  const practice = xs
    .filter((x) => x.state === "practice" && x.history.some((h) => h.outcome !== "first"))
    .sort((a, b) => (b.history.at(-1)!.day + (b.history.at(-1)!.outcome !== "first" ? "1" : "0")).localeCompare(a.history.at(-1)!.day + (a.history.at(-1)!.outcome !== "first" ? "1" : "0")));
  return [...review, ...practice].slice(0, max);
}
