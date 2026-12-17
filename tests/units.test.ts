import { describe, expect, it } from "vitest";
import type { Hint, Level, Question, UnitId } from "../src/engine/types";
import { UNITS } from "../src/engine/units";
import { carries } from "../src/engine/units/written";

let seed = 7;
const rng = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
const gen = (unit: UnitId, level: Level, count = 50) => UNITS[unit].generate({ unit, level, dans: [], count }, rng);
const many = (unit: UnitId, level: Level) => Array.from({ length: 60 }, () => gen(unit, level)).flat();

const run = (e: string) => {
  const [first, ...rest] = e.match(/[×÷＋−]?\d+/g)!;
  return rest.reduce((n, t) => (t[0] === "×" ? n * +t.slice(1) : t[0] === "÷" ? n / +t.slice(1) : t[0] === "＋" ? n + +t.slice(1) : n - +t.slice(1)), +first);
};
/** 文に書かれた「式＝数」を全部検算する */
function checkText(h: Hint) {
  for (const m of h.text.matchAll(/(\d+(?:[×÷＋−]\d+)+)(?:は|＝)(\d+)/g)) expect(run(m[1]), h.text).toBe(+m[2]);
  for (const f of h.facts) expect(run(`${f.a}${f.op.replace("+", "＋")}${f.b}`), h.text).toBe(f.result);
}
const value = (q: Question) => UNITS[q.unit].answer(q).value;
const truth = (q: Question) => (q.unit === "gyaku" ? (q.blank === "front" ? q.a : q.b) : q.unit === "warizan" ? q.a / q.b : q.unit === "tashizan" ? q.a + q.b : q.a - q.b);

const NEW: UnitId[] = ["gyaku", "warizan", "tashizan", "hikizan"];
describe.each(NEW)("%s", (unit) => {
  it.each([1, 2, 3] as Level[])("難しさ%i：答え・式・ヒント・解説が正しい", (level) => {
    const u = UNITS[unit];
    for (const q of many(unit, level)) {
      const v = value(q);
      expect(Number.isInteger(v) && v >= 0 && v <= 9999).toBe(true);
      expect(v).toBe(truth(q));
      expect(run(u.full(q).split("＝")[0])).toBe(+u.full(q).split("＝")[1]);
      const hs = u.hints(q);
      expect(hs.length).toBe(3);
      for (const h of hs) {
        checkText(h);
        expect(h.text).not.toContain(u.full(q));
        expect(h.text).not.toMatch(/undefined|NaN|-/);
        if (h.dots) expect(h.dots.plain).toBe(true);
      }
      const e = u.explain(q);
      checkText(e);
      expect(e.text).not.toMatch(/undefined|NaN|-/);
      expect(e.text).toContain(String(v));
    }
  });
  it("同じ問題を続けて出さない", () => {
    for (const level of [1, 2, 3] as Level[]) for (let t = 0; t < 40; t++) gen(unit, level).forEach((q, i, a) => i && expect(UNITS[unit].itemOf(q)).not.toBe(UNITS[unit].itemOf(a[i - 1])));
  });
});

describe("3年生の範囲", () => {
  it("わり算：九九1回、0と1、商が2けた（どの位もわり切れる）", () => {
    for (const q of many("warizan", 1)) expect(q.b >= 2 && q.b <= 9 && value(q) >= 2 && value(q) <= 9).toBe(true);
    const two = many("warizan", 2);
    expect(two.some((q) => q.a === 0) && two.some((q) => q.b === 1)).toBe(true);
    expect(two.every((q) => q.b !== 0 && value(q) <= 9)).toBe(true);
    for (const q of many("warizan", 3)) expect(value(q) >= 10 && Math.floor(q.a / 10) % q.b === 0 && (q.a % 10) % q.b === 0).toBe(true);
  });
  it.each(["tashizan", "hikizan"] as const)("%s：くり上がり・くり下がりの回数が、難しさに合う", (unit) => {
    const n = (q: Question) => carries(q.a, q.b, unit === "tashizan" ? "＋" : "−");
    expect(many(unit, 1).every((q) => n(q) === 0)).toBe(true);
    expect(many(unit, 2).every((q) => n(q) === 1)).toBe(true);
    expect(many(unit, 3).every((q) => n(q) >= 2)).toBe(true);
  });
  it("ひき算のむずかしい問題には、0をまたぐ問題も出る", () => {
    expect(many("hikizan", 3).some((q) => Math.floor(q.a / 10) % 10 === 0 && q.a % 10 < q.b % 10)).toBe(true);
  });
  it("筆算の説明の例（0をまたぐくり下がり）", () => {
    const t = UNITS.hikizan.explain({ unit: "hikizan", a: 302, b: 165 }).text.replace(/\{([^|]+)\|[^}]+\}/g, "$1");
    expect(t).toBe("一の位 12−5＝7、十の位 9−6＝3、百の位 2−1＝1。だから、302−165＝137だよ。");
  });
});
