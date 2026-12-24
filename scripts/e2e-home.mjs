// ホームの楽しみ：なでる・じぶんのすがた・ホワイトボード・きょうのたまご（10問正解でかえる）。npm run build の後に実行する。
import assert from "node:assert/strict";
import { chromium } from "playwright";
import { preview } from "vite";

const PORT = Number(process.env.PORT ?? 4179);
const SHOTS = process.env.SHOTS ?? "shots";
const server = await preview({ preview: { port: PORT } });
const browser = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : {});
const errors = [];
for (const [name, viewport] of Object.entries({ tablet: { width: 1180, height: 820 }, phone: { width: 375, height: 667 } })) {
  const page = await browser.newPage({ viewport });
  await page.addInitScript(() => new MutationObserver(() => (document.querySelector(".invite.asking .btn:not(.main)")?.click(), document.querySelector(".slot.timeout") && document.querySelector(".btn.next")?.click())).observe(document, { childList: true, subtree: true }));
  page.on("pageerror", (e) => errors.push(String(e)));
  await page.goto(`http://localhost:${PORT}/?title=0&wait=0`);
  const press = (t) => page.locator("button", { hasText: t }).first().click();
  const settle = () => page.waitForFunction(() => document.querySelector(".result") || document.querySelector(".slot.answer")?.textContent.trim() === "");
  const solve = async () => {
    const [a, b] = (await page.locator(".formula").innerText()).match(/\d+/g).map(Number);
    return a * b;
  };
  const clear = async () => {
    while (!(await page.locator(".result").count())) {
      await page.keyboard.type(String(await solve()));
      await page.keyboard.press("Enter");
      await settle();
    }
  };
  await page.locator(".egg").first().click();
  await press("このたまごにする");
  // なでる
  await page.locator(".pet-hint").waitFor();
  await page.locator(".buddy").click();
  await page.locator(".hearts-up").waitFor();
  // じぶんのすがた
  await page.screenshot({ path: `${SHOTS}/${name}-home0.png` });
  await page.locator(".hero-btn").click();
  // 男の子のかみがたは3つ。女の子にすると、かみがたも女の子の3つにかわる
  assert.equal(await page.locator(".hair-pick button").count(), 3);
  await page.locator(".hair-pick button").nth(1).click();
  await page.locator(".gender-pick button").nth(1).click();
  assert.equal(await page.locator(".hair-pick button[aria-pressed=true]").getAttribute("aria-label"), "ボブ");
  await page.locator(".hair-pick button").nth(2).click();
  await page.locator(".swatch-dot").nth(6).click();
  await page.screenshot({ path: `${SHOTS}/${name}-hero-edit.png`, fullPage: true });
  await press("これに きめた");
  await page.locator(".daily-egg").waitFor();
  await page.screenshot({ path: `${SHOTS}/${name}-home-hero.png`, fullPage: true });
  // ホワイトボード：かいて、答えにもどる
  await press("しゅぎょう");
  await page.locator(".five .chip", { hasText: /^5$/ }).click();
  await press("かいし");
  await page.locator(".wb-open").click();
  const c = await page.locator(".wb-canvas").boundingBox();
  await page.mouse.move(c.x + 60, c.y + 80);
  await page.mouse.down();
  await page.mouse.move(c.x + 200, c.y + 140, { steps: 8 });
  await page.mouse.move(c.x + 120, c.y + 220, { steps: 8 });
  await page.mouse.up();
  await page.screenshot({ path: `${SHOTS}/${name}-whiteboard.png` });
  await page.locator(".wb-close").click();
  assert.ok((await page.locator(".wb-open").innerText()).includes("かいたよ"));
  await clear();
  // もう1回で10問。きょうのたまごが かえる
  await press("たまごを見る").catch(() => {});
  await page.waitForTimeout(2500);
  await page.goto(`http://localhost:${PORT}/?title=0&wait=0`);
  await press("しゅぎょう");
  await page.locator(".five .chip", { hasText: /^5$/ }).click();
  await press("かいし");
  await clear();
  await page.goto(`http://localhost:${PORT}/?title=0&wait=0`);
  await page.locator(".daily-egg.ready").waitFor();
  await page.screenshot({ path: `${SHOTS}/${name}-daily-ready.png`, fullPage: true });
  await page.locator(".daily-egg.ready").click();
  await page.locator(".daily-birth .born").waitFor();
  await page.waitForTimeout(800);
  await page.screenshot({ path: `${SHOTS}/${name}-daily-born.png` });
  await press("やったね");
  await page.locator(".daily-egg").waitFor({ state: "detached" });
  console.log(name, "home OK");
  await page.close();
}
await browser.close();
server.httpServer.close();
if (errors.length) throw new Error(errors.join("\n"));
