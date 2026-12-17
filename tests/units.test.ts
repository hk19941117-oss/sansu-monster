import { describe, expect, it } from "vitest";
import type { Hint, Level, Question, UnitId } from "../src/engine/types";
import { encode, fieldsOf, isCorrect, parseAll } from "../src/engine/judge";
import { UNITS } from "../src/engine/units";
import { CONVS } from "../src/engine/units/tani";
import { carries, mental } from "../src/engine/units/written";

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
  it.each(["tashizan", "hikizan"] as const)("%s：暗算でできる大きさで、くり上がり・くり下がりが多めに出る", (unit) => {
    const n = (q: Question) => carries(q.a, q.b, unit === "tashizan" ? "＋" : "−");
    for (const q of many(unit, 1)) expect(q.b <= 9 && (unit === "tashizan" ? q.a <= 9 && value(q) > 10 : q.a <= 18 && value(q) <= 9)).toBe(true);
    for (const q of many(unit, 2)) expect(q.a >= 12 && q.a <= 99 && q.b <= 9 && value(q) >= 10 && value(q) <= 99).toBe(true);
    for (const q of many(unit, 3)) expect(q.a <= 99 && q.b >= 11 && q.b <= 89 && value(q) >= 2 && value(q) <= 99).toBe(true);
    for (const level of [2, 3] as Level[]) {
      const qs = many(unit, level);
      const rate = qs.filter((q) => n(q) > 0).length / qs.length;
      expect(rate).toBeGreaterThan(0.6);
      expect(rate).toBeLessThan(0.8);
    }
  });
  it("暗算の考え方は、2けたまでのどの組でも正しい", () => {
    for (let a = 1; a <= 99; a++)
      for (let b = 1; b <= 99; b++)
        for (const op of ["＋", "−"] as const) {
          if ((op === "−" && a <= b) || a % 10 === 0 || b % 10 === 0 || a % 10 === b % 10) continue; // 下の2つは出題しない組
          const ts = mental(a, b, op);
          ts.forEach((text, i) => {
            checkText({ text, facts: [] });
            expect(text).not.toMatch(/undefined|NaN|-|[＋−と、を]0[^-9]/);
            const r = op === "＋" ? a + b : a - b;
            if (i < 3) expect(text).not.toContain(`${a}${op}${b}＝${r}`);
            else expect(text).toContain(`${a}${op}${b}＝${r}だよ`);
          });
        }
  });
  it("筆算の説明の例（0をまたぐくり下がり）", () => {
    const t = UNITS.hikizan.explain({ unit: "hikizan", a: 302, b: 165 }).text.replace(/\{([^|]+)\|[^}]+\}/g, "$1");
    expect(t).toBe("一の位 12−5＝7、十の位 9−6＝3、百の位 2−1＝1。だから、302−165＝137だよ。");
  });
});

describe("単位", () => {
  const strip = (t: string) => t.replace(/\{([^|]+)\|[^}]+\}/g, "$1");
  // テスト用に、アプリとは別に書いた「1つ分の大きさ」
  const SIZE: Record<string, [string, number]> = {
    km: ["長さ", 1_000_000], m: ["長さ", 1000], cm: ["長さ", 10], mm: ["長さ", 1],
    t: ["重さ", 1_000_000], kg: ["重さ", 1000], g: ["重さ", 1],
    L: ["かさ", 1000], dL: ["かさ", 100], mL: ["かさ", 1],
    時間: ["時間", 3600], 分: ["時間", 60], 秒: ["時間", 1],
  };
  const size = (t: string) => {
    const ms = [...t.matchAll(/(\d+)(km|cm|mm|kg|dL|mL|時間|分|秒|m|t|g|L)/g)];
    expect(ms.map((m) => m[0]).join("")).toBe(t);
    expect(new Set(ms.map((m) => SIZE[m[2]][0])).size).toBe(1);
    return ms.reduce((n, m) => n + +m[1] * SIZE[m[2]][1], 0);
  };
  const all = ([1, 2, 3] as Level[]).flatMap((l) => many("tani", l));
  it("全部の組が出て、＝の左右が同じ大きさになる", () => {
    expect(new Set(all.map((q) => q.conv)).size).toBe(Object.keys(CONVS).length);
    for (const q of all) {
      const u = UNITS.tani;
      const [l, r] = strip(u.full(q)).split("＝");
      expect(size(l), u.full(q)).toBe(size(r));
      const [before, after] = u.parts(q);
      expect(strip(`${before}${value(q)}${after}`)).toBe(`${l}＝${r}`);
      expect(value(q)).toBeLessThanOrEqual(9999);
    }
  });
  it("ヒントと解説に出る「＝」や「〜で〜だね」も正しい", () => {
    for (const q of all) {
      const hs = UNITS.tani.hints(q);
      expect(hs.length).toBe(3);
      for (const h of [...hs, UNITS.tani.explain(q)]) {
        const t = strip(h.text);
        expect(t).not.toMatch(/undefined|NaN/);
        checkText({ text: t, facts: [] });
        for (const m of t.matchAll(/((?:\d+(?:時間|[a-zA-Z分秒]+))+)(?:＝|で)(\d+(?:[a-zA-Z分秒]+))/g)) if (!/^\d+[^\d]*で、/.test(m[0])) expect(size(m[1]), t).toBe(size(m[2]));
      }
      for (const h of hs) expect(strip(h.text)).not.toContain(strip(UNITS.tani.full(q)));
    }
  });
  it("選んだ種類だけが出る", () => {
    for (const topic of [1, 2, 3, 4]) for (const level of [1, 2, 3] as Level[]) for (const q of UNITS.tani.generate({ unit: "tani", level, dans: [topic], count: 30 }, rng)) expect(CONVS[q.conv!].topic).toBe(topic);
  });
});

const bare = (t: string) => t.replaceAll("{}", "").replace(/\{([^|]+)\|[^}]+\}/g, "$1");
const LV = [1, 2, 3] as Level[];
const noLeak = (q: Question) => {
  const u = UNITS[q.unit];
  const hs = u.hints(q);
  expect(hs.length).toBe(3);
  for (const x of [...hs, u.explain(q)]) {
    expect(x.text).not.toMatch(/undefined|NaN|-/);
    // 「19÷5＝3あまり4」は、上で別に確かめている
    checkText({ text: bare(x.text).replace(/\d+÷\d+＝\d+あまり\d+/g, ""), facts: x.facts });
  }
  for (const x of hs) expect(bare(x.text)).not.toContain(u.full(q));
};

describe("あまりのあるわり算", () => {
  it("商とあまりが正しく、わる数・商・あまりが1けたで、あまりはわる数より小さい", () => {
    for (const level of LV)
      for (const q of many("amari", level)) {
        const a = UNITS.amari.answer(q);
        if (a.kind !== "pair") throw new Error();
        expect(q.b * a.value + a.second).toBe(q.a);
        expect(a.second > 0 && a.second < q.b && a.value >= 2 && a.value <= 9 && q.b <= 9).toBe(true);
        const borrow = q.a % 10 < (q.b * a.value) % 10;
        expect(borrow).toBe(level === 3);
        if (level === 1) expect(q.b).toBeLessThanOrEqual(5);
        if (level === 2) expect(q.b).toBeGreaterThanOrEqual(6);
        noLeak(q);
        expect(UNITS.amari.explain(q).text).toContain(`${q.b}×${a.value}＋${a.second}＝${q.a}`);
      }
  });
  it("商だけ、あまりだけが合っていても正解にしない。あまりが大きすぎる時は気づかせる", () => {
    const q: Question = { unit: "amari", a: 17, b: 5 };
    const t = (x: string, y: string) => isCorrect(UNITS.amari.answer(q), parseAll([x, y])!);
    expect([t("3", "2"), t("3", "1"), t("2", "2"), t("2", "7")]).toEqual([true, false, false, false]);
    expect(parseAll(["3", ""])).toBeNull();
    expect(UNITS.amari.notice!(q, parseAll(["2", "7"])!)).toContain("あまりが、わる数の5より小さく");
    expect(UNITS.amari.notice!(q, parseAll(["3", "1"])!)).toBeNull();
    expect(encode(parseAll(["3", "2"])!)).toBe(302);
    expect(fieldsOf(UNITS.amari.answer(q))).toEqual(["3", "2"]);
  });
});

describe("何十・何百のかけ算", () => {
  it("答えと説明が正しく、4けたまで", () => {
    for (const level of LV)
      for (const q of many("nanju", level)) {
        expect(value(q)).toBe(q.a * q.b);
        expect(value(q)).toBeLessThanOrEqual(9999);
        noLeak(q);
      }
  });
});

describe("時こく", () => {
  it("答えが正しく、1時から11時台の中でおさまる", () => {
    for (const level of LV)
      for (const q of many("tokei", level)) {
        const a = UNITS.tokei.answer(q);
        if (a.kind !== "pair") throw new Error();
        // 問題文から読み取って、別の方法で確かめる
        const [, h, m, d, dir] = UNITS.tokei.lead!(q).match(/^(\d+)時(?:(\d+)分)?の(\d+)分(前|後)は？$/)!;
        const t = new Date(2026, 0, 1, +h, +(m ?? 0) + (dir === "後" ? +d : -d));
        expect([a.value, a.second]).toEqual([t.getHours(), t.getMinutes()]);
        expect(a.value >= 1 && a.value <= 11 && a.second > 0).toBe(true);
        const cross = a.value !== +h;
        expect(cross).toBe(level !== 1);
        if (level === 2) expect(dir).toBe("後");
        if (level === 3) expect(dir).toBe("前");
        noLeak(q);
        expect(UNITS.tokei.explain(q).text).toContain(`${a.value}時${a.second}分だよ`);
        expect(UNITS.tokei.explain(q).clock).toEqual({ h: a.value, m: a.second });
        // 「○分と○分に分けて」の合計が、動かす分と同じ
        const sp = UNITS.tokei.hints(q)[1].text.match(/^(\d+)分を、(\d+)分と(\d+)分/);
        if (sp) expect([+sp[1], +sp[2] + +sp[3], +sp[2] > 0 && +sp[3] > 0]).toEqual([+d, +d, true]);
      }
  });
});

describe("まぜこぜ", () => {
  it("選んだ練習が同じくらいずつ出て、同じ練習は続かない", () => {
    for (const level of LV) {
      const qs = gen("mix", level);
      expect(qs.length).toBe(50);
      const n = new Map<string, number>();
      qs.forEach((q, i) => {
        n.set(q.unit, (n.get(q.unit) ?? 0) + 1);
        if (i) expect(q.unit).not.toBe(qs[i - 1].unit);
        expect(UNITS.mix.full(q)).toBe(UNITS[q.unit].full(q));
      });
      expect(n.size).toBe(9);
      expect(Math.max(...n.values()) - Math.min(...n.values())).toBeLessThanOrEqual(1);
    }
    const two = UNITS.mix.generate({ unit: "mix", level: 1, dans: [1, 4], count: 20 }, rng);
    expect(new Set(two.map((q) => q.unit))).toEqual(new Set(["kuku", "amari"]));
  });
});
