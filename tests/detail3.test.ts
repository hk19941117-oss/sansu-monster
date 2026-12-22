import { describe, expect, it } from "vitest";
import { UNITS } from "../src/engine/units";

const plain = (s: string) => s.replace(/\{([^|}]*)\|[^}]*\}/g, "$1").replace(/[{}]/g, "");
const rng = (seed: number) => () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

describe("しゅぎょうの くわしい解説（3年）", () => {
  for (const id of ["kuku", "gyaku", "warizan", "amari", "nanju", "tashizan", "hikizan", "tani", "tokei"] as const) {
    it(`${id}：4つの見出しがあり、こわれた文字がない`, () => {
      const u = UNITS[id];
      expect(u.detail).toBeTruthy();
      for (const level of [1, 2, 3] as const) {
        for (const q of u.generate({ unit: id, level, count: 15, dans: id === "kuku" ? [2, 7, 9] : [] } as never, rng(level * 7 + 1))) {
          const t = plain(u.detail!(q).text);
          for (const h of ["【前に習ったこと】", "【考え方】", "【たしかめ】", "【この先】"]) expect(t).toContain(h);
          expect(t).not.toMatch(/undefined|NaN|Infinity/);
        }
      }
    });
  }
  it("図はもとの解説のものを使う", () => {
    const q = { unit: "kuku", a: 7, b: 6 } as never;
    expect(UNITS.kuku.detail!(q).dots).toEqual(UNITS.kuku.explain(q).dots);
  });
});
