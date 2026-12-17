import type { Hint, PracticeSetting, Question, UnitModule } from "../types";
import { range, rounds } from "./pick";

const q = (a: number, b: number): Question => ({ unit: "warizan", a, b });

/** 商が2けた。80÷4、69÷3 のように、どの位もわり切れる問題だけ */
const big = () =>
  range(2, 9).flatMap((b) =>
    range(1, 9)
      .filter((t) => t * b <= 9)
      .flatMap((t) =>
        range(0, 9)
          .filter((o) => o * b <= 9)
          .map((o) => q((t * 10 + o) * b, b)),
      ),
  );

function generate(s: PracticeSetting, rng: () => number): Question[] {
  if (s.level === 3) return rounds(big(), s.count, rng);
  const base = range(2, 9).flatMap((b) => range(2, 9).map((x) => q(b * x, b)));
  if (s.level === 1) return rounds(base, s.count, rng);
  // 0や1のわり算が3問に1問ほど出るようにする
  const special = [...range(1, 9).map((b) => q(0, b)), ...range(2, 9).map((b) => q(b, b)), ...range(2, 9).map((a) => q(a, 1))];
  const n = Math.ceil(s.count / 3);
  const a = rounds(special, n, rng);
  const b = rounds(base, s.count - n, rng);
  return range(0, s.count - 1).map((i) => (i % 3 === 1 ? a.shift() ?? b.shift()! : b.shift() ?? a.shift()!));
}

function hints({ a, b }: Question): Hint[] {
  const x = a / b;
  if (a === 0)
    return [
      { text: `0こを、${b}人で同じ数ずつ分けるよ。`, facts: [] },
      { text: `${b}×□＝0の□は、いくつかな？`, facts: [] },
      { text: "何もないから、1人分も…？", facts: [] },
    ];
  if (b === 1)
    return [
      { text: `${a}こを、1人で分けるよ。`, facts: [] },
      { text: `1×□＝${a}の□は、いくつかな？`, facts: [] },
      { text: "1人で、ぜんぶもらえるね。", facts: [] },
    ];
  if (x === 1)
    return [
      { text: `${a}こを、${b}人で同じ数ずつ分けるよ。`, facts: [] },
      { text: `${b}×□＝${a}の□は、いくつかな？`, facts: [] },
      { text: `${a}こを${b}人で分けると、1人に何こずつかな？`, facts: [], dots: { rows: b, groups: [1], plain: true } },
    ];
  if (x >= 10) {
    const t = Math.floor(a / 10);
    const o = a % 10;
    if (o === 0)
      return [
        { text: `${a}は、10が${t}こだね。`, facts: [] },
        { text: `10が${t}こを、${b}つに分けると、10が何こずつになるかな？`, facts: [] },
        { text: `${t}÷${b}＝${t / b}だから、10が${t / b}こ分だよ。`, facts: [{ a: t, op: "÷", b, result: t / b }] },
      ];
    return [
      { text: `${a}を、${t * 10}と${o}に分けて考えてみよう。`, facts: [] },
      { text: `${t * 10}÷${b}＝${(t * 10) / b}だね。${o}÷${b}は、いくつかな？`, facts: [{ a: t * 10, op: "÷", b, result: (t * 10) / b }] },
      { text: `${t * 10}÷${b}＝${(t * 10) / b}、${o}÷${b}＝${o / b}。合わせると、いくつになるかな？`, facts: [{ a: o, op: "÷", b, result: o / b }] },
    ];
  }
  return [
    { text: `${a}÷${b}の答えは、${b}×□＝${a}の□に入る数だよ。`, facts: [] },
    { text: `${a}この丸を、たてに${b}こずつならべたよ。何{列|れつ}あるかな？`, facts: [], dots: { rows: b, groups: [x], plain: true } },
    { text: `${b}×${x - 1}＝${b * (x - 1)}だね。そこに${b}をもう1つたすと、${a}になるよ。`, facts: [{ a: b, op: "×", b: x - 1, result: b * (x - 1) }] },
  ];
}

export const warizan: UnitModule = {
  id: "warizan",
  grade: 3,
  name: "わり算",
  xpKind: "division",
  levels: ["九九でとける", "0や1も出る", "答えが2けた"],
  dans: false,
  timed: ({ a, b }) => a / b < 10,
  skillOf: ({ a, b }) => `warizan:${a}d${b}`,
  itemOf: ({ a, b }) => `warizan:${a}d${b}`,
  parts: ({ a, b }) => [`${a}÷${b}＝`, ""],
  full: ({ a, b }) => `${a}÷${b}＝${a / b}`,
  answer: ({ a, b }) => ({ kind: "int", value: a / b }),
  generate,
  hints,
  explain: ({ a, b }) => {
    const x = a / b;
    const t = Math.floor(a / 10) * 10;
    const how = x >= 10 && a % 10 ? `${t}÷${b}＝${t / b}、${a % 10}÷${b}＝${(a % 10) / b}を合わせて、${x}だよ。` : "";
    return {
      text: `${how}${b}×${x}＝${a}だから、${a}÷${b}＝${x}だね。`,
      facts: [{ a: b, op: "×", b: x, result: a }, { a, op: "÷", b, result: x }],
      dots: x >= 1 && x < 10 ? { rows: b, groups: [x] } : undefined,
    };
  },
};
