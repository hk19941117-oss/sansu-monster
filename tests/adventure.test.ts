import { describe, expect, it } from "vitest";
import { afterFloor, caveOf, DUNGEONS, fightSetting, floorSetting, FLOORS, isOpen, newRun, placeOf, rankOf, step, type Dir, type Dungeon, type Run } from "../src/engine/adventure";
import { battleOf, powerOf, timeOf } from "../src/engine/battle";
import { ENEMIES } from "../src/monsters/catalog";
import { THINGS } from "../src/monsters/things";
import { UNITS } from "../src/engine/units";

/** 入口からある場所までの道順（十字の向きの並び） */
const route = (d: Dungeon, goal: number, from0?: number): Dir[] => {
  const c = caveOf(d);
  const s0 = from0 ?? c.start;
  const from = new Map<number, [number, Dir]>([[s0, [-1, "up"]]]);
  const q = [s0];
  while (q.length) {
    const i = q.shift()!;
    for (const [n, dir] of [[i - 1, "left"], [i + 1, "right"], [i - c.w, "up"], [i + c.w, "down"]] as [number, Dir][])
      if (!from.has(n) && c.tiles[n] !== "wall") (from.set(n, [i, dir]), q.push(n));
  }
  const dirs: Dir[] = [];
  for (let i = goal; i !== s0; i = from.get(i)![0]) dirs.unshift(from.get(i)![1]);
  return dirs;
};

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
  /** 入口から、通れるところだけで行けるマス */
  const reach = (d: Dungeon, pass: (t: string) => boolean) => {
    const c = caveOf(d);
    const seen = new Set([c.start]);
    const q = [c.start];
    while (q.length) {
      const i = q.shift()!;
      for (const n of [i - 1, i + 1, i - c.w, i + c.w]) if (n >= 0 && n < c.tiles.length && !seen.has(n) && pass(c.tiles[n])) (seen.add(n), q.push(n));
    }
    return seen;
  };
  it("洞くつの迷路は、ダンジョンごとにいつも同じ。かぎはとびらを通らずに取れ、ボスへはとびらを通らないと行けない", () => {
    for (const d of DUNGEONS) {
      const c = caveOf(d);
      const count = (t: string) => c.tiles.filter((x) => x === t).length;
      expect([count("start"), count("key"), count("door"), count("boss"), count("spring"), count("chest")]).toEqual([1, 1, 1, 1, 1, 2]);
      const noDoor = reach(d, (t) => t !== "wall" && t !== "door" && t !== "boss");
      expect(noDoor.has(c.tiles.indexOf("key"))).toBe(true);
      const boss = c.tiles.indexOf("boss");
      expect([boss - 1, boss + 1, boss - c.w, boss + c.w].filter((n) => c.tiles[n] !== "wall").map((n) => c.tiles[n])).toEqual(["door"]);
      expect(reach(d, (t) => t !== "wall").has(boss)).toBe(true);
      expect(caveOf(d)).toBe(c);
    }
    expect(caveOf(DUNGEONS[0]).tiles).not.toEqual(caveOf(DUNGEONS[1]).tiles);
  });
  it("壁では止まり、ゆかを歩くとときどきモンスターに出会う。バトルが終わるまでは歩けない", () => {
    const d = DUNGEONS[0];
    let r: Run = newRun(d.id);
    expect(step(r, d, "up", 80, () => 0).event).toBe("wall");
    let met = 0;
    // 右手を壁につけて歩く（ボスととびらは壁と同じにあつかう）
    const order: Dir[] = ["up", "right", "down", "left"];
    let face = 1;
    for (let i = 0; i < 600 && met < 3; i++) {
      for (const turn of [1, 0, -1, 2]) {
        const dir = order[(face + turn + 4) % 4];
        const s = step(r, d, dir, 80, () => 0.5);
        if (s.event === "wall" || s.event === "locked" || s.event === "boss") continue;
        face = (face + turn + 4) % 4;
        if (s.event === "encounter") {
          met++;
          expect(step(s.run, d, "up", 80, () => 0.5).event).toBe("busy");
          r = afterFloor(s.run, false, "win", 60).run;
        } else r = s.run;
        break;
      }
    }
    expect(met).toBe(3);
    expect(placeOf(r, d)).toMatchObject({ wins: 3, fight: null });
    expect(r.hp).toBe(60);
  });
  it("かぎがないと、とびらは開かない。かぎを取ると開き、ボスと出会う", () => {
    const d = DUNGEONS[2];
    const c = caveOf(d);
    const walk = (r: Run, dirs: Dir[]) => {
      let last = "";
      for (const dir of dirs) {
        let s = step(r, d, dir, 80, () => 0.99);
        if (s.event === "encounter") s = { ...s, run: afterFloor(s.run, false, "win", 80).run };
        if (s.event === "unlock") s = step(s.run, d, dir, 80, () => 0.99);
        r = s.run;
        last = s.event;
      }
      return { r, last };
    };
    const toBoss = route(d, c.tiles.indexOf("boss"));
    const locked = step(walk(newRun(d.id), toBoss.slice(0, -2)).r, d, toBoss.at(-2)!, 80, () => 0.99);
    expect(locked.event).toBe("locked");
    const got = walk(newRun(d.id), route(d, c.tiles.indexOf("key")));
    expect([got.last, got.r.key]).toEqual(["key", true]);
    const back = { ...got.r, at: null };
    const end = walk(back, toBoss);
    expect([end.last, end.r.fight, end.r.door]).toEqual(["boss", "boss", true]);
  });
  it("たからばこはやくそう（HP＋20）で、1回だけ。いずみはHPぜんぶ", () => {
    const d = DUNGEONS[0];
    const c = caveOf(d);
    const chest = c.tiles.indexOf("chest");
    const dirs = route(d, chest);
    let r: Run = { ...newRun(d.id), at: chest - ({ left: -1, right: 1, up: -c.w, down: c.w }[dirs.at(-1)!]), hp: 30 };
    const s = step(r, d, dirs.at(-1)!, 80, () => 0.99);
    expect([s.event, s.run.hp, s.heal]).toEqual(["chest", 50, 20]);
    r = { ...s.run, at: r.at };
    expect(step(r, d, dirs.at(-1)!, 80, () => 0.99).event).not.toBe("chest");
    const sp = c.tiles.indexOf("spring");
    const sd = route(d, sp).at(-1)!;
    const near = { ...newRun(d.id), hp: 10, at: sp - ({ left: -1, right: 1, up: -c.w, down: c.w }[sd]) };
    expect(step(near, d, sd, 80, () => 0.99)).toMatchObject({ event: "spring", heal: 70, run: { hp: 80 } });
  });
  it("ボスに勝つとメダル、入口からやり直し。負けると入口へ（かぎはそのまま）。とちゅうならバトルが残る", () => {
    const r = { ...newRun("kuku"), at: 40, key: true, door: true, opened: [12], fight: "boss" as const, hp: 40, wins: 4 };
    expect(afterFloor(r, true, "win", 10).run).toMatchObject({ at: null, key: false, door: false, opened: [], hp: null, medal: true, clears: 1, wins: 0 });
    expect(afterFloor({ ...r, fight: "enemy" }, false, "rest", 0).run).toMatchObject({ at: null, key: true, opened: [12], hp: null, fight: null, medal: false });
    expect(afterFloor({ ...r, fight: "enemy" }, false, null, 30).run).toMatchObject({ at: 40, fight: "enemy", hp: 30 });
  });
  it("ボスをたおすたびに強さ★が上がる。制限時間が短く、ダメージが大きく、問題もむずかしく", () => {
    const d = DUNGEONS[0];
    const r = (clears: number): Run => ({ ...newRun(d.id), clears, fight: "enemy", at: 20 });
    expect([0, 1, 2, 9].map((c) => rankOf(d, r(c)))).toEqual([0, 1, 2, 4]);
    expect([timeOf(0), timeOf(1), timeOf(4)]).toEqual([1, 0.9, 0.6]);
    expect([powerOf(0), powerOf(1), powerOf(4)]).toEqual([1, 1.5, 2]);
    const w = DUNGEONS[2]; // わり算
    const rw = (clears: number): Run => ({ ...newRun(w.id), clears, fight: "enemy", at: 20 });
    expect(fightSetting(w, rw(0)).level).toBe(1);
    expect(fightSetting(w, rw(1)).level).toBe(2);
    expect(fightSetting(w, rw(2))).toMatchObject({ level: 3, count: 5 });
    expect(battleOf(5, 100, [{ outcome: "explained", again: false }], { power: 1.5 }).myHp).toBe(85);
  });
  it("うらのダンジョンは、10のメダルがそろうと開き、はじめから★5", () => {
    const ura = DUNGEONS.findIndex((d) => d.id === "ura");
    expect(ura).toBe(10);
    const runs = Object.fromEntries(DUNGEONS.slice(0, 10).map((d) => [d.id, { ...newRun(d.id), medal: true }]));
    expect(isOpen(runs, ura)).toBe(true);
    expect(isOpen({ ...runs, mix: newRun("mix") }, ura)).toBe(false);
    expect(rankOf(DUNGEONS[ura], undefined)).toBe(4);
  });
  it("前の作り（すごろく）の記録は、入口から始める", () => {
    const old = { ...newRun("kuku"), at: undefined, pos: 12, fight: undefined, floor: 3 } as Run;
    expect(placeOf(old, DUNGEONS[0])).toMatchObject({ at: caveOf(DUNGEONS[0]).start, fight: null });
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
  // 冒険は 時間で区切る ターン：1ターンに 3問 答えてから ターンを おえる
  const solve = async (store: Store, id: string, outcome: "first" | "explained") => {
    let cur = (await store.session(id))!;
    for (let turn = 0; !cur.endedAt && turn < 99; turn++) {
      for (let k = 0; k < 3 && cur.index < cur.questions.length; k++) {
        await store.finishQuestion(id, cur.index, { inputs: [1], outcome, hintSteps: 0, elapsedMs: 900, rushed: false, turn });
        cur = (await store.session(id))!;
      }
      cur = (await store.endTurn(id, turn))!;
    }
  };
  /** 右手を壁につけて歩く。出会ったらバトルして、ボスに勝つまで */
  it("洞くつを歩いて、出会ったモンスターとたたかい、かぎを取ってボスに勝つとメダル。同じバトルを2回数えない", async () => {
    const store = new Store(new AppDB("adv1"));
    // ターン制：レベルが 足りないと 勝てないので、しっかり 育てておく
    const m0 = await store.chooseEgg("hidamo");
    await store.db.monsters.update(m0.id, { xp: 2600 });
    const m = (await store.db.monsters.get(m0.id))!;
    const d = DUNGEONS[2];
    const c = caveOf(d);
    let battles = 0;
    let medal = false;
    const fight = async () => {
      expect((await store.step("warizan", "up", 80)).event).toBe("busy");
      const s = await store.startFloor(m, "warizan");
      await solve(store, s.id, "first");
      const res = (await store.finishFloor(s.id))!;
      expect(await store.finishFloor(s.id)).toEqual(res);
      battles++;
      if (res.result.kind === "medal") {
        expect([s.boss, s.enemy, res.run.medal]).toEqual([true, "asagaon", true]);
        medal = true;
      } else expect(res.result.kind).toBe("next");
    };
    const walk = async (dirs: Dir[]) => {
      for (const dir of dirs) {
        let ev = (await store.step("warizan", dir, 80)).event;
        if (ev === "unlock") ev = (await store.step("warizan", dir, 80)).event;
        if (ev === "encounter" || ev === "boss") await fight();
      }
    };
    await walk(route(d, c.tiles.indexOf("key")));
    expect((await store.runs()).warizan.key).toBe(true);
    await walk(route(d, c.tiles.indexOf("boss"), c.tiles.indexOf("key")));
    expect(medal).toBe(true);
    expect(battles).toBeGreaterThan(2);
    expect((await store.runs()).warizan.medal).toBe(true);
    expect((await store.seen()).has("asagaon")).toBe(true);
  });
  it("HPが0になったら入口から", async () => {
    const store = new Store(new AppDB("adv2"));
    const m = await store.chooseEgg("mebumo");
    const dirs: Dir[] = ["right", "down", "left", "up"];
    for (let i = 0; i < 500; i++) {
      const s = await store.step("kuku", dirs[i % 4], 50);
      if (s.event === "encounter") break;
    }
    const s = await store.startFloor(m, "kuku");
    // 時間で区切る ターン：答えられないまま ターンが おわるたびに 相手が こうげきしてくる
    await store.finishQuestion(s.id, 0, { inputs: [1], outcome: "explained", hintSteps: 0, elapsedMs: 900, rushed: false, turn: 0 });
    for (let t = 0; t < 99 && !(await store.session(s.id))!.endedAt; t++) await store.endTurn(s.id, t);
    // 同じ ターンを 2回 おえても 数えない
    const ended = (await store.session(s.id))!;
    expect(await store.endTurn(s.id, 0)).toMatchObject({ turns: ended.turns });
    expect((await store.finishFloor(s.id))!.result.kind).toBe("fail");
    const run = (await store.runs()).kuku;
    expect(placeOf(run, DUNGEONS[0])).toMatchObject({ at: caveOf(DUNGEONS[0]).start, fight: null });
  });
});

describe("手持ちを 自由に えらぶ", () => {
  it("さいしょの モンスターを 入れなくても よい。手持ちに 入った モンスターだけが 育つ", async () => {
    const store = new Store(new AppDB("lineup1"));
    const m0 = await store.chooseEgg("mebumo");
    await store.db.monsters.update(m0.id, { friends: ["nejineji", "gearon", "enpitsun"], partner: "nejineji", friendTotal: { nejineji: 100, gearon: 100, enpitsun: 100 } });
    await store.setParty(m0.id, ["gearon", "enpitsun", "nejineji", "me"]);
    let m = (await store.db.monsters.get(m0.id))!;
    // 3体まで。4つ目は 入らない
    expect(m.lineup).toEqual(["gearon", "enpitsun", "nejineji"]);
    // 1体は ひつよう
    await store.setParty(m0.id, []);
    expect((await store.db.monsters.get(m0.id))!.lineup).toEqual(["gearon", "enpitsun", "nejineji"]);
    await store.setParty(m0.id, ["gearon"]);
    m = (await store.db.monsters.get(m0.id))!;
    const dirs: Dir[] = ["right", "down", "left", "up"];
    for (let i = 0; i < 500; i++) if ((await store.step("kuku", dirs[i % 4], 50)).event === "encounter") break;
    const s = await store.startFloor(m, "kuku");
    expect(s.team!.map((t) => t.id)).toEqual(["gearon"]);
    await store.finishQuestion(s.id, 0, { inputs: [1], outcome: "first", hintSteps: 0, elapsedMs: 900, rushed: false, turn: 0 });
    const after = (await store.db.monsters.get(m0.id))!;
    expect(after.xp).toBe(m.xp);
    expect(after.friendTotal!.gearon).toBeGreaterThan(100);
    // いっしょ（partner）でも、手持ちに いなければ 育たない
    expect(after.friendTotal!.nejineji).toBe(100);
    expect(after.friendXp?.nejineji ?? 0).toBe(0);
  });
});
