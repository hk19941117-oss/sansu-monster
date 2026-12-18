import { describe, expect, it } from "vitest";
import { afterFloor, DUNGEONS, floorSetting, FLOORS, newRun } from "../src/engine/adventure";
import { battleOf } from "../src/engine/battle";
import { ENEMIES } from "../src/monsters/catalog";
import { THINGS } from "../src/monsters/things";
import { UNITS } from "../src/engine/units";

describe("冒険", () => {
  it("どのダンジョンも、練習とボスがそろっていて、上の階ほどむずかしい", () => {
    for (const d of DUNGEONS) {
      expect(UNITS[d.unit]).toBeDefined();
      expect(ENEMIES[d.boss]).toBeDefined();
      if (d.element) expect(THINGS.filter((t) => t.element === d.element && t.id !== d.boss).length).toBeGreaterThan(4);
      const lv = Array.from({ length: FLOORS }, (_, i) => floorSetting(d, i + 1));
      expect(lv.at(-1)!.count).toBeGreaterThan(lv[0].count);
      for (const s of lv) expect(UNITS[s.unit].generate(s, Math.random).length).toBe(s.count);
    }
  });
  it("勝つと次の階へ。HPは少し回復して持ちこし、上限はこえない", () => {
    const r = afterFloor(newRun("kuku"), 2, "win", 50, 80);
    expect(r.run).toMatchObject({ floor: 3, hp: 70 });
    expect(afterFloor(newRun("kuku"), 2, "win", 75, 80).run.hp).toBe(80);
  });
  it("ボスに勝つとメダル。HPが0になったら1階から", () => {
    expect(afterFloor({ ...newRun("kuku"), floor: 5, hp: 40 }, 5, "win", 10, 80).run).toMatchObject({ floor: 1, hp: null, medal: true, clears: 1 });
    expect(afterFloor({ ...newRun("kuku"), floor: 4, hp: 40 }, 4, "rest", 0, 80).run).toMatchObject({ floor: 1, hp: null, medal: false });
  });
  it("持ちこしたHPから始まり、ボスは半分を切ると解説のダメージが2倍", () => {
    expect(battleOf(5, 80, [], { start: 30 }).myHp).toBe(30);
    const ex = { outcome: "explained" as const, again: false }, ok = { outcome: "first" as const, again: false };
    // 10問のボス：5問たおすと半分。そのあとの解説は20
    const done = [ok, ok, ok, ok, ok, ex];
    expect(battleOf(10, 100, done, { boss: true }).myHp).toBe(80);
    expect(battleOf(10, 100, done).myHp).toBe(90);
    expect(battleOf(10, 100, [ok, ok, ok, ok, ok], { boss: true }).angry).toBe(true);
  });
});

import "fake-indexeddb/auto";
import { AppDB, Store } from "../src/storage/db";
describe("冒険の記録", () => {
  it("階を進め、HPを持ちこし、ボスに勝つとメダル。同じバトルを2回数えない", async () => {
    const store = new Store(new AppDB("adv1"));
    const m = await store.chooseEgg("hidamo");
    const win = async () => {
      const s = await store.startFloor(m, "warizan");
      for (let i = 0; i < s.setting.count; i++) await store.finishQuestion(s.id, i, { inputs: [1], outcome: "first", hintSteps: 0, elapsedMs: 900, rushed: false });
      const r = await store.finishFloor(s.id);
      expect(await store.finishFloor(s.id)).toEqual(r);
      return { s, r: r! };
    };
    for (let f = 1; f <= 4; f++) {
      const { s, r } = await win();
      expect([s.setting.floor, r.result.kind, s.boss ?? false]).toEqual([f, "next", false]);
    }
    const { s, r } = await win();
    expect([s.setting.floor, s.boss, s.enemy, r.result.kind, r.run.medal]).toEqual([5, true, "asagaon", "medal", true]);
    expect((await store.seen()).has("asagaon")).toBe(true);
  });
  it("HPが0になったら1階から", async () => {
    const store = new Store(new AppDB("adv2"));
    const m = await store.chooseEgg("mebumo");
    const s1 = await store.startFloor(m, "kuku");
    for (let i = 0; i < 5; i++) await store.finishQuestion(s1.id, i, { inputs: [1], outcome: "first", hintSteps: 0, elapsedMs: 900, rushed: false });
    await store.finishFloor(s1.id);
    const s2 = await store.startFloor(m, "kuku");
    expect(s2.setting.floor).toBe(2);
    let cur = s2;
    while (!cur.endedAt) {
      await store.finishQuestion(s2.id, cur.index, { inputs: [1], outcome: "explained", hintSteps: 0, elapsedMs: 900, rushed: false });
      cur = (await store.session(s2.id))!;
    }
    expect((await store.finishFloor(s2.id))!.result.kind).toBe("fail");
    expect((await store.startFloor(m, "kuku")).setting.floor).toBe(1);
  });
});
