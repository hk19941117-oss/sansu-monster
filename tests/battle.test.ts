import "fake-indexeddb/auto";
import { ENEMY_IDS } from "../src/monsters/catalog";
import Dexie from "dexie";
import { describe, expect, it } from "vitest";
import { GAME } from "../src/config/game";
import { battleOf, maxHpOf } from "../src/engine/battle";
import { xpFor } from "../src/engine/progress";
import type { Outcome } from "../src/engine/types";
import { AppDB, Store } from "../src/storage/db";

const r = (outcome: Outcome) => ({ inputs: [1], outcome, hintSteps: outcome === "hint" ? 1 : 0, elapsedMs: 900, rushed: false });
const ok = { outcome: "first", again: false } as const;
const seen = { outcome: "explained", again: false } as const;

describe("バトルのルール", () => {
  it("自力・考え直し・ヒントは、どれも同じダメージ", () => {
    for (const outcome of ["first", "retry", "hint"] as const) expect(battleOf(5, 60, [{ outcome, again: false }])).toMatchObject({ enemyHp: 40, myHp: 60, end: null });
  });
  it("まちがえる・解説を見ると自分のHPが減り、あとで解けても戻らない。ヒントだけなら減らない", () => {
    expect(battleOf(5, 60, [seen])).toMatchObject({ enemyHp: 50, myHp: 50 });
    expect(battleOf(5, 60, [seen, { outcome: "first", again: true, inputs: [1] }])).toMatchObject({ enemyHp: 40, myHp: 50 });
    expect(battleOf(5, 60, [{ outcome: "retry", again: false, inputs: [3, 4] }])).toMatchObject({ enemyHp: 40, myHp: 50 });
    expect(battleOf(5, 60, [{ outcome: "retry", again: false, inputs: [3, 5, 4] }]).myHp).toBe(50);
    expect(battleOf(5, 60, [{ outcome: "hint", again: false, inputs: [4] }]).myHp).toBe(60);
    expect(battleOf(5, 60, [seen, { outcome: "explained", again: true }]).myHp).toBe(40);
  });
  it("相手のHPが0で勝ち、自分のHPが0でひと休み", () => {
    expect(battleOf(3, 60, [ok, ok, ok]).end).toBe("win");
    expect(battleOf(30, 50, [seen, seen, seen, seen, seen]).end).toBe("rest");
  });
  it("解説を見てから解いても、経験値の合計は1回で正解した時と同じ", () => {
    for (const k of ["fact", "division", "written"] as const) expect(xpFor(k, "explained", 0, false) + xpFor(k, "retry", 1, false, true)).toBe(xpFor(k, "first", 0, false));
  });
  it("レベルが上がるとHPが増える", () => {
    expect([maxHpOf(0), maxHpOf(1), maxHpOf(10)]).toEqual([50, 55, 100]);
  });
});

describe("バトルと保存", () => {
  const start = async (name: string, count: number) => {
    const store = new Store(new AppDB(name));
    const m = await store.chooseEgg("hidamo");
    return { store, s: await store.startSession(m, { unit: "kuku", level: 3, dans: [1, 2, 3, 4, 5, 6, 7, 8, 9], count }) };
  };
  it("解説を見た問題は、3問あとにもう一度出る", async () => {
    const { store, s } = await start("b1", 10);
    await store.finishQuestion(s.id, 0, r("explained"));
    const t = (await store.session(s.id))!;
    expect(t.questions.length).toBe(11);
    expect(t.questions[1 + GAME.battle.againAfter]).toEqual({ ...s.questions[0], again: true });
  });
  it("どんな解き方でも必ず終わり、勝った時は最後の問題まで解けている", async () => {
    const kinds = ["first", "retry", "hint", "explained"] as const;
    for (let t = 0; t < 40; t++) {
      const { store, s } = await start(`b2-${t}`, [5, 10, 20][t % 3]);
      let cur = s;
      for (let guard = 0; !cur.endedAt; guard++) {
        expect(guard).toBeLessThan(200);
        expect(cur.index).toBeLessThan(cur.questions.length);
        await store.finishQuestion(s.id, cur.index, r(kinds[Math.floor(Math.random() * 4)]));
        cur = (await store.session(s.id))!;
      }
      const { end } = battleOf(s.setting.count, s.myMax, await store.attemptsOf(s.id));
      expect(end).not.toBeNull();
      if (end === "win") expect(cur.index).toBe(cur.questions.length);
    }
  });
  it("解説だけを見続けても、HPの分だけで終わる", async () => {
    for (const count of [5, 50]) {
      const { store, s } = await start(`b5-${count}`, count);
      let cur = s;
      while (!cur.endedAt) {
        await store.finishQuestion(s.id, cur.index, r("explained"));
        cur = (await store.session(s.id))!;
      }
      expect(cur.index).toBe(5);
    }
  });
  it("解説のあとの正解は、はじめからの自力正解に数えない", async () => {
    const { store, s } = await start("b3", 5);
    await store.finishQuestion(s.id, 0, r("explained"));
    for (let i = 1; i <= 3; i++) await store.finishQuestion(s.id, i, r("first"));
    const a = await store.finishQuestion(s.id, 4, r("first"));
    expect(a).toMatchObject({ outcome: "retry", again: true, xp: 5 });
  });
  it("同じ相手は続けて出ない", async () => {
    const store = new Store(new AppDB("b6"));
    const m = await store.chooseEgg("mebumo", new Date(0));
    let last = "";
    const met = new Set<string>();
    for (let i = 1; i < 900; i++) {
      const s = await store.startSession(m, { unit: "warizan", level: 1, dans: [], count: 5 }, Math.random, new Date(i * 1000));
      expect(s.enemy).not.toBe(last);
      met.add((last = s.enemy));
    }
    expect(met.size).toBeGreaterThan(ENEMY_IDS.length * 0.8);
    for (const id of met) expect(ENEMY_IDS).toContain(id);
  }, 30000);
  it("前の版の記録は、消えずに引き継がれる", async () => {
    const old = new Dexie("b4");
    old.version(1).stores({ attempts: "id, sessionId, monsterId, skill, day, [skill+day]", sessions: "id, startedAt", monsters: "id, startedAt", evolutions: "id, monsterId", settings: "id", meta: "key" });
    const setting = { unit: "kuku", level: 1, dans: [7], count: 5 };
    await old.table("monsters").add({ id: "m", profileId: "p1", species: "shizumo", xp: 120, startedAt: "2026-12-17T10:00:00Z", completedAt: null, seenStage: "baby" });
    await old.table("sessions").add({ id: "s", profileId: "p1", monsterId: "m", startedAt: "2026-12-17T10:00:00Z", endedAt: null, setting, questions: [1, 2, 3, 4, 5].map((b) => ({ unit: "kuku", a: 7, b })), index: 1, xpBefore: 110 });
    await old.table("attempts").add({ id: "s:0", sessionId: "s", monsterId: "m", skill: "kuku:7x1", day: "2026-12-17", at: "2026-12-17T10:00:01Z", outcome: "first", xp: 10 });
    old.close();
    const store = new Store(new AppDB("b4"));
    const snap = await store.load();
    expect(snap.monster).toMatchObject({ xp: 120, species: "shizumo" });
    expect(snap.open).toMatchObject({ id: "s", index: 1, enemy: "moyan", myMax: 55 });
    for (let i = 1; i < 5; i++) await store.finishQuestion("s", i, r("first"));
    expect((await store.session("s"))!.endedAt).not.toBeNull();
    expect((await store.load()).monster!.xp).toBe(160);
  });
});
