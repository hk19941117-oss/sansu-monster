// だれかと あそぶ：たいけつ（子供が5回先に正解して勝つ）と、きょうりょく（こうたいに答えてボスをたおす）。記録に入らないことも確かめる。npm run build の後に実行する。
import { DAY_TZ } from "./daytime.mjs";
import assert from "node:assert/strict";
import { chromium } from "playwright";
import { preview } from "vite";

const PORT = Number(process.env.PORT ?? 4178);
const SHOTS = process.env.SHOTS ?? "shots";
const server = await preview({ preview: { port: PORT } });
const browser = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : {});
const errors = [];
for (const [name, viewport] of Object.entries({ tablet: { width: 1180, height: 820 }, phone: { width: 375, height: 667 } })) {
  const page = await browser.newPage({ viewport, timezoneId: DAY_TZ });
  page.on("pageerror", (e) => errors.push(String(e)));
  await page.goto(`http://localhost:${PORT}/?title=0&wait=0`);
  const press = (t) => page.locator("button", { hasText: t }).first().click();
  /** その席の九九を解いて、数字ボタンで答える */
  const answer = async (seat) => {
    const [a, b] = (await seat.locator(".formula").innerText()).match(/\d+/g).map(Number);
    for (const d of String(a * b)) await seat.locator(".key", { hasText: new RegExp(`^${d}$`) }).click();
    await seat.locator(".key.go").click();
  };
  await page.locator(".egg").first().click();
  await press("このたまごにする");
  await page.locator(".family-btn").click();
  await page.locator(".mode-card").first().waitFor();
  await page.screenshot({ path: `${SHOTS}/${name}-family-setup.png`, fullPage: true });
  // たいけつ（九九）
  await page.locator(".family-setup .btn.main").click();
  const kid = page.locator(".seat").nth(1);
  await kid.locator(".formula").waitFor();
  // よこ画面では「たてにしよう」が出る。たてなら出ない
  const tip = page.locator(".turn-tip");
  if (viewport.width > viewport.height) {
    await tip.waitFor();
    await page.screenshot({ path: `${SHOTS}/${name}-family-turn.png` });
    await tip.locator(".btn").click();
  }
  assert.equal(await tip.count(), 0);
  await page.screenshot({ path: `${SHOTS}/${name}-family-versus.png` });
  for (let i = 0; i < 5; i++) {
    await answer(kid);
    await page.waitForTimeout(500);
  }
  await page.locator(".family-end").waitFor();
  assert.ok((await page.locator(".family-end h2").innerText()).includes("かち"));
  await page.screenshot({ path: `${SHOTS}/${name}-family-win.png` });
  await page.locator(".family-end .btn", { hasText: "おわる" }).click();
  // きょうりょく：こうたいに答えて、ボスをたおす
  await page.locator(".mode-card.coop").click();
  await page.locator(".family-setup .btn.main").click();
  await page.locator(".coop-boss").waitFor();
  for (let i = 0; i < 15; i++) {
    const seat = page.locator(".seat");
    await seat.locator(".formula").waitFor();
    if (i === 1) await page.screenshot({ path: `${SHOTS}/${name}-family-coop.png` });
    await answer(seat);
    await page.waitForTimeout(950);
  }
  await page.locator(".family-end").waitFor();
  assert.ok((await page.locator(".family-end h2").innerText()).includes("たおした"));
  await page.screenshot({ path: `${SHOTS}/${name}-family-coop-win.png` });
  await page.locator(".family-end .btn", { hasText: "おわる" }).click();
  await press("もどる");
  // 記録には入っていない（ステータスの「といた数」が0問のまま）
  const n = await page.evaluate(() => new Promise((ok) => { const r = indexedDB.open("sansu-monster.main"); r.onsuccess = () => { const q = r.result.transaction("attempts").objectStore("attempts").count(); q.onsuccess = () => ok(q.result); }; }));
  assert.equal(n, 0);
  console.log(name, "family OK");
  await page.close();
}
await browser.close();
server.httpServer.close();
if (errors.length) throw new Error(errors.join("\n"));
