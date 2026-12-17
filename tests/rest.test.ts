import "fake-indexeddb/auto";
import { describe, expect, it } from "vitest";
import { restUntil } from "../src/engine/rest";
import { linesOf, TALK } from "../src/monsters/talk";

const m = (x: number) => Date.UTC(2026, 11, 18, 9, 0) + x * 60_000;
describe("やりすぎ防止", () => {
  it("続けて20分で、最後に答えてから5分休む", () => {
    const xs = [0, 4, 8, 12, 16, 20].map(m);
    expect(restUntil(xs, m(20.5))).toBe(m(25));
    expect(restUntil(xs, m(24.9))).toBe(m(25));
    expect(restUntil(xs, m(25))).toBeNull();
  });
  it("20分に足りなければ止めない", () => {
    expect(restUntil([0, 4, 8, 12, 16, 19].map(m), m(19.5))).toBeNull();
  });
  it("5分以上あいたら、そこで一区切りになる", () => {
    expect(restUntil([0, 10, 16, 20, 24, 28].map(m), m(29))).toBeNull();
    expect(restUntil([0, 10, 16, 20, 24, 28, 32, 36].map(m), m(36.2))).toBe(m(41));
  });
  it("休けいが明けたら、また20分できる", () => {
    const xs = [0, 4, 8, 12, 16, 20, 25, 29, 33].map(m);
    expect(restUntil(xs, m(33.5))).toBeNull();
  });
  it("端末の時計がもどされても、止めたままにしない", () => {
    expect(restUntil([0, 4, 8, 12, 16, 20].map(m), m(10))).toBeNull();
  });
  it("休けい中は、休もうという言葉だけを言う", () => {
    const xs = linesOf({ species: "hidamo", stage: "baby", ready: false, open: true, playedToday: true, resting: true });
    expect(xs).toEqual(TALK.resting);
  });
});
