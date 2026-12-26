import "fake-indexeddb/auto";
import { describe, expect, it } from "vitest";
import { AppDB, Store } from "../src/storage/db";
import { newRun } from "../src/engine/adventure";
import { ownedGear } from "../src/engine/gear";
import { TITLES } from "../src/engine/titles";

describe("第2章（ダンジョンの 挑み直し）", () => {
  it("第1章の メダルは 記録に のこり、ダンジョンは はじめから。そうび・称号・ゴールドは なくならない", async () => {
    const store = new Store(new AppDB("ch2a"));
    await store.chooseEgg("hidamo");
    await store.db.adventure.bulkPut([
      { ...newRun("kuku"), medal: true, trueMedal: true, clears: 3 },
      { ...newRun("gyaku"), medal: true, clears: 1 },
      { ...newRun("warizan"), at: 40, key: true },
      { ...newRun("tower"), best: 12 },
    ]);
    const news = await store.startChapter2();
    expect(news).toEqual({ medals: 2, trues: 1, gold: 200 });
    // 2回目は 何もしない
    expect(await store.startChapter2()).toBeNull();
    const runs = await store.runs();
    expect(Object.keys(runs).sort()).toEqual(["tower"]);
    expect(runs.tower.best).toBe(12);
    const old = await store.chapter1Runs();
    expect(Object.keys(old).sort()).toEqual(["gyaku", "kuku"]);
    expect(old.kuku).toMatchObject({ medal: true, trueMedal: true, clears: 3 });
    const st = await store.settingsNow();
    expect(st).toMatchObject({ chapter: 2, gold: 200, chapterNews: news });
    // そうび：第1章の メダルで もらった物も、新しい「はじまりのけん」も もっている
    const own = ownedGear(await store.gearCtx());
    expect(own.has("w-fire")).toBe(true);
    expect(own.has("w-hajime")).toBe(true);
    expect(own.has("s-hajime")).toBe(false);
    // 称号：第1章の メダルも 数える
    const ever = await store.everRuns();
    const ctx = { train: undefined, runs: ever, friends: 0, bond: 0, bondMax: 9, questions: 0, days: 0, chapter1: 2 };
    const got = TITLES.filter((t) => t.got(ctx)).map((t) => t.id);
    expect(got).toEqual(expect.arrayContaining(["hajime", "medal1", "true1"]));
    await store.seeChapterNews();
    expect((await store.settingsNow()).chapterNews).toBeNull();
  });
  it("何も 進めていなければ、お知らせは 出さない", async () => {
    const store = new Store(new AppDB("ch2b"));
    await store.chooseEgg("shizumo");
    expect(await store.startChapter2()).toBeNull();
    expect((await store.settingsNow()).chapter).toBe(2);
  });
});
