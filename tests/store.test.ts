import "fake-indexeddb/auto";
import { beforeEach, describe, expect, it } from "vitest";
import { friendGrowthOf, growthOf, outcomeOf, xpFor } from "../src/engine/progress";
import type { Outcome, PracticeSetting } from "../src/engine/types";
import { AppDB, friendTotalOf, Store, type Monster } from "../src/storage/db";

const setting: PracticeSetting = { unit: "kuku", level: 1, dans: [7], count: 5 };
const at = (d: number, m = 0) => new Date(2026, 11, d, 10, m);
let store: Store;
let monster: Monster;
let n = 0;
const r = (outcome: Outcome, rushed = false) => ({ inputs: [1], outcome, hintSteps: outcome === "hint" ? 1 : 0, elapsedMs: 900, rushed });

beforeEach(async () => {
  store = new Store(new AppDB(`t${n++}`));
  monster = await store.chooseEgg("hidamo", at(1));
});

describe("経験値と成長", () => {
  it("初回正解・再挑戦・ヒント利用は同じ点、解説の確認は半分", () => {
    expect((["first", "retry", "hint", "explained"] as const).map((o) => xpFor("fact", o, 0, false))).toEqual([10, 10, 10, 5]);
  });
  it("同じ問題は1日3回まで。急いだ誤答の問題には入らない", () => {
    expect([0, 1, 2, 3].map((k) => xpFor("fact", "first", k, false))).toEqual([10, 10, 10, 0]);
    expect(xpFor("fact", "retry", 0, true)).toBe(0);
  });
  it("わざとまちがえてから正解しても、1回で正解した時より多くならない", () => {
    expect(xpFor("fact", "explained", 0, false)).toBeLessThanOrEqual(xpFor("fact", "first", 0, false));
  });
  it("卵は5問でかえり、かえってから63問でレベル10になる", () => {
    expect(growthOf(40).stage).toBe("egg");
    expect(growthOf(50)).toMatchObject({ stage: "baby", level: 1, into: 0, need: 50 });
    expect(growthOf(50 + 620).level).toBe(9);
    expect(growthOf(50 + 630).level).toBe(10);
  });
  it("経験値が増えて、レベルが下がることはない", () => {
    for (let x = 0; x < 5000; x++) expect(growthOf(x + 1).level).toBeGreaterThanOrEqual(growthOf(x).level);
  });
  it("解答状況の分け方", () => {
    expect(outcomeOf({ tries: 1, hintSteps: 0, explained: false })).toBe("first");
    expect(outcomeOf({ tries: 2, hintSteps: 0, explained: false })).toBe("retry");
    expect(outcomeOf({ tries: 2, hintSteps: 1, explained: false })).toBe("hint");
    expect(outcomeOf({ tries: 3, hintSteps: 2, explained: true })).toBe("explained");
  });
});

describe("保存", () => {
  it("1問ごとに残り、開き直すと続きから始められる", async () => {
    const s = await store.startSession(monster, setting, Math.random, at(1));
    await store.finishQuestion(s.id, 0, r("first"), at(1));
    await store.finishQuestion(s.id, 1, r("hint"), at(1, 1));
    const again = new Store(new AppDB(store.db.name));
    const snap = await again.load();
    expect(snap.open).toMatchObject({ id: s.id, index: 2, questions: s.questions });
    expect(snap.monster?.xp).toBe(20);
  });
  it("同時に2回押されても、記録は1つ", async () => {
    const s = await store.startSession(monster, setting, Math.random, at(1));
    await Promise.all([1, 2, 3].map(() => store.finishQuestion(s.id, 0, r("first"), at(1))));
    expect((await store.attemptsOf(s.id)).length).toBe(1);
    expect((await store.load()).monster?.xp).toBe(10);
  });
  it("モンスターの経験値は、いつも解答記録の合計と同じ", async () => {
    for (let d = 1; d <= 4; d++) {
      const s = await store.startSession((await store.load()).monster!, { ...setting, count: 30 }, Math.random, at(d));
      for (let i = 0; i < 30; i++) await store.finishQuestion(s.id, i, r((["first", "retry", "hint", "explained"] as const)[i % 4]), at(d, i));
      await store.endSession(s.id, at(d, 40));
    }
    const sum = (await store.db.attempts.toArray()).reduce((x, a) => x + a.xp, 0);
    expect((await store.load()).monster?.xp).toBe(sum);
  });
  it("前の日に自力でできなかった問題を、後日の1回目に自力で正解した時だけ「できるようになった」", async () => {
    const one = async (day: number, o: Outcome, m = 0) => {
      const s = await store.startSession(monster, setting, () => 0.5, at(day, m));
      return (await store.finishQuestion(s.id, 0, r(o), at(day, m)))!.selfSolvedLater;
    };
    expect(await one(1, "hint")).toBe(false);
    expect(await one(1, "first", 5)).toBe(false);
    expect(await one(2, "first")).toBe(false); // 前日の最後は自力正解だった
    expect(await one(3, "explained")).toBe(false);
    expect(await one(4, "first")).toBe(true);
    expect(await one(4, "first", 5)).toBe(false);
  });
  it("卵がかえるのは1回だけで、根拠の問題数が記録と合う", async () => {
    const s = await store.startSession(monster, setting, Math.random, at(1));
    for (let i = 0; i < 4; i++) await store.finishQuestion(s.id, i, r("retry"), at(1, i));
    expect(await store.hatchIfReady(monster.id)).toBeNull();
    await store.finishQuestion(s.id, 4, r("first"), at(1, 5));
    expect((await store.hatchIfReady(monster.id))?.evidence).toEqual({ questions: 5, days: 1 });
    expect(await store.hatchIfReady(monster.id)).toBeNull();
  });
  it("新しい学習を始めても、記録は消えない。終わった学習には書き足せない", async () => {
    const a = await store.startSession(monster, setting, Math.random, at(1));
    await store.finishQuestion(a.id, 0, r("first"), at(1));
    await store.startSession(monster, setting, Math.random, at(1, 3));
    expect(await store.finishQuestion(a.id, 1, r("first"), at(1, 4))).toBeNull();
    expect(await store.db.attempts.count()).toBe(1);
  });
  it("書き出しに全部入り、消去で空になる", async () => {
    const s = await store.startSession(monster, setting, Math.random, at(1));
    await store.finishQuestion(s.id, 0, r("first"), at(1));
    const out = JSON.parse(JSON.stringify(await store.exportAll()));
    expect(out).toMatchObject({ app: "sansu-monster", dataVersion: 3 });
    expect([out.learning.attempts.length, out.learning.sessions.length, out.raising.monsters.length]).toEqual([1, 1, 1]);
    await store.wipe();
    expect((await store.load()).monster).toBeNull();
  });
  it("勝つと、たまに相手が仲間になりたがる。はいで仲間になり、いっしょにたたかう仲間に選べる", async () => {
    const store = new Store(new AppDB("friend1"));
    const m = await store.chooseEgg("hidamo");
    const win = async (rng: number) => {
      const s = await store.startSession(m, { unit: "kuku", level: 1, dans: [2], count: 5 });
      for (let i = 0; i < 5; i++) await store.finishQuestion(s.id, i, { inputs: [1], outcome: "first", hintSteps: 0, elapsedMs: 900, rushed: false }, new Date(), () => rng);
      return (await store.session(s.id))!;
    };
    expect((await win(0.99)).invite).toBeUndefined();
    const s = await win(0);
    expect(s.invite).toBe(s.enemy);
    expect(await store.answerInvite(s.id, true)).toBe(s.enemy);
    expect(await store.answerInvite(s.id, true)).toBeNull();
    let me = (await store.load()).monster!;
    expect(me.friends).toEqual([s.enemy]);
    await store.setPartner(me.id, s.enemy);
    me = (await store.load()).monster!;
    expect(me.partner).toBe(s.enemy);
    // 仲間でないモンスターは選べない
    await store.setPartner(me.id, "nejineji" === s.enemy ? "yakanta" : "nejineji");
    expect((await store.load()).monster!.partner).toBe(s.enemy);
    const n = await win(0);
    if (n.enemy === s.enemy) expect(n.invite).toBeUndefined();
    const no = (await win(0));
    if (no.invite) expect(await store.answerInvite(no.id, false)).toBeNull();
  });
  it("仲間のレベルは Lv1 から、自分のモンスターと同じ ふえ方で上がる", () => {
    expect([friendGrowthOf(0).level, friendGrowthOf(49).level, friendGrowthOf(50).level, friendGrowthOf(50 + 55).level]).toEqual([1, 1, 2, 3]);
  });
  it("いっしょにたたかう仲間にも経験値が入り、たまるとバトルのあとで進化する。進化しない仲間はそのまま", async () => {
    const store = new Store(new AppDB("friend2"));
    const m = await store.chooseEgg("mebumo");
    await store.db.monsters.update(m.id, { friends: ["nejineji", "gearon"], partner: "nejineji", friendXp: { nejineji: 280 } });
    const win = async () => {
      const me = (await store.load()).monster!;
      const s = await store.startSession(me, { unit: "kuku", level: 3, dans: [], count: 5 });
      for (let i = 0; i < 5; i++) await store.finishQuestion(s.id, i, { inputs: [1], outcome: "first", hintSteps: 0, elapsedMs: 900, rushed: false }, new Date(), () => 0.99);
      return (await store.session(s.id))!;
    };
    const s = await win();
    expect(s.friendEvolved).toEqual({ from: "nejineji", to: "boruton" });
    let me = (await store.load()).monster!;
    // 仲間のレベル：前の版の280に、今回の経験値を足した合計で決まり、進化しても引きつぐ
    expect(me.friendTotal?.nejineji).toBeUndefined();
    expect(me.friendTotal?.boruton).toBeGreaterThan(280);
    expect(friendGrowthOf(friendTotalOf(me, "boruton")).level).toBeGreaterThan(friendGrowthOf(280).level - 1);
    if (friendGrowthOf(me.friendTotal!.boruton!).level > friendGrowthOf(280).level) expect(s.friendLevelUp?.id).toBe("boruton");
    expect([me.friends, me.partner, me.friendXp?.boruton, me.xp > m.xp]).toEqual([["boruton", "gearon"], "boruton", 0, true]);
    expect((await store.seen()).has("boruton")).toBe(true);
    await store.setPartner(me.id, "gearon");
    await store.db.monsters.update(me.id, { friendXp: { ...me.friendXp, gearon: 900 } });
    expect((await win()).friendEvolved).toBeUndefined();
    me = (await store.load()).monster!;
    expect(me.friends).toEqual(["boruton", "gearon"]);
  });
  it("きょうのたまごは、その日に10問正解するとかえって仲間になる。1日1こ。中みは日ごとに決まる", async () => {
    const store = new Store(new AppDB("daily1"));
    const m = await store.chooseEgg("hidamo");
    const day = new Date("2026-12-24T10:00:00+09:00");
    const egg = (await store.dailyEgg(m, day))!;
    expect(egg).toMatchObject({ count: 0, need: 10, hatched: false });
    expect((await store.dailyEgg(m, day))!.id).toBe(egg.id);
    expect(await store.hatchDaily(day)).toBeNull();
    const s = await store.startSession(m, { unit: "kuku", level: 3, dans: [], count: 12 }, Math.random, day);
    for (let i = 0; i < 10; i++) await store.finishQuestion(s.id, i, { inputs: [1], outcome: "first", hintSteps: 0, elapsedMs: 900, rushed: false }, day, () => 0.99);
    expect((await store.dailyEgg(m, day))!.count).toBe(10);
    expect(await store.hatchDaily(day)).toBe(egg.id);
    expect(await store.hatchDaily(day)).toBeNull();
    const me = (await store.load(day)).monster!;
    expect(me.friends).toContain(egg.id);
    expect((await store.dailyEgg(me, day))!.hatched).toBe(true);
    const next = (await store.dailyEgg(me, new Date("2026-12-25T10:00:00+09:00")))!;
    expect(next).toMatchObject({ count: 0, hatched: false });
    expect(next.id).not.toBe(egg.id);
  });
});
