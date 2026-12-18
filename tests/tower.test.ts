import { describe, expect, it } from "vitest";
import { tierOf, towerLimitMs, towerQuestions } from "../src/engine/tower";
import { UNITS } from "../src/engine/units";

describe("無限タワー", () => {
  it("はじめは九九だけ。上の階ほど、まざる練習が増える", () => {
    const qs = towerQuestions(Math.random, 60);
    expect(new Set(qs.slice(0, 10).map((q) => q.unit))).toEqual(new Set(["kuku"]));
    expect(new Set(qs.slice(40).map((q) => q.unit)).size).toBeGreaterThan(3);
    for (const q of qs) expect(UNITS[q.unit].answer(q)).toBeDefined();
    expect(tierOf(45).level).toBe(3);
  });
  it("上の階ほど制限時間が短く、短くなりすぎない", () => {
    expect(towerLimitMs(1, "kuku")).toBe(20000);
    expect(towerLimitMs(30, "kuku")).toBeLessThan(towerLimitMs(10, "kuku"));
    expect(towerLimitMs(999, "kuku")).toBe(5000);
    expect(towerLimitMs(999, "tokei")).toBeGreaterThan(5000);
  });
});
