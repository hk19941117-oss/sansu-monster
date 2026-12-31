// 新年の あいさつ：1月1日〜7日に ひらくと 1回だけ出る。お年玉の ゴールドが もらえる。npm run build の後に実行する。
import { DAY_TZ } from "./daytime.mjs";
import assert from "node:assert/strict";
import { chromium } from "playwright";
import { preview } from "vite";

const PORT = Number(process.env.PORT ?? 4190);
const SHOTS = process.env.SHOTS ?? "shots";
const server = await preview({ preview: { port: PORT } });
const browser = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : {});
const errors = [];
const gold = (page) =>
  page.evaluate(
    () =>
      new Promise((ok) => {
        const r = indexedDB.open("sansu-monster.main");
        r.onsuccess = () => {
          const s = r.result.transaction("settings").objectStore("settings").get("main");
          s.onsuccess = () => ok(s.result?.gold ?? 0);
        };
      }),
  );
for (const [name, viewport] of Object.entries({ phone: { width: 375, height: 667 }, tablet: { width: 1180, height: 820 } }).filter(([n]) => !process.env.ONLY || process.env.ONLY === n)) {
  const page = await browser.newPage({ viewport, timezoneId: DAY_TZ });
  page.on("pageerror", (e) => errors.push(String(e)));
  await page.goto(`http://localhost:${PORT}/?title=0&wait=0`);
  await page.locator(".egg").first().click();
  await page.locator("button", { hasText: "このたまごにする" }).first().click();
  await page.locator(".raid-btn").waitFor();
  // 1月8日は 出ない
  await page.goto(`http://localhost:${PORT}/?title=0&wait=0&today=2027-01-08`);
  await page.locator(".raid-btn").waitFor();
  await page.waitForTimeout(500);
  assert.equal(await page.locator(".new-year").count(), 0);
  // 1月1日は 出る
  const before = await gold(page);
  await page.goto(`http://localhost:${PORT}/?title=0&wait=0&today=2027-01-01`);
  await page.locator(".new-year").waitFor();
  assert.ok((await page.locator(".new-year .ny-year").innerText()).includes("2027"));
  assert.ok((await page.locator(".new-year .ny-teacher").innerText()).includes("一同"));
  await page.waitForTimeout(400);
  await page.screenshot({ path: `${SHOTS}/${name}-newyear.png` });
  await page.locator(".new-year .btn").click();
  await page.locator(".new-year").waitFor({ state: "detached" });
  await page.waitForTimeout(300);
  assert.equal((await gold(page)) - before, 100);
  // もう一度 ひらいても 出ない
  await page.reload();
  await page.locator(".raid-btn").waitFor();
  await page.waitForTimeout(500);
  assert.equal(await page.locator(".new-year").count(), 0);
  console.log(`${name} newyear OK`);
  await page.close();
}
await browser.close();
server.httpServer.close();
assert.deepEqual(errors, []);
