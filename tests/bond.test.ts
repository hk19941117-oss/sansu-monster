import { describe, expect, it } from "vitest";
import { bondOf } from "../src/engine/bond";

const q = (day: string, sec: number) => ({ day, activeMs: sec * 1000 });
describe("仲良し度", () => {
  it("答えている時間だけを数え、1日20分までにする", () => {
    expect(bondOf(Array.from({ length: 60 }, () => q("2026-12-18", 10))).minutes).toBe(10);
    expect(bondOf(Array.from({ length: 300 }, () => q("2026-12-18", 10))).minutes).toBe(20);
  });
  it("毎日少しずつの子も、1日にたくさんの子と同じように上がる", () => {
    const daily = Array.from({ length: 4 }, (_, d) => Array.from({ length: 60 }, () => q(`2026-12-1${d}`, 10))).flat();
    expect(bondOf(daily).level).toBe(bondOf([...Array.from({ length: 300 }, () => q("2026-12-10", 10)), ...Array.from({ length: 300 }, () => q("2026-12-11", 10))]).level);
  });
  it("記録がなければレベル1。古い記録は1問8秒で数える。上限は10", () => {
    expect(bondOf([]).level).toBe(1);
    expect(bondOf(Array.from({ length: 75 }, () => ({ day: "2026-12-18" }))).minutes).toBe(10);
    const lots = Array.from({ length: 40 }, (_, d) => Array.from({ length: 200 }, () => q(`d${d}`, 10))).flat();
    expect(bondOf(lots)).toMatchObject({ level: 10, max: 10 });
  });
});
