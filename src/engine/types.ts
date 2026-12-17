export type UnitId = "kuku" | "gyaku" | "warizan" | "tashizan" | "hikizan" | "tani";
export type XpKind = "fact" | "division" | "written";
export type Level = 1 | 2 | 3;

/** again は、解説を見たあとに出し直した問題 */
/** conv は単位の組（例 "km-m"）。tani の a は大きい単位の数、b は小さい単位のはした。
 *  gyaku の blank は、□がどちら側か。a×b の形で持つ */
export type Question = { unit: UnitId; a: number; b: number; blank?: "front" | "back"; conv?: string; again?: boolean };
export type Answer = { kind: "int"; value: number };

/** 検算できるように、ヒントや解説に出す式は文と別に持つ */
export type Fact = { a: number; op: "×" | "+" | "−" | "÷"; b: number; result: number };
/** plain は、下に式を書かない（答えが見えてしまう時） */
export type DotArray = { rows: number; groups: number[]; plain?: boolean };
/** 筆算の図。done は、一の位から何けた分の答えを見せるか */
export type Column = { a: number; b: number; op: "＋" | "−"; done: number };
export type Hint = { text: string; facts: Fact[]; dots?: DotArray; column?: Column };

export type Outcome = "first" | "retry" | "hint" | "explained";

export type PracticeSetting = { unit: UnitId; level: Level; dans: number[]; count: number };

/** 単元1つ分の部品。他の単元・学年もこの形で追加する */
export interface UnitModule {
  id: UnitId;
  grade: number;
  name: string;
  xpKind: XpKind;
  /** むずかしさ3段階の説明 */
  levels: [string, string, string];
  /** 段を選べるか */
  dans: boolean;
  /** 中で選べる種類。番号は setting.dans に1から入れる */
  topics?: string[];
  /** 時間を記録するか。筆算には使わない */
  timed(q: Question): boolean;
  /** 習熟度をまとめる単位 */
  skillOf(q: Question): string;
  /** 同じ問題かどうかを見分ける名前 */
  itemOf(q: Question): string;
  /** 式を、答えの欄の前と後ろに分けたもの */
  parts(q: Question): [string, string];
  /** 答えまで入れた式 */
  full(q: Question): string;
  answer(q: Question): Answer;
  generate(setting: PracticeSetting, rng: () => number): Question[];
  hints(q: Question): Hint[];
  explain(q: Question): Hint;
}
