import { describe, expect, it } from "vitest";
import { afterFloor, boardOf, DUNGEONS, floorSetting, FLOORS, GOAL, move, newRun, placeOf, SQUARES } from "../src/engine/adventure";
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
  it("すごろくの盤は24マス。スタートで始まり、ボスで終わる", () => {
    for (const d of DUNGEONS) {
      const b = boardOf(d);
      expect(b.length).toBe(SQUARES);
      expect([b[0], b[GOAL]]).toEqual(["start", "boss"]);
      expect(b.filter((x) => x === "battle").length).toBeGreaterThanOrEqual(14);
    }
  });
  it("サイコロの目だけ進み、止まったマスのできごとが起こる", () => {
    const d = DUNGEONS[0]; // SBBHBJBBBHBBJBBIBBBHBBJX
    expect(move(newRun("kuku"), d, 2, 80)).toMatchObject({ path: [1, 2], run: { pos: 2, fight: true }, events: [{ kind: "battle", at: 2 }] });
    expect(move({ ...newRun("kuku"), hp: 70 }, d, 3, 80)).toMatchObject({ run: { pos: 3, fight: false, hp: 80 }, events: [{ kind: "heal", amount: 10 }] });
    expect(move({ ...newRun("kuku"), pos: 2, hp: 40 }, d, 3, 80)).toMatchObject({ path: [3, 4, 5, 6, 7], run: { pos: 7, fight: true }, events: [{ kind: "jump", to: 7 }, { kind: "battle" }] });
    expect(move({ ...newRun("kuku"), pos: 12, hp: 10 }, d, 3, 80).run).toMatchObject({ pos: 15, hp: 80, fight: false });
  });
  it("ボスのマスでは、目が余っても止まる", () => {
    const r = move({ ...newRun("kuku"), pos: 20 }, DUNGEONS[0], 6, 80);
    expect(r.path).toEqual([21, 22, 23]);
    expect(r.run).toMatchObject({ pos: GOAL, fight: true });
    expect(r.events.at(-1)).toEqual({ kind: "boss", at: GOAL });
  });
  it("勝つとそのマスに残り、HPは持ちこし。負けるとスタートから。とちゅうならバトルが残る", () => {
    expect(afterFloor({ ...newRun("kuku"), pos: 7, fight: true }, 7, "win", 50, 80).run).toMatchObject({ pos: 7, fight: false, hp: 50 });
    expect(afterFloor({ ...newRun("kuku"), pos: GOAL, fight: true, hp: 40 }, GOAL, "win", 10, 80).run).toMatchObject({ pos: 0, hp: null, medal: true, clears: 1 });
    expect(afterFloor({ ...newRun("kuku"), pos: 9, fight: true, hp: 40 }, 9, "rest", 0, 80).run).toMatchObject({ pos: 0, hp: null, medal: false, fight: false });
    expect(afterFloor({ ...newRun("kuku"), pos: 9, fight: true, hp: 40 }, 9, null, 30, 80).run).toMatchObject({ pos: 9, fight: true, hp: 30 });
  });
  it("前の作り（5階まで）の記録も、マスに読みかえる", () => {
    expect(placeOf({ ...newRun("kuku"), pos: undefined, floor: 1 })).toEqual({ pos: 0, fight: false });
    expect(placeOf({ ...newRun("kuku"), pos: undefined, floor: 3 })).toEqual({ pos: 12, fight: true });
    expect(placeOf({ ...newRun("kuku"), pos: undefined, floor: 5 })).toEqual({ pos: GOAL, fight: true });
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
  const solve = async (store: Store, id: string, outcome: "first" | "explained") => {
    let cur = (await store.session(id))!;
    while (!cur.endedAt) {
      await store.finishQuestion(id, cur.index, { inputs: [1], outcome, hintSteps: 0, elapsedMs: 900, rushed: false });
      cur = (await store.session(id))!;
    }
  };
  it("サイコロで進み、バトルに勝ち、ボスに勝つとメダル。同じバトルを2回数えない", async () => {
    const store = new Store(new AppDB("adv1"));
    const m = await store.chooseEgg("hidamo");
    let battles = 0;
    for (let turn = 0; turn < 60; turn++) {
      const r = await store.roll("warizan", 80, () => 0.99);
      if (r) {
        expect(r.roll).toBe(6);
        if (!r.run.fight) continue;
      }
      expect(await store.roll("warizan", 80)).toBeNull();
      const s = await store.startFloor(m, "warizan");
      await solve(store, s.id, "first");
      const res = (await store.finishFloor(s.id))!;
      expect(await store.finishFloor(s.id)).toEqual(res);
      battles++;
      if (res.result.kind === "medal") {
        expect([s.boss, s.enemy, s.setting.floor, res.run.medal, res.run.pos]).toEqual([true, "asagaon", GOAL, true, 0]);
        break;
      }
      expect(res.result.kind).toBe("next");
    }
    expect(battles).toBeGreaterThan(1);
    expect((await store.seen()).has("asagaon")).toBe(true);
  });
  it("HPが0になったらスタートから", async () => {
    const store = new Store(new AppDB("adv2"));
    const m = await store.chooseEgg("mebumo");
    let r = await store.roll("kuku", 50, () => 0.2);
    while (!r!.run.fight) r = await store.roll("kuku", 50, () => 0.2);
    const s = await store.startFloor(m, "kuku");
    expect(s.setting.floor).toBe(r!.run.pos);
    await solve(store, s.id, "explained");
    expect((await store.finishFloor(s.id))!.result.kind).toBe("fail");
    expect(placeOf((await store.runs()).kuku)).toEqual({ pos: 0, fight: false });
  });
});
