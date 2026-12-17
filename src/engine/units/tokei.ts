import type { Hint, PracticeSetting, Question, UnitModule } from "../types";
import { range, rounds } from "./pick";

// a は、はじめの時こく（0時からの分）。b は動かす分。blank が front なら「前」
const isBefore = (q: Question) => q.blank === "front";
const end = (q: Question) => (isBefore(q) ? q.a - q.b : q.a + q.b);
const h = (t: number) => Math.floor(t / 60);
const m = (t: number) => t % 60;
const say = (t: number) => `${h(t)}時${m(t) ? `${m(t)}分` : ""}`;
const ask = (q: Question) => `${say(q.a)}の${q.b}分${isBefore(q) ? "前" : "後"}`;

/** 午前・午後をまたがない、5分きざみの問題だけにする */
const all = (before: boolean): Question[] =>
  range(1, 11).flatMap((hour) =>
    range(0, 11).flatMap((k) =>
      [10, 15, 20, 25, 30, 40, 50].map((b): Question => ({ unit: "tokei", a: hour * 60 + k * 5, b, ...(before ? { blank: "front" as const } : {}) })),
    ),
  );
const ok = (q: Question) => m(end(q)) !== 0 && h(end(q)) >= 1 && h(end(q)) <= 11 && q.b !== m(q.a);
const POOL = {
  1: [...all(false), ...all(true)].filter((q) => ok(q) && m(q.a) !== 0 && h(end(q)) === h(q.a)),
  2: all(false).filter((q) => ok(q) && h(end(q)) > h(q.a)),
  3: all(true).filter((q) => ok(q) && h(end(q)) < h(q.a)),
};

function hints(q: Question): Hint[] {
  const { a, b } = q;
  const clock = { h: h(a), m: m(a) };
  const t = (...xs: string[]): Hint[] => xs.map((text, i) => ({ text, facts: [], clock: i === 0 ? clock : undefined }));
  if (h(end(q)) === h(a)) {
    const op = isBefore(q) ? "−" : "＋";
    return t(`今は${say(a)}。長いはりは、どちらに動くかな？`, `${h(a)}時のままで、分だけがかわるよ。`, `${m(a)}${op}${b}は、いくつかな？`);
  }
  if (!isBefore(q)) {
    const need = 60 - m(a);
    return t(`${say(a)}から${h(a) + 1}時まで、あと何分かな？`, `${b}分を、${need}分と${b - need}分に分けて考えよう。`, `${need}分たつと、ちょうど${h(a) + 1}時。のこりは${b - need}分だよ。`);
  }
  if (m(a) === 0) return t(`${h(a)}時の1時間前は、${h(a) - 1}時だね。`, `1時間は60分だよ。60−${b}を考えよう。`, `${h(a) - 1}時の、何分になるかな？`);
  return t(`${say(a)}から、${h(a)}時まで何分もどるかな？`, `${b}分を、${m(a)}分と${b - m(a)}分に分けて考えよう。`, `${m(a)}分もどると、ちょうど${h(a)}時。あと${b - m(a)}分もどるよ。`);
}

export const tokei: UnitModule = {
  id: "tokei",
  grade: 3,
  name: "時こく",
  xpKind: "division",
  levels: ["8時10分の{}20分後", "8時40分の{}30分後", "9時10分の{}30分前"],
  dans: false,
  timed: () => false,
  slot: 1.75,
  maxLength: [2, 2],
  skillOf: (q) => `tokei:${isBefore(q) ? "before" : "after"}:${h(end(q)) === h(q.a) ? "same" : "cross"}`,
  itemOf: (q) => `tokei:${q.blank ?? ""}:${q.a}:${q.b}`,
  lead: (q) => `${ask(q)}は？`,
  parts: () => ["", "時", "分"],
  full: (q) => `${ask(q)}は${say(end(q))}`,
  answer: (q) => ({ kind: "pair", value: h(end(q)), second: m(end(q)) }),
  notice: (_q, g) => (g.kind === "pair" && g.second >= 60 ? "60分で、1時間になるよ。" : null),
  generate: (s: PracticeSetting, rng) => rounds(POOL[s.level], s.count, rng),
  hints,
  explain: (q) => {
    const { a, b } = q;
    const e = end(q);
    let how: string;
    if (h(e) === h(a)) how = `${m(a)}${isBefore(q) ? "−" : "＋"}${b}＝${m(e)}`;
    else if (!isBefore(q)) how = `${60 - m(a)}分でちょうど${h(a) + 1}時。のこりは${b - (60 - m(a))}分`;
    else if (m(a) === 0) how = `60−${b}＝${m(e)}`;
    else how = `${m(a)}分もどると${h(a)}時。あと${b - m(a)}分もどる`;
    return { text: `${how}。だから、${say(e)}だよ。`, facts: [], clock: { h: h(e), m: m(e) } };
  },
};
