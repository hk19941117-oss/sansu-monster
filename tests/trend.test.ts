import { describe, expect, it } from "vitest";
import { clearlyUp, trendOf, type Rec } from "../src/engine/trend";
import type { Outcome } from "../src/engine/types";

const rec = (i: number, outcome: Outcome, day = `2026-12-${String(10 + (i % 3)).padStart(2, "0")}`, ms: number | null = 3000): Rec => ({
  at: `${day}T10:${String(i % 60).padStart(2, "0")}:00Z`, day, unit: "kuku", skill: `kuku:${(i % 9) + 1}x7`, level: 1,
  question: { unit: "kuku", a: (i % 9) + 1, b: 7 }, outcome, hintSteps: outcome === "hint" ? 1 : 0, again: false, selfSolvedLater: false, elapsedMs: ms,
});
describe("学び方のグラフ", () => {
  it("量が足りない棒は描かない（0にもしない）", () => {
    const t = trendOf([rec(0, "first"), rec(1, "retry")], "2026-12-10");
    expect(t.find((b) => b.key === "seikaku")!.value).toBeNull();
    expect(t.find((b) => b.key === "hint")!.value).toBeNull();
  });
  it("正確さは、解いた数のうち自力で正解した数。元の数を文で添える", () => {
    const xs = Array.from({ length: 30 }, (_, i) => rec(i, i % 5 === 0 ? "retry" : "first"));
    const b = trendOf(xs, "2026-12-12").find((x) => x.key === "seikaku")!;
    expect([b.num, b.den, b.value]).toEqual([24, 30, 0.8]);
    expect(b.text).toBe("30{問|もん}のうち24{問|もん}");
  });
  it("取り組んだ日は、はじめの日から今日までの日数のうち、取り組んだ日", () => {
    const b = trendOf([rec(0, "first", "2026-12-10"), rec(1, "first", "2026-12-12")], "2026-12-14").find((x) => x.key === "keizoku")!;
    expect([b.num, b.den]).toEqual([2, 5]);
  });
  it("「上がった」は、両方50問以上で16ポイント以上の時だけ", () => {
    const b = (v: number, den: number) => ({ key: "seikaku" as const, label: "", num: v * den, den, value: v, text: "", examples: [] });
    expect(clearlyUp(b(0.9, 60), b(0.7, 60))).toBe(true);
    expect(clearlyUp(b(0.9, 30), b(0.7, 60))).toBe(false);
    expect(clearlyUp(b(0.8, 60), b(0.7, 60))).toBe(false);
  });
});
