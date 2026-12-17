import type { PracticeSetting, Question, UnitModule } from "../types";
import { range, rounds } from "./pick";

const quo = ({ a, b }: Question) => Math.floor(a / b);
const rem = ({ a, b }: Question) => a % b;
/** あまりを出すひき算（a − b×商）で、くり下がりがあるか */
const borrows = (q: Question) => q.a % 10 < (q.b * quo(q)) % 10;

function generate(s: PracticeSetting, rng: () => number): Question[] {
  const all = range(s.level === 2 ? 6 : 2, s.level === 1 ? 5 : 9).flatMap((b) => range(2, 9).flatMap((x) => range(1, b - 1).map((r): Question => ({ unit: "amari", a: b * x + r, b }))));
  return rounds(all.filter((q) => borrows(q) === (s.level === 3)), s.count, rng);
}
const full = (q: Question) => `${q.a}÷${q.b}＝${quo(q)}あまり${rem(q)}`;

export const amari: UnitModule = {
  id: "amari",
  grade: 3,
  name: "あまりの{}ある{}わり算",
  xpKind: "division",
  levels: ["2〜5でわる", "6〜9でわる", "くり下がりあり"],
  dans: false,
  timed: () => false,
  slot: 1.35,
  maxLength: [1, 1],
  skillOf: (q) => `amari:d${q.b}${borrows(q) ? ":borrow" : ""}`,
  itemOf: ({ a, b }) => `amari:${a}d${b}`,
  parts: ({ a, b }) => [`${a}÷${b}＝`, "あまり", ""],
  full,
  answer: (q) => ({ kind: "pair", value: quo(q), second: rem(q) }),
  // あまりがわる数以上の時は、もう1つ分けられることに気づかせる
  notice: (q, g) => (g.kind === "pair" && g.second >= q.b ? `あまりが、わる数の${q.b}より小さくなっているかな？` : null),
  generate,
  hints: (q) => {
    const { a, b } = q;
    const x = quo(q);
    return [
      { text: `${b}の{段|だん}で、${a}をこえない、いちばん大きい答えをさがそう。`, facts: [] },
      { text: `${b}×${x}＝${b * x}、${b}×${x + 1}＝${b * (x + 1)}だね。${a}をこえないのは、どちらかな？`, facts: [] },
      { text: `${b}×${x}＝${b * x}だから、あまりは${a}−${b * x}でもとめられるよ。`, facts: [] },
    ];
  },
  explain: (q) => {
    const { a, b } = q;
    const x = quo(q);
    return {
      text: `${b}×${x}＝${b * x}、${a}−${b * x}＝${rem(q)}だね。\nたしかめは、${b}×${x}＋${rem(q)}＝${a}。`,
      facts: [],
      dots: { rows: b, groups: [x], extra: rem(q) },
    };
  },
};
