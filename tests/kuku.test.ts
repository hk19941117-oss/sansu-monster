import { describe, expect, it } from "vitest";
import { isCorrect, parseInt10 } from "../src/engine/judge";
import type { Fact, Hint, PracticeSetting } from "../src/engine/types";
import { DANS, kuku, pool, SPECIAL } from "../src/engine/units/kuku";

const all81 = DANS.flatMap(pool);
const special = pool(SPECIAL);
const calc = (f: Fact) => (f.op === "×" ? f.a * f.b : f.a + f.b);
/** 文の中に書かれた式も読み取って検算する */
function checkText(t: string) {
  for (const m of t.matchAll(/(\d+)([×＋])(\d+)(?:は|＝)(\d+)/g)) {
    const r = m[2] === "×" ? +m[1] * +m[3] : +m[1] + +m[3];
    expect(+m[4], t).toBe(r);
  }
}
function check(h: Hint, a: number, b: number) {
  h.facts.forEach((f) => expect(f.result, h.text).toBe(calc(f)));
  checkText(h.text);
  if (h.dots) expect(h.dots.rows * h.dots.groups.reduce((x, y) => x + y, 0), h.text).toBe(a * b);
}

describe("九九の出題と正誤判定", () => {
  it("81問と、0・10のかけ算が重なりなくそろう", () => {
    expect(new Set(all81.map(kuku.skillOf)).size).toBe(81);
    expect(new Set(special.map(kuku.skillOf)).size).toBe(special.length);
    expect(special.length).toBe(40);
  });
  it("全問で、0〜100のうち正しい答えだけを正解にする", () => {
    for (const q of [...all81, ...special])
      for (let n = 0; n <= 100; n++) expect(isCorrect(kuku.answer(q), { kind: "int", value: n })).toBe(n === q.a * q.b);
  });
  it("空や数字でない入力は、誤答として数えない", () => {
    expect(parseInt10("")).toBeNull();
    expect(parseInt10("5a")).toBeNull();
    expect(parseInt10("５６")).toEqual({ kind: "int", value: 56 });
    expect(parseInt10("056")).toEqual({ kind: "int", value: 56 });
  });
});

describe("ヒントと解説", () => {
  it("全121問で3段階あり、式と図が正しい", () => {
    for (const q of [...all81, ...special]) {
      const hs = kuku.hints(q);
      expect(hs.length).toBe(3);
      hs.forEach((h) => check(h, q.a, q.b));
      const e = kuku.explain(q);
      check(e, q.a, q.b);
      expect(e.text).toContain(`${q.a}×${q.b}＝${q.a * q.b}`);
    }
  });
  it("ヒントは、その問題の式と答えをそのまま見せない", () => {
    for (const q of [...all81, ...special]) kuku.hints(q).forEach((h) => expect(h.text).not.toMatch(new RegExp(`(^|\\D)${q.a}×${q.b}[＝は]${q.a * q.b}(\\D|$)`)));
  });
  it("仕様書の例：7×8の最初のヒント", () => {
    expect(kuku.hints({ unit: "kuku", a: 7, b: 8 })[0].text).toBe("7×7は49だね。そこに7をもう1つたすと、どうなるかな？");
  });
});

describe("出題の並び", () => {
  let seed = 1;
  const rng = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
  const gen = (s: Partial<PracticeSetting>) => kuku.generate({ unit: "kuku", level: 1, dans: [7], count: 10, ...s }, rng);
  it("選んだ段だけから、決めた数を出し、同じ問題を続けない", () => {
    for (let t = 0; t < 300; t++)
      for (const s of [{ count: 50 }, { level: 2 as const, dans: [2, 5, 0], count: 50 }, { level: 3 as const, count: 50 }]) {
        const qs = gen(s);
        expect(qs.length).toBe(50);
        qs.forEach((q, i) => i && expect(kuku.skillOf(q)).not.toBe(kuku.skillOf(qs[i - 1])));
        if (s.level !== 3) {
          const ok = new Set((s.dans ?? [7]).flatMap(pool).map(kuku.skillOf));
          qs.forEach((q) => expect(ok.has(kuku.skillOf(q))).toBe(true));
        }
      }
  });
  it("1つの段なら、最初の9問で9問すべてが1回ずつ出る", () => {
    expect(new Set(gen({ count: 10 }).slice(0, 9).map(kuku.skillOf)).size).toBe(9);
  });
});
