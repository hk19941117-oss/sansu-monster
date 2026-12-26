import "fake-indexeddb/auto";
import { beforeEach, describe, expect, it } from "vitest";
import { DUNGEONS, isOpen, newRun, type Run } from "../src/engine/adventure";
import { battleOf } from "../src/engine/battle";
import { myMaxOf, powerOfTrain, statOf, TRAIN, wazaOf } from "../src/engine/train";
import { TITLES } from "../src/engine/titles";
import type { Answer, Question, UnitId } from "../src/engine/types";
import { FUTURE, UNITS } from "../src/engine/units";
import { AppDB, Store, type Monster } from "../src/storage/db";

const val = (a: Answer) => (a.kind === "pair" ? a.value + a.second / 10 : a.value);
const near = (x: number, y: number) => Math.abs(x - y) < 1e-9;

describe("未来の大陸の問題", () => {
  it("どの単元・どのむずかしさでも、問題が作れて、答えの欄の数と答えの形が合う", () => {
    for (const id of FUTURE)
      for (const level of [1, 2, 3] as const) {
        const qs = UNITS[id].generate({ unit: id, level, dans: [], count: 60 }, Math.random);
        expect(qs.length).toBe(60);
        for (const q of qs) {
          const u = UNITS[q.unit];
          const a = u.answer(q);
          expect(u.parts(q).length - 1).toBe(a.kind === "pair" ? 2 : 1);
          expect(Number.isInteger(a.value) && a.value >= 0).toBe(true);
          if (a.kind === "pair") expect(a.second >= 0 && a.second <= 9).toBe(true);
          expect(u.hints(q).length).toBe(3);
          expect(u.explain(q).text.length).toBeGreaterThan(0);
          expect(u.full(q)).toContain("＝");
          // 3年のどの学習とつながるかを、毎回ことばで出す
          expect(u.bridge?.(q)?.from).toMatch(/3年「/);
          for (const h of ["【3年で", "【考え方】", "【たしかめ】", "【この先】"]) expect(u.explain(q).text.replace(/\{([^|}]*)\|[^}]*\}/g, "$1")).toContain(h);
        }
      }
  });
  it("答えが正しい（小数は 0.1 が何こ分、分数は分子、時間は 60 を使う）", () => {
    const q = (unit: UnitId, x: Omit<Question, "unit">): Question => ({ unit, ...x });
    expect(val(UNITS.kake2.answer(q("kake2", { a: 23, b: 3 })))).toBe(69);
    expect(val(UNITS.waru10.answer(q("waru10", { a: 240, b: 6, conv: "10" })))).toBe(40);
    expect(near(val(UNITS.shokake.answer(q("shokake", { a: 3, b: 4 }))), 1.2)).toBe(true);
    expect(near(val(UNITS.shokake.answer(q("shokake", { a: 12, b: 3 }))), 3.6)).toBe(true);
    expect(near(val(UNITS.showari.answer(q("showari", { a: 12, b: 3 }))), 0.4)).toBe(true);
    expect(val(UNITS.showari.answer(q("showari", { a: 12, b: 3, blank: "front" })))).toBe(4);
    expect(val(UNITS.bunsu.answer(q("bunsu", { a: 2, b: 7, conv: "3" })))).toBe(5);
    expect(val(UNITS.bunsu.answer(q("bunsu", { a: 5, b: 7, conv: "2", blank: "back" })))).toBe(3);
    expect(val(UNITS.bunsu.answer(q("bunsu", { a: 2, b: 11, conv: "x4" })))).toBe(8);
    expect(val(UNITS.bunsu.answer(q("bunsu", { a: 6, b: 11, conv: "d3" })))).toBe(2);
    expect(val(UNITS.oki.answer(q("oki", { a: 40, b: 3, conv: "x万" })))).toBe(120);
    expect(val(UNITS.menseki.answer(q("menseki", { a: 3, b: 4 })))).toBe(12);
    expect(val(UNITS.menseki.answer(q("menseki", { a: 4, b: 6, conv: "back" })))).toBe(6);
    expect(val(UNITS.menseki.answer(q("menseki", { a: 3, b: 0, conv: "m2" })))).toBe(30000);
    expect(val(UNITS.jikan.answer(q("jikan", { a: 1, b: 20, conv: "ms" })))).toBe(80);
    expect(val(UNITS.jikan.answer(q("jikan", { a: 15, b: 0, conv: "dh" })))).toBe(90);
    expect(val(UNITS.jikan.answer(q("jikan", { a: 1, b: 4, conv: "fh" })))).toBe(15);
    expect(near(val(UNITS.shotashi.answer(q("shotashi", { a: 24, b: 18 }))), 4.2)).toBe(true);
    expect(near(val(UNITS.shotashi.answer(q("shotashi", { a: 50, b: 13, blank: "back" }))), 3.7)).toBe(true);
    expect(UNITS.shotashi.full(q("shotashi", { a: 50, b: 13, blank: "back" }))).toBe("5−1.3＝3.7");
  });
  it("小数の答えは、小数第一位までで、整数にならない（x.0 にならない）", () => {
    for (const id of ["shokake", "showari", "shotashi"] as const)
      for (const level of [1, 2, 3] as const)
        for (const q of UNITS[id].generate({ unit: id, level, dans: [], count: 200 }, Math.random)) {
          const a = UNITS[id].answer(q);
          if (a.kind === "pair") expect(a.second).not.toBe(0);
        }
  });
  it("6年の分数の答えは、分母より小さく、約分しなくてよい", () => {
    for (const q of UNITS.bunsu.generate({ unit: "bunsu", level: 3, dans: [], count: 200 }, Math.random)) {
      const a = val(UNITS.bunsu.answer(q));
      expect(a).toBeGreaterThan(0);
      expect(a).toBeLessThan(q.b);
    }
  });
});

describe("しゅぎょう", () => {
  it("正解の数で、力とわざのレベルが上がる", () => {
    expect(statOf({ kuku: 24 }, "atk").level).toBe(0);
    expect(statOf({ kuku: 25 }, "atk").level).toBe(1);
    expect(statOf({ kuku: 30, gyaku: 20 }, "atk").level).toBe(2);
    expect(statOf({ kuku: 9999 }, "atk").level).toBe(10);
    expect(statOf({ warizan: 50 }, "def").level).toBe(2);
    expect(wazaOf({ kuku: 19 }, "kuku")).toMatchObject({ level: 0, next: 20 });
    expect(wazaOf({ kuku: 20 }, "kuku")).toMatchObject({ level: 1, next: 60 });
    expect(wazaOf({ kuku: 120 }, "kuku")).toMatchObject({ level: 3, next: null });
    expect(myMaxOf(1, { tashizan: 50 })).toBe(myMaxOf(1, undefined) + 6);
    for (const u of Object.keys(UNITS)) expect(TRAIN[u as UnitId]).toBeDefined();
  });
  it("わざは、ゲージが満タンの時に ボタンを おして正解すると出て、大きなダメージ", () => {
    const first = { outcome: "first" as const, again: false, inputs: [1], unit: "kuku" as const };
    const hint = { outcome: "hint" as const, again: false, inputs: [1], unit: "kuku" as const };
    const shown = { outcome: "explained" as const, again: false, inputs: [2], unit: "kuku" as const };
    // 正解するたびに ゲージが たまる（ヒントでもOK、解説を見た時は たまらない）。まちがえても へらない
    expect(battleOf(20, 60, [first, hint, shown]).gauge).toBe(2);
    expect(battleOf(20, 60, [first, first, first, first, first]).gauge).toBe(4);
    // ボタンを おさなければ、わざは出ない
    expect(battleOf(20, 60, [first, first, first, first, first]).waza).toBe(false);
    // 満タンで おして正解：おぼえた わざの倍率。ゲージは からっぽに
    const yes = battleOf(20, 60, [first, first, first, first, { ...first, waza: true }], { waza: { kuku: 4 } });
    expect(yes).toMatchObject({ waza: true, last: 40, gauge: 0, enemyHp: 200 - 80 });
    // まだ おぼえていない単元は「ひっさつ たいあたり」（2倍）
    expect(battleOf(20, 60, [first, first, first, first, { ...first, waza: true }]).last).toBe(20);
    // ゲージが たりない時は出ない
    expect(battleOf(20, 60, [first, { ...first, waza: true }]).waza).toBe(false);
    // 解説を見た答えでは出ない
    expect(battleOf(20, 60, [first, first, first, first, { ...shown, waza: true }]).waza).toBe(false);
  });
  it("こうげきで あたえるダメージが、まもりで受けるダメージが変わる", () => {
    const first = { outcome: "first" as const, again: false, inputs: [1] };
    const miss = { outcome: "retry" as const, again: false, inputs: [2, 1] };
    expect(battleOf(10, 60, [first], { atk: 1.5 }).enemyHp).toBe(85);
    expect(battleOf(10, 60, [miss], { def: 0.6 }).myHp).toBe(54);
    const p = powerOfTrain({ kuku: 250, warizan: 250, tashizan: 250 });
    expect(p).toMatchObject({ atk: 1.5, def: 0.6, hp: 30 });
  });
});

describe("未来の大陸と真の姿", () => {
  const runs = (ids: string[]): Record<string, Run> => Object.fromEntries(ids.map((id) => [id, { ...newRun(id), medal: true }]));
  const home = DUNGEONS.filter((d) => !d.land && d.id !== "ura").map((d) => d.id);
  const first = DUNGEONS.findIndex((d) => d.land === "mirai");
  it("はじまりの大陸の10のメダルで、未来の大陸がひらく", () => {
    expect(isOpen(runs(home.slice(0, 9)), first)).toBe(false);
    expect(isOpen(runs(home), first)).toBe(true);
    expect(isOpen(runs(home), first + 1)).toBe(false);
    expect(isOpen(runs([...home, DUNGEONS[first].id]), first + 1)).toBe(true);
  });

  let store: Store;
  let monster: Monster;
  let n = 0;
  beforeEach(async () => {
    store = new Store(new AppDB(`f${n++}`));
    monster = await store.chooseEgg("hidamo");
  });
  it("しゅぎょうで正解すると数がたまり、冒険ではたまらない", async () => {
    const s = await store.startSession(monster, { unit: "kuku", level: 1, dans: [3], count: 5 });
    for (let i = 0; i < 3; i++) await store.finishQuestion(s.id, i, { inputs: [1], outcome: "first", hintSteps: 0, elapsedMs: 900, rushed: false });
    await store.finishQuestion(s.id, 3, { inputs: [1, 2], outcome: "explained", hintSteps: 0, elapsedMs: 900, rushed: false });
    expect((await store.db.monsters.get(monster.id))!.train).toEqual({ kuku: 3 });
    const a = await store.startSession(monster, { unit: "kuku", level: 1, dans: [3], count: 5, mode: "adventure", dungeon: "kuku", floor: 1 });
    await store.finishQuestion(a.id, 0, { inputs: [1], outcome: "first", hintSteps: 0, elapsedMs: 900, rushed: false });
    expect((await store.db.monsters.get(monster.id))!.train).toEqual({ kuku: 3 });
  });
  it("しゅぎょうの力が、次のバトルの記録に入る", async () => {
    await store.db.monsters.update(monster.id, { train: { kuku: 60, warizan: 25 } });
    const m = (await store.db.monsters.get(monster.id))!;
    const s = await store.startSession(m, { unit: "kuku", level: 1, dans: [3], count: 5 });
    expect(s).toMatchObject({ atk: 1.1, def: 0.96, waza: { kuku: 4, warizan: 3 } });
  });
  it("真の姿は、メダルがないといどめない。勝つと真のメダルで、洞くつの進み具合はそのまま", async () => {
    expect(await store.startTrue(monster, "kuku")).toBeNull();
    await store.db.adventure.put({ ...newRun("kuku"), medal: true, clears: 1, at: 40, key: true });
    const s = (await store.startTrue(monster, "kuku"))!;
    expect(s).toMatchObject({ trueBoss: true, boss: true, enemy: "rantanta" });
    expect(s.questions.length).toBe(60);
    // 真の姿は Lv13。レベルが 足りないと 勝てないので、育てた モンスターで いどむ
    const strong = { ...monster, xp: 4000 };
    const s2 = (await store.startTrue(strong, "kuku"))!;
    expect(s2.team![0].level).toBeGreaterThan(s2.foe!.level);
    let cur = s2;
    for (let turn = 0; !cur.endedAt && turn < 99; turn++) {
      for (let k = 0; k < 4 && cur.index < cur.questions.length; k++) {
        await store.finishQuestion(s2.id, cur.index, { inputs: [1], outcome: "first", hintSteps: 0, elapsedMs: 900, rushed: false, turn });
        cur = (await store.session(s2.id))!;
      }
      cur = (await store.endTurn(s2.id, turn))!;
    }
    expect((await store.session(s.id))!.endedAt).toBeTruthy();
    const r = await store.finishFloor(s2.id);
    expect(r?.result.kind).toBe("true");
    const run = (await store.db.adventure.get("kuku"))!;
    expect(run).toMatchObject({ trueMedal: true, trueClears: 1, at: 40, key: true, medal: true });
    // 2回呼んでも1回分
    await store.finishFloor(s2.id);
    expect((await store.db.adventure.get("kuku"))!.trueClears).toBe(1);
  });
});

describe("称号", () => {
  it("名前がかぶらず、条件を満たすともらえる", () => {
    expect(new Set(TITLES.map((t) => t.id)).size).toBe(TITLES.length);
    const ctx = { train: { kuku: 120 }, runs: { kuku: { ...newRun("kuku"), medal: true, trueMedal: true } }, friends: 12, bond: 3, bondMax: 9, questions: 300, days: 5 };
    const got = TITLES.filter((t) => t.got(ctx)).map((t) => t.id);
    expect(got).toEqual(expect.arrayContaining(["first", "train50", "m-kuku", "medal1", "true1", "friend10"]));
    expect(got).not.toContain("home10");
  });
});
