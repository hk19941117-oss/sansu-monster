import { describe, expect, it } from "vitest";
import { masteryOne, weakOf, masteryOf } from "../src/engine/mastery";
import type { Outcome } from "../src/engine/types";

const r = (day: string, outcome: Outcome, n = 0) => ({ at: `${day}T10:0${n}:00Z`, day, unit: "kuku" as const, skill: "kuku:7x8", level: 1, question: { unit: "kuku" as const, a: 7, b: 8 }, outcome });
describe("習熟度", () => {
  it("1日だけの正解では練習中。別の日にも自力で正解すると習得済み", () => {
    expect(masteryOne([r("2026-12-01", "first"), r("2026-12-01", "first", 1)], "2026-12-01", true).state).toBe("practice");
    expect(masteryOne([r("2026-12-01", "first"), r("2026-12-02", "first")], "2026-12-02", true).state).toBe("mastered");
  });
  it("いちばん新しい解答が自力正解でなければ、習得済みにならない", () => {
    expect(masteryOne([r("2026-12-01", "first"), r("2026-12-02", "retry")], "2026-12-02", true).state).toBe("practice");
  });
  it("習得済みの後にまちがえたら要復習。また自力で正解すると習得済みにもどる", () => {
    const xs = [r("2026-12-01", "first"), r("2026-12-02", "first"), r("2026-12-03", "hint")];
    expect(masteryOne(xs, "2026-12-03", true).state).toBe("review");
    expect(masteryOne([...xs, r("2026-12-04", "first")], "2026-12-04", true).state).toBe("mastered");
  });
  it("復習日を過ぎると要復習。自力正解が続くほど、復習日は1・3・7日後とのびる", () => {
    const xs = [r("2026-12-01", "first"), r("2026-12-02", "first")];
    expect(masteryOne(xs, "2026-12-02", true).due).toBe("2026-12-05");
    expect(masteryOne(xs, "2026-12-06", true).state).toBe("review");
    expect(masteryOne([...xs, r("2026-12-05", "first")], "2026-12-05", true).due).toBe("2026-12-12");
  });
  it("型で判定する時は、直近6問中5問の自力正解も要る", () => {
    const w = (d: string, o: Outcome, n: number) => ({ ...r(d, o, n), skill: "tani:m-cm:down", unit: "tani" as const });
    const xs = [w("2026-12-01", "first", 0), w("2026-12-01", "retry", 1), w("2026-12-01", "retry", 2), w("2026-12-02", "first", 0), w("2026-12-02", "first", 1), w("2026-12-02", "first", 2)];
    expect(masteryOne(xs, "2026-12-02", false).state).toBe("practice");
    expect(masteryOne([...xs, w("2026-12-02", "first", 3)], "2026-12-02", false).state).toBe("practice");
    expect(masteryOne([...xs, w("2026-12-02", "first", 3), w("2026-12-02", "first", 4)], "2026-12-02", false).state).toBe("mastered");
  });
  it("苦手克服は、要復習を先に、次にまちがえたことのある練習中を出す", () => {
    const xs = [
      ...[r("2026-12-01", "first"), r("2026-12-02", "first"), r("2026-12-03", "retry")],
      { ...r("2026-12-03", "explained"), skill: "kuku:6x7", question: { unit: "kuku" as const, a: 6, b: 7 } },
      { ...r("2026-12-03", "first"), skill: "kuku:2x2", question: { unit: "kuku" as const, a: 2, b: 2 } },
    ];
    expect(weakOf(masteryOf(xs, "2026-12-03"), 10).map((x) => x.skill)).toEqual(["kuku:7x8", "kuku:6x7"]);
  });
});
