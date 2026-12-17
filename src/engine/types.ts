export type UnitId = "kuku";
export type XpKind = "fact" | "division" | "written";
export type Level = 1 | 2 | 3;

/** again は、解説を見たあとに出し直した問題 */
export type Question = { unit: "kuku"; a: number; b: number; again?: boolean };
export type Answer = { kind: "int"; value: number };

/** 検算できるように、ヒントや解説に出す式は文と別に持つ */
export type Fact = { a: number; op: "×" | "+"; b: number; result: number };
export type DotArray = { rows: number; groups: number[] };
export type Hint = { text: string; facts: Fact[]; dots?: DotArray };

export type Outcome = "first" | "retry" | "hint" | "explained";

export type PracticeSetting = { unit: UnitId; level: Level; dans: number[]; count: number };

/** 単元1つ分の部品。他の単元・学年もこの形で追加する */
export interface UnitModule {
  id: UnitId;
  grade: number;
  name: string;
  xpKind: XpKind;
  timed: boolean;
  skillOf(q: Question): string;
  text(q: Question): string;
  answer(q: Question): Answer;
  generate(setting: PracticeSetting, rng: () => number): Question[];
  hints(q: Question): Hint[];
  explain(q: Question): Hint;
}
