import "fake-indexeddb/auto";
import { describe, expect, it } from "vitest";
import { newRun } from "../src/engine/adventure";
import { doneSets, LINES, SETS, setsOf } from "../src/engine/collections";
import { equipped, GEAR, GEAR_BY_ID, hasGear, ownedGear, type GearCtx } from "../src/engine/gear";
import { dailyQuests, GOLD, questBoard, weekOf, weeklyQuest, type QRec } from "../src/engine/quests";
import { TITLES } from "../src/engine/titles";
import { ENEMY_IDS } from "../src/monsters/catalog";
import { heroHomeSvg } from "../src/ui/heroHome";
import { gearIcon } from "../src/ui/heroGear";
import { AppDB, Store } from "../src/storage/db";

const ctx = (x: Partial<GearCtx> = {}): GearCtx => ({ runs: {}, bought: [], sets: [], weeklies: 0, legend: false, ...x });

describe("ギルドの依頼", () => {
  it("毎日3つ。1つ目はいつも「自分の力で10問」。同じ日なら同じ、未来の大陸が開くまでは未来の依頼は出ない", () => {
    for (let d = 1; d <= 60; d++) {
      const day = `2027-01-${String((d % 28) + 1).padStart(2, "0")}`;
      const qs = dailyQuests(day, false);
      expect(qs).toHaveLength(3);
      expect(qs[0].id).toBe("self");
      expect(new Set(qs.map((q) => q.id)).size).toBe(3);
      expect(qs.some((q) => q.id === "future")).toBe(false);
      expect(dailyQuests(day, false).map((q) => q.id)).toEqual(qs.map((q) => q.id));
    }
  });
  it("週は月曜日から。同じ週なら同じ大依頼", () => {
    expect(weekOf("2026-12-24")).toBe("2026-12-21");
    expect(weekOf("2026-12-27")).toBe("2026-12-21");
    expect(weekOf("2026-12-28")).toBe("2026-12-28");
    expect(weeklyQuest(weekOf("2026-12-22")).id).toBe(weeklyQuest(weekOf("2026-12-26")).id);
  });
  it("進み具合は その日の記録から。目標で止まる", () => {
    const day = "2026-12-24";
    const recs: QRec[] = Array.from({ length: 14 }, () => ({ day, unit: "kuku" as const, outcome: "first" as const }));
    const b = questBoard(day, recs, [], false);
    expect(b.daily[0]).toMatchObject({ got: 10, done: true, claimed: false, gold: GOLD.daily });
    // きのうの記録は きょうの依頼に入らない
    expect(questBoard("2026-12-25", recs, [], false).daily[0].got).toBe(0);
  });
});

describe("そうび", () => {
  it("ぜんぶの そうびに 手に入れ方と見た目があり、きのけんは はじめから", () => {
    expect(new Set(GEAR.map((g) => g.id)).size).toBe(GEAR.length);
    expect(ownedGear(ctx())).toEqual(new Set(["w-wood"]));
    for (const g of GEAR) {
      expect(gearIcon(g)).toMatch(/^<svg/);
      expect(gearIcon(g)).not.toMatch(/NaN|undefined/);
    }
  });
  it("メダル・真のメダル・タワー・ずかん・毎週の依頼・伝説・買い物で 手に入る", () => {
    const runs = { kuku: { ...newRun("kuku"), medal: true }, tower: { ...newRun("tower"), best: 30 }, gyaku: { ...newRun("gyaku"), trueMedal: true } };
    const own = ownedGear(ctx({ runs, bought: ["s-pot"], sets: ["el-kusa"], weeklies: 1, legend: true }));
    for (const id of ["w-fire", "w-star", "s-sun", "s-pot", "h-flower", "h-cat", "w-sky"]) expect(own.has(id), id).toBe(true);
    expect(own.has("s-moon")).toBe(false);
    expect(hasGear(GEAR_BY_ID["s-moon"], ctx({ weeklies: 3 }))).toBe(true);
  });
  it("もっていない そうびは つけられない（けんは きのけんに もどる）", () => {
    const own = new Set(["w-wood", "s-pot"]);
    const e = equipped({ weapon: "w-sky", shield: "s-pot", helm: "h-crown" }, own);
    expect([e.weapon.id, e.shield?.id, e.helm]).toEqual(["w-wood", "s-pot", null]);
  });
  it("どんな組み合わせでも 主人公の絵が こわれない", () => {
    const look = { hair: 4, hairColor: 1, skin: 2, clothes: 3 };
    for (const g of GEAR) {
      const svg = heroHomeSvg(look, "t", { [g.slot]: g.look });
      expect(svg).not.toMatch(/NaN|undefined/);
    }
  });
});

describe("ずかんの コンプリート", () => {
  it("ぞくせい9つと ぜんぶ。どのモンスターも どこかの ぞくせいに入る", () => {
    expect(SETS).toHaveLength(10);
    const els = SETS.filter((s) => s.id.startsWith("el-")).flatMap((s) => s.members);
    expect(new Set(els).size).toBe(ENEMY_IDS.length);
    expect(LINES.length).toBeGreaterThan(10);
    expect(doneSets(new Set())).toEqual([]);
    expect(doneSets(new Set(ENEMY_IDS))).toHaveLength(10);
    expect(setsOf(new Set(ENEMY_IDS.slice(0, 3))).find((p) => p.set.id === "seen-all")?.got).toBe(3);
  });
  it("コンプリートの称号", () => {
    const base = { train: undefined, runs: {}, friends: 0, bond: 0, bondMax: 10, questions: 0, days: 0 };
    const t = TITLES.find((x) => x.id === "z-kusa")!;
    expect(t.got({ ...base, sets: ["el-kusa"] })).toBe(true);
    expect(t.got(base)).toBe(false);
  });
});

describe("保存：依頼・どうぐや・伝説", () => {
  const at = (d: number, h = 10, m = 0) => new Date(2026, 11, d, h, m);
  const r = (outcome: "first" | "retry" | "hint" | "explained") => ({ inputs: [1], outcome, hintSteps: outcome === "hint" ? 1 : 0, elapsedMs: 900, rushed: false });
  it("依頼を たっせいすると ゴールド。2回は もらえない。ゴールドで買える", async () => {
    const store = new Store(new AppDB("yq1"));
    const m = await store.chooseEgg("hidamo", at(24));
    const s = await store.startSession(m, { unit: "kuku", level: 1, dans: [2, 3, 4, 5, 6, 7, 8, 9], count: 10 }, Math.random, at(24));
    for (let i = 0; i < 10; i++) await store.finishQuestion(s.id, i, r("first"), at(24, 10, i), () => 0.99);
    const g = await store.guild(at(24, 11));
    expect(g.board.daily[0].done).toBe(true);
    expect(await store.claimQuest(g.board.daily[0].key, at(24, 11))).toBe(GOLD.daily);
    expect(await store.claimQuest(g.board.daily[0].key, at(24, 11))).toBe(0);
    expect((await store.guild(at(24, 11))).gold).toBe(GOLD.daily);
    expect(await store.claimQuest(g.board.weekly.key, at(24, 11))).toBe(0);
    await store.load(at(24, 11));
    expect(await store.buy("w-bronze")).toBe(false);
    expect(await store.buy("s-pot")).toBe(false);
    await store.saveSettings({ ...(await store.settingsNow()), gold: 100 });
    expect(await store.buy("s-pot")).toBe(true);
    expect(await store.buy("s-pot")).toBe(false);
    expect((await store.settingsNow()).gold).toBe(80);
    expect(ownedGear(await store.gearCtx()).has("s-pot")).toBe(true);
    // ホームに「新しいそうび」が出て、見たら消える
    const snap = await store.load(at(24, 12));
    expect(snap.newGear).toEqual(["s-pot"]);
    await store.seeGear();
    expect((await store.load(at(24, 12))).newGear).toEqual([]);
  });
  it("伝説：成長期でないと なれない。条件がそろうと なれて、さいごの すがたになる", async () => {
    const store = new Store(new AppDB("yq2"));
    const m = await store.chooseEgg("hidamo", at(20));
    expect(await store.legendState(m)).toBeNull();
    expect(await store.becomeLegend(m.id)).toBeNull();
    await store.db.monsters.update(m.id, { seenStage: "growth", branch: "sera", xp: 50 + 3000 });
    await store.db.evolutions.put({ id: `${m.id}:growth`, monsterId: m.id, at: at(20).toISOString(), from: "baby", to: "growth:sera", kind: "normal" } as never);
    const g = (await store.load()).monster!;
    const st = await store.legendState(g);
    expect(st?.levelOk).toBe(true);
    expect(st?.others.map((o) => o.branch)).toEqual(["garu", "ruka"]);
    expect(st?.ready).toBe(false);
    expect(await store.becomeLegend(m.id)).toBeNull();
  });
});

import { doneSetsBefore as before0, SETS as SETS0 } from "../src/engine/collections";
describe("モンスターが ふえても、前の コンプリートは のこる", () => {
  it("ふえる前の モンスターを ぜんぶ 見ていれば、コンプリートあつかい", () => {
    const all = SETS0.find((s) => s.id === "seen-all")!;
    const old = new Set(all.members.filter((m) => !["sorobanba", "dorirumasutaa"].includes(m)).filter((m) => !/^(sorobanba|mushimeganen|hakarin|uwabakki|chikyuugin|enogun|kenhamon|sutoppun|taburetta|shokkanta|himawarin|kamihikoki|kesshourin|tetsuboun|dorirun|sorobanou|oomeganen|hakarikingu|uwabakingu|aasudoomu|nijienogun|kenhamoon|sutoppumasutaa|gigataburetta|shokkanou|oohimawarion|jettohikoki|kesshoukuiin|takatetsuboun|dorirumasutaa)$/.test(m)));
    expect(before0(old)).toContain("seen-all");
    old.delete("moyan");
    expect(before0(old)).not.toContain("seen-all");
  });
});
