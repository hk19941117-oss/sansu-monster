import { describe, expect, it } from "vitest";
import { linesOf, TALK } from "../src/monsters/talk";

const base = { species: "hidamo", stage: "baby", ready: false, open: false, playedToday: false } as const;
describe("メニュー画面の言葉", () => {
  it("1つ目は、今のようすに合う言葉になる", () => {
    for (let i = 0; i < 50; i++) {
      expect(TALK.start).toContain(linesOf(base)[0]);
      expect(TALK.played).toContain(linesOf({ ...base, playedToday: true })[0]);
      expect(TALK.open).toContain(linesOf({ ...base, open: true })[0]);
      expect(TALK.egg).toContain(linesOf({ ...base, stage: "egg" })[0]);
      expect(linesOf({ ...base, stage: "egg", ready: true })).toEqual(TALK.ready);
    }
  });
  it("同じ言葉が重ならず、まだ練習していない日に「休もう」とは言わない", () => {
    const xs = linesOf(base);
    expect(new Set(xs).size).toBe(xs.length);
    expect(xs).not.toContain(TALK.rest);
    expect(linesOf({ ...base, playedToday: true })).toContain(TALK.rest);
  });
});
