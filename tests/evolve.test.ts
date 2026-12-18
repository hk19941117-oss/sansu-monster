import "fake-indexeddb/auto";
import { describe, expect, it } from "vitest";
import { GAME } from "../src/config/game";
import { factsOf, judge, scoresOf, type Branch, type Rec } from "../src/engine/evolve";
import type { Outcome, UnitId } from "../src/engine/types";
import { UNITS } from "../src/engine/units";
import { reasonOf } from "../src/monsters/ways";
import { AppDB, Store } from "../src/storage/db";

let seed = 1;
const rng = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const bare = (t: string) => t.replace(/\{([^|}]+)\|[^}]+\}/g, "$1").replaceAll("{}", "");

/** 架空の児童。right：最初に正解する割合、back：まちがえた時に自分からもどる割合、hint：もどる時にヒントを使う割合 */
type Kid = { right: number; back: number; hint: number; units: UnitId[]; levels: number[]; grow?: number };
function play(k: Kid, n = 120, days = 6): Rec[] {
  const out: Rec[] = [];
  for (let i = 0; i < n; i++) {
    const unit = k.units[i % k.units.length];
    const level = k.levels[Math.floor(i / k.units.length) % k.levels.length];
    const [question] = UNITS[unit].generate({ unit, level: level as 1, dans: unit === "kuku" ? [2, 3, 4, 5, 6, 7, 8, 9] : [], count: 1 }, rng);
    const right = k.right + (k.grow ?? 0) * (i / n);
    let outcome: Outcome = "first";
    let hintSteps = 0;
    if (rng() > right) {
      if (rng() < k.back) {
        if (rng() < k.hint) {
          hintSteps = 1;
          outcome = rng() < 0.8 ? "hint" : "explained";
        } else outcome = "retry";
      } else outcome = "explained";
    }
    const day = `2026-12-${String(10 + Math.floor((i / n) * days)).padStart(2, "0")}`;
    out.push({ at: `${day}T10:${String(i % 60).padStart(2, "0")}:00Z`, day, unit, level, question, outcome, hintSteps, again: false, selfSolvedLater: false });
  }
  return out;
}
const rate = (k: Kid, want: Branch, times = 200) => {
  let hit = 0;
  for (let t = 0; t < times; t++) {
    const j = judge(play(k));
    if (j.choices.includes(want)) hit++;
  }
  return hit / times;
};

describe("分岐進化の判定", () => {
  it("確かめながら正確に解く子は、セラ（精密）になりやすい", () => {
    expect(rate({ right: 0.95, back: 0.2, hint: 0.2, units: ["kuku"], levels: [3] }, "sera")).toBeGreaterThan(0.8);
  });
  it("正答率が伸びた子も、セラになれる（はじめから得意でなくてよい）", () => {
    expect(rate({ right: 0.5, grow: 0.45, back: 0.2, hint: 0.2, units: ["kuku"], levels: [2] }, "sera")).toBeGreaterThan(0.6);
  });
  it("まちがえた時に自分からもどる子は、ガル（克服）になりやすい", () => {
    expect(rate({ right: 0.7, back: 0.95, hint: 0.1, units: ["kuku"], levels: [3] }, "garu")).toBeGreaterThan(0.8);
  });
  it("いろいろな練習に取り組む子は、ルカ（探究）になりやすい", () => {
    expect(rate({ right: 0.75, back: 0.3, hint: 0.6, units: ["kuku", "gyaku", "warizan", "tani", "tokei", "nanju"], levels: [1, 2] }, "ruka")).toBeGreaterThan(0.8);
  });
  it("誤答が少ない時は、克服は計算しない（0点にもしない）", () => {
    const xs = play({ right: 1, back: 1, hint: 0, units: ["kuku"], levels: [1] });
    expect(scoresOf(factsOf(xs)).garu).toBeNull();
    expect(judge(xs).choices).not.toContain("garu");
  });
  it("上位2つが近い時は児童が2つから、どれも低い時は3つから選ぶ", () => {
    const close = { ...factsOf([]), questions: 100, firstRight: 85, firstHalf: { n: 50, right: 42 }, secondHalf: { n: 50, right: 43 }, misses: 15, backAfterMiss: 9, missedItems: 10, laterSolvedItems: 3, kinds: [], hintUsed: 0, hintSolved: 0 };
    const s = scoresOf(close);
    expect(Math.abs(s.sera! - s.garu!)).toBeLessThan(GAME.ways.close);
    const low = judge(play({ right: 0.65, back: 0, hint: 0, units: ["kuku"], levels: [1] }));
    expect(low.mode).toBe("low");
    expect(low.choices).toEqual(["sera", "garu", "ruka"]);
  });
  it("同じ記録なら、何度判定しても同じ", () => {
    const xs = play({ right: 0.8, back: 0.6, hint: 0.5, units: ["kuku", "warizan"], levels: [1, 2] });
    expect(judge(xs)).toEqual(judge([...xs].reverse()));
  });
  it("理由の文の数は、すべて解答記録から数え直した数と一致する", () => {
    for (let t = 0; t < 300; t++) {
      const k: Kid = { right: 0.4 + rng() * 0.6, back: rng(), hint: rng(), units: (["kuku", "gyaku", "warizan", "amari", "tani", "tokei"] as UnitId[]).slice(0, 1 + Math.floor(rng() * 6)), levels: [1, 2, 3].slice(0, 1 + Math.floor(rng() * 3)) };
      const xs = play(k, 60 + Math.floor(rng() * 120));
      const j = judge(xs);
      for (const b of j.choices) {
        const text = reasonOf(b, j.facts, j).map(bare).join("");
        expect(text).not.toMatch(/undefined|NaN/);
        const xs2 = xs.filter((a) => !a.again);
        const firstRight = xs2.filter((a) => a.outcome === "first").length;
        let m = text.match(/^(\d+)問のうち(\d+)問を、さいしょから/);
        if (m) expect([+m[1], +m[2]]).toEqual([xs2.length, firstRight]);
        m = text.match(/はじめの(\d+)問では、さいしょから正かいしたのが(\d+)問。あとの(\d+)問では(\d+)問/);
        if (m) {
          const h = Math.floor(xs2.length / 2);
          const r = (ys: Rec[]) => ys.filter((a) => a.outcome === "first").length;
          expect(m.slice(1).map(Number)).toEqual([h, r(xs2.slice(0, h)), xs2.length - h, r(xs2.slice(h))]);
        }
        m = text.match(/まちがえた(\d+)問のうち(\d+)問で、自分から/);
        if (m) {
          const miss = xs2.filter((a) => a.outcome !== "first");
          expect([+m[1], +m[2]]).toEqual([miss.length, miss.filter((a) => a.outcome === "retry" || a.outcome === "hint").length]);
        }
        m = text.match(/(\d+)しゅるいの練習に5問ずつ以上/);
        if (m) {
          const n = new Map<string, number>();
          for (const a of xs2) n.set(`${a.unit}:${a.level}`, (n.get(`${a.unit}:${a.level}`) ?? 0) + 1);
          expect(+m[1]).toBe([...n.values()].filter((v) => v >= 5).length);
        }
        m = text.match(/ヒントを見た(\d+)問のうち(\d+)問で/);
        if (m) expect([+m[1], +m[2]]).toEqual([xs.filter((a) => a.hintSteps > 0).length, xs.filter((a) => a.outcome === "hint").length]);
      }
    }
  });
});

describe("成長期への進化の記録", () => {
  const setup = async (days: number, perDay: number) => {
    const store = new Store(new AppDB(`g${seed}`));
    const m = await store.chooseEgg("shizumo", new Date(2026, 11, 1));
    for (let d = 0; d < days; d++) {
      const s = await store.startSession(m, { unit: "kuku", level: 3, dans: [], count: perDay }, rng, new Date(2026, 11, 10 + d, 9));
      for (let i = 0; i < perDay; i++) await store.finishQuestion(s.id, i, { inputs: [1], outcome: "first", hintSteps: 0, elapsedMs: 900, rushed: false }, new Date(2026, 11, 10 + d, 9, i));
    }
    await store.hatchIfReady(m.id);
    return { store, m: (await store.db.monsters.get(m.id))! };
  };
  it("レベル10に足りなければ進化しない。日数の条件はなく、1日目でもレベル10なら進化できる", async () => {
    expect(await (async () => { const { store, m } = await setup(1, 30); return store.growReady(m); })()).toBe(false);
    const { store, m } = await setup(1, 75);
    expect(m.xp).toBeGreaterThanOrEqual(680);
    expect(await store.growReady(m)).toBe(true);
  });
  it("レベル10・3日で進化し、判定に使った数と目安値を残す。2回目は同じ記録を返す", async () => {
    const { store, m } = await setup(3, 25);
    expect(await store.growReady(m)).toBe(true);
    const j = await store.judgeGrowth(m.id);
    const e = await store.grow(m.id, j, j.choices[0]);
    expect(e?.evidence.judge?.rules).toEqual(GAME.ways);
    const after = (await store.db.monsters.get(m.id))!;
    expect(after.seenStage).toBe("growth");
    expect(`growth:${after.branch}`).toBe(e?.to);
    expect(await store.grow(m.id, j, "ruka")).toEqual(e);
    expect(await store.growReady(after)).toBe(false);
  });
  it("児童が選ぶ時は、候補にない学び方では進化しない", async () => {
    const { store, m } = await setup(3, 25);
    const j = { ...(await store.judgeGrowth(m.id)), mode: "close" as const, choices: ["sera", "garu"] as Branch[] };
    expect(await store.grow(m.id, j, "ruka")).toBeNull();
    expect((await store.grow(m.id, j, "garu"))?.evidence.picked).toBe("garu");
  });
});
