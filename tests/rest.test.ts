import "fake-indexeddb/auto";
import { describe, expect, it } from "vitest";
import { nightUntil, playedToday, restOf, restUntil } from "../src/engine/rest";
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

describe("夜の お休みタイムと 1日の上限", () => {
  const at = (h: number, mi = 0, d = 24) => new Date(2026, 11, d, h, mi);
  it("夜9時〜朝6時は お休み。朝6時に あける", () => {
    expect(nightUntil(at(20, 59))).toBeNull();
    expect(nightUntil(at(21, 0))).toBe(at(6, 0, 25).getTime());
    expect(nightUntil(at(23, 30))).toBe(at(6, 0, 25).getTime());
    expect(nightUntil(at(5, 59))).toBe(at(6, 0).getTime());
    expect(nightUntil(at(6, 0))).toBeNull();
    expect(restOf([], at(22))).toEqual({ until: at(6, 0, 25).getTime(), why: "night" });
  });
  it("答えと答えの間は3分までを数え、1日2時間で あしたの朝6時まで お休み", () => {
    // 10時から、1分ごとに答える。120分で上限
    const xs = Array.from({ length: 125 }, (_, i) => at(10, 0).getTime() + i * 60_000);
    expect(Math.round(playedToday(xs.slice(0, 60), at(11)) / 60_000)).toBe(60);
    // 長い間（1時間あけた）は3分として数える
    expect(Math.round(playedToday([at(10).getTime(), at(11).getTime()], at(12)) / 60_000)).toBe(4);
    const r = restOf(xs.slice(0, 119), new Date(xs[118] + 1000));
    expect(r?.why).not.toBe("day");
    expect(restOf(xs.slice(0, 120), new Date(xs[119] + 1000))).toEqual({ until: at(6, 0, 25).getTime(), why: "day" });
    // きのうの分は数えない
    expect(restOf(xs.map((t) => t - 86_400_000), at(10))).toBeNull();
  });
});
