import type { Hint, PracticeSetting, Question, UnitModule } from "../types";
import { range, rounds } from "./pick";

/** わかっている数 k と、□に入る数 x。□が前でも後ろでも、k の段で考えられる */
const known = (q: Question) => (q.blank === "front" ? { k: q.b, x: q.a } : { k: q.a, x: q.b });

function generate(s: PracticeSetting, rng: () => number): Question[] {
  const make = (blank: "front" | "back", from: number) => range(from, 9).flatMap((a) => range(from, 9).map((b): Question => ({ unit: "gyaku", a, b, blank })));
  return rounds(s.level === 1 ? make("back", 2) : s.level === 2 ? make("front", 2) : [...make("back", 1), ...make("front", 1)], s.count, rng);
}

function hints(q: Question): Hint[] {
  const { k, x } = known(q);
  const c = k * x;
  return [
    q.blank === "front"
      ? { text: `□×${k}は、${k}×□と同じ答えだよ。${k}の{段|だん}で考えてみよう。`, facts: [] }
      : { text: `${k}の{段|だん}を思い出そう。答えが${c}になるのは、${k}にいくつをかけた時かな？`, facts: [] },
    { text: `${c}この丸を、たてに${k}こずつならべたよ。何{列|れつ}あるかな？`, facts: [], dots: { rows: k, groups: [x], plain: true } },
    x === 1
      ? { text: "1をかけると、答えはもとの数と同じになるよ。", facts: [] }
      : { text: `${k}×${x - 1}＝${k * (x - 1)}だね。そこに${k}をもう1つたすと、${c}になるよ。`, facts: [{ a: k, op: "×", b: x - 1, result: k * (x - 1) }] },
  ];
}

export const gyaku: UnitModule = {
  id: "gyaku",
  grade: 3,
  name: "{逆|ぎゃく}九九",
  xpKind: "fact",
  levels: ["後ろが□", "前が□", "まぜる"],
  dans: false,
  timed: () => true,
  skillOf: (q) => `gyaku:${q.blank}:${q.a}x${q.b}`,
  itemOf: (q) => `gyaku:${q.blank}:${q.a}x${q.b}`,
  parts: (q) => (q.blank === "front" ? ["", `×${q.b}＝${q.a * q.b}`] : [`${q.a}×`, `＝${q.a * q.b}`]),
  full: (q) => `${q.a}×${q.b}＝${q.a * q.b}`,
  answer: (q) => ({ kind: "int", value: known(q).x }),
  generate,
  hints,
  explain: (q) => {
    const { k, x } = known(q);
    return { text: `${q.a}×${q.b}＝${k * x}だから、□は${x}だよ。`, facts: [{ a: q.a, op: "×", b: q.b, result: k * x }], dots: { rows: k, groups: [x] } };
  },
};
