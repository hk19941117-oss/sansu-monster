// わざ：正解でゲージがたまり、満タンで「わざ」を おして正解すると、カットインが出て大ダメージ。npm run build の後に実行する。
import { DAY_TZ } from "./daytime.mjs";
import assert from "node:assert/strict";
import { chromium } from "playwright";
import { preview } from "vite";

const PORT = Number(process.env.PORT ?? 4182);
const SHOTS = process.env.SHOTS ?? "shots";
const server = await preview({ preview: { port: PORT } });
const browser = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : {});
const errors = [];
const sizes = { tablet: { width: 1180, height: 820 }, phone: { width: 375, height: 667 } };
for (const [name, viewport] of Object.entries(sizes).filter(([n]) => !process.env.ONLY || process.env.ONLY === n)) {
  const page = await browser.newPage({ viewport, timezoneId: DAY_TZ });
  page.on("pageerror", (e) => errors.push(String(e)));
  await page.goto(`http://localhost:${PORT}/?title=0&wait=0`);
  const press = (t) => page.locator("button", { hasText: t }).first().click();
  const settle = () => page.waitForFunction(() => document.querySelector(".result") || document.querySelector(".slot.answer")?.textContent.trim() === "");
  const solve = async () => {
    const [a, b] = (await page.locator(".formula").innerText()).match(/\d+/g).map(Number);
    await page.keyboard.type(String(a * b));
    await page.keyboard.press("Enter");
  };
  await page.locator(".egg").first().click();
  await press("このたまごにする");
  await press("しゅぎょう");
  await page.locator(".five .chip", { hasText: /^20$/ }).click();
  await press("かいし");
  await page.locator(".waza-btn").waitFor();
  assert.ok(await page.locator(".waza-btn").isDisabled());
  for (let i = 0; i < 6; i++) {
    await solve();
    await settle();
  }
  assert.equal(await page.locator(".waza-gauge i.on").count(), 6);
  await page.locator(".waza-btn.full").waitFor();
  await page.screenshot({ path: `${SHOTS}/${name}-waza-full.png` });
  await page.locator(".waza-btn").click();
  await page.locator(".waza-btn.armed").waitFor();
  await page.screenshot({ path: `${SHOTS}/${name}-waza-armed.png` });
  await solve();
  await page.locator(".waza-cut").waitFor();
  await page.waitForTimeout(350);
  await page.screenshot({ path: `${SHOTS}/${name}-waza-cut.png` });
  assert.ok((await page.locator(".msg").innerText()).includes("ひっさつ たいあたり") || (await page.locator(".waza-cut").innerText()).includes("ひっさつ"));
  assert.ok((await page.locator(".fighter.enemy .pop").innerText()).includes("20"));
  await settle();
  // つかったら ゲージは からっぽ
  assert.equal(await page.locator(".waza-gauge i.on").count(), 0);
  // わざの印が 記録に のこる（開き直しても、記録から同じダメージになる）
  const marked = await page.evaluate(
    () =>
      new Promise((ok) => {
        const r = indexedDB.open("sansu-monster.main");
        r.onsuccess = () => {
          const q = r.result.transaction("attempts").objectStore("attempts").getAll();
          q.onsuccess = () => ok(q.result.filter((a) => a.waza).length);
        };
      }),
  );
  assert.equal(marked, 1);
  const hp = await page.locator(".fighter.enemy .hp span").innerText();
  console.log(name, "waza OK", hp.replace(/\s+/g, ""));
  await page.close();
}
assert.deepEqual(errors, []);
await browser.close();
await server.close();
process.exit(0);
