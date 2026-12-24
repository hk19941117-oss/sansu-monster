export type UnitId = "kuku" | "gyaku" | "warizan" | "tashizan" | "hikizan" | "tani" | "amari" | "nanju" | "tokei" | "mix" | FutureId;
/** 未来の大陸：これから習う問題（今の単元と同じ考え方で解ける） */
export type FutureId = "kake2" | "waru10" | "shokake" | "showari" | "bunsu" | "oki" | "menseki" | "jikan" | "shotashi" | "mirai";
export type XpKind = "fact" | "division" | "written";
export type Level = 1 | 2 | 3;

/** again は、解説を見たあとに出し直した問題 */
/** conv は単位の組（例 "km-m"）。tani の a は大きい単位の数、b は小さい単位のはした。
 *  gyaku の blank は、□がどちら側か。a×b の形で持つ */
export type Question = { unit: UnitId; a: number; b: number; blank?: "front" | "back"; conv?: string; again?: boolean };
/** pair は、商とあまり、時と分のように、答えの欄が2つあるもの */
export type Answer = { kind: "int"; value: number } | { kind: "pair"; value: number; second: number };

/** 検算できるように、ヒントや解説に出す式は文と別に持つ */
export type Fact = { a: number; op: "×" | "+" | "−" | "÷"; b: number; result: number };
/** plain は、下に式を書かない（答えが見えてしまう時） */
/** label：1つ1つの丸に書く数（「10」なら、10の まとまり） */
export type DotArray = { rows: number; groups: number[]; plain?: boolean; extra?: number; note?: string; label?: string };
/** テープ図：同じ大きさの まとまり（cells）と、のこり（rest）。total は全体の長さの名前 */
export type Tape = { cell: string; n: number; rest?: string; total: string; sub?: string };
/** 筆算の図。done は、一の位から何けた分の答えを見せるか */
export type Column = { a: number; b: number; op: "＋" | "−"; done: number };
export type Hint = { text: string; facts: Fact[]; dots?: DotArray; column?: Column; clock?: { h: number; m: number }; tape?: Tape };

export type Outcome = "first" | "retry" | "hint" | "explained";

/** mode が nigate の時は苦手克服。問題は習熟度から選び、「つづきから」には残さない */
/** adventure の時は冒険。dungeon と floor（1〜5）を持つ */
export type PracticeSetting = { unit: UnitId; level: Level; dans: number[]; count: number; mode?: "nigate" | "adventure" | "tower"; dungeon?: string; floor?: number };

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
  /** 式の上に出す問題文 */
  lead?(q: Question): string;
  /** 式を、答えの欄の前後で分けたもの。欄が1つなら2つ、2つなら3つに分かれる */
  parts(q: Question): string[];
  /** 答えの欄のはば（文字の大きさの何倍か） */
  slot?: number;
  /** 欄ごとの最大のけた数 */
  maxLength?: number[];
  /** まちがい方に合わせて、気づきをうながす一言 */
  notice?(q: Question, given: Answer): string | null;
  /** 答えまで入れた式 */
  full(q: Question): string;
  answer(q: Question): Answer;
  generate(setting: PracticeSetting, rng: () => number): Question[];
  hints(q: Question): Hint[];
  explain(q: Question): Hint;
  /** しゅぎょう（練習）で出す、くわしい解説（前に習ったこと・考え方・たしかめ・この先） */
  detail?(q: Question): Hint;
  /** 未来の大陸：3年のどの学習と、どんな考え方でつながっているか（単元ぜんたい） */
  idea?: string;
  /** その問題がつながる3年の学習（from）と、しくみの一言（why：正解した時に出す） */
  bridge?(q: Question): { from: string; why: string } | null;
}
