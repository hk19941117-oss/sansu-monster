import { describe, expect, it } from "vitest";
import { mikataOf } from "../src/engine/mikata";
import { UNITS } from "../src/engine/units";
import type { UnitId } from "../src/engine/types";

const rng = (seed: number) => () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

describe("算数の 見方・考え方", () => {
  it("どの単元の問題にも、見方・考え方が1つ以上ある", () => {
    for (const id of Object.keys(UNITS) as UnitId[]) {
      if (id === "mix" || id === "mirai") continue;
      const u = UNITS[id];
      for (const level of [1, 2, 3] as const) {
        const qs = u.generate({ unit: id, level, dans: id === "kuku" ? [2, 7, 9] : [], count: 10 } as never, rng(level * 11 + 3));
        for (const q of qs) {
          const ms = mikataOf(q);
          expect(ms.length, `${id} ${JSON.stringify(q)}`).toBeGreaterThan(0);
          for (const m of ms) expect(m.say).not.toMatch(/undefined|NaN/);
        }
      }
    }
  });
  it("その問題の数で 言う", () => {
    expect(mikataOf({ unit: "nanju", a: 30, b: 8 })[0]).toEqual({ id: "matomari", say: "30は 10の まとまりが 3こ" });
    expect(mikataOf({ unit: "warizan", a: 42, b: 6 })[0].id).toBe("gyaku");
    expect(mikataOf({ unit: "tashizan", a: 19, b: 4 })[0].say).toContain("あと 1で 20");
    expect(mikataOf({ unit: "hikizan", a: 23, b: 5 })[0]).toMatchObject({ id: "wakeru" });
    expect(mikataOf({ unit: "kuku", a: 7, b: 8 }).map((m) => m.id)).toEqual(["ikutsu", "wakeru"]);
  });
});
