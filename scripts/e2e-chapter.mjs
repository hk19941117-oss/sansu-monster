// 第2章：第1章の メダルが あると、ひらいた時に 1回だけ お知らせが出る。npm run build の後に実行する。
import { DAY_TZ } from "./daytime.mjs";
import assert from "node:assert/strict";
import { chromium } from "playwright";
import { preview } from "vite";

const PORT = Number(process.env.PORT ?? 4183);
const SHOTS = process.env.SHOTS ?? "shots";
const server = await preview({ preview: { port: PORT } });
const browser = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : {});
const errors = [];
for (const [name, viewport] of Object.entries({ phone: { width: 375, height: 667 }, tablet: { width: 1180, height: 820 } }).filter(([n]) => !process.env.ONLY || process.env.ONLY === n)) {
  const page = await browser.newPage({ viewport, timezoneId: DAY_TZ });
  page.on("pageerror", (e) => errors.push(String(e)));
  await page.goto(`http://localhost:${PORT}/?title=0&wait=0`);
  await page.locator(".egg").first().click();
  await page.locator("button", { hasText: "このたまごにする" }).first().click();
  await page.locator(".raid-btn").waitFor();
  // 第1章の 記録を 作って、第2章の 前に もどす
  await page.evaluate(
    () =>
      new Promise((ok) => {
        const r = indexedDB.open("sansu-monster.main");
        r.onsuccess = () => {
          const tx = r.result.transaction(["adventure", "settings"], "readwrite");
          const run = (id, x) => ({ id, floor: 1, at: null, fight: null, key: false, door: false, opened: [], next: 0, wins: 0, hp: null, medal: false, clears: 0, clearedAt: null, best: 0, last: null, ...x });
          for (const id of ["kuku", "gyaku", "warizan"]) tx.objectStore("adventure").put(run(id, { medal: true, clears: 1 }));
          tx.objectStore("adventure").put(run("kuku", { medal: true, trueMedal: true, clears: 2 }));
          const s = tx.objectStore("settings").get("main");
          s.onsuccess = () => tx.objectStore("settings").put({ ...s.result, chapter: undefined });
          tx.oncomplete = ok;
        };
      }),
  );
  await page.reload();
  await page.locator(".chapter-news").waitFor();
  assert.ok((await page.locator(".chapter-news").innerText()).includes("250"), "メダル3つ＋真のメダル1つで 250ゴールド");
  await page.waitForTimeout(300);
  await page.screenshot({ path: `${SHOTS}/${name}-chapter2.png` });
  await page.locator(".chapter-news .btn.main").click();
  await page.locator(".spot").first().waitFor();
  // ダンジョンは はじめから（九九の塔だけ 開いている）
  assert.equal(await page.locator(".spot:not(.locked)").count(), 1);
  const news = () =>
    page.evaluate(
      () =>
        new Promise((ok) => {
          const r = indexedDB.open("sansu-monster.main");
          r.onsuccess = () => {
            const q = r.result.transaction("settings").objectStore("settings").get("main");
            q.onsuccess = () => ok(JSON.stringify({ c: q.result.chapter, n: q.result.chapterNews }));
          };
        }),
    );
  assert.equal(JSON.parse(await news()).n, null, "お知らせを 見た 記録");
  // 2回目は 出ない
  await page.reload();
  await page.locator(".raid-btn").waitFor();

  await page.locator(".raid-btn").waitFor();
  await page.waitForTimeout(500);
  if (await page.locator(".chapter-news").count()) await page.screenshot({ path: `${SHOTS}/${name}-chapter2-again.png` });
  assert.equal(await page.locator(".chapter-news").count(), 0);
  // 第1章の 記録が のこっている
  const kept = await page.evaluate(
    () =>
      new Promise((ok) => {
        const r = indexedDB.open("sansu-monster.main");
        r.onsuccess = () => {
          const q = r.result.transaction("adventure").objectStore("adventure").getAll();
          q.onsuccess = () => ok(q.result.filter((x) => x.id.startsWith("c1:") && x.medal).length);
        };
      }),
  );
  assert.equal(kept, 3);
  console.log(name, "chapter2 OK");
  await page.close();
}
assert.deepEqual(errors, []);
await browser.close();
await server.close();
process.exit(0);
