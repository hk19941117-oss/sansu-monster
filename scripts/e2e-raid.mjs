// みんなでボス：先生の大画面（?sensei=1）と 子供2人の端末を、テスト用のつなぎ役サーバーで つなぐ。npm run build の後に実行する。
import { DAY_TZ } from "./daytime.mjs";
import assert from "node:assert/strict";
import { chromium } from "playwright";
import { preview } from "vite";
import { PeerServer } from "peer";

const PORT = Number(process.env.PORT ?? 4179);
const PEER = PORT + 1000;
const SHOTS = process.env.SHOTS ?? "shots";
const server = await preview({ preview: { port: PORT } });
const relay = PeerServer({ port: PEER, path: "/", host: "127.0.0.1" });
const browser = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : {});
const errors = [];
const watch = (p) => p.on("pageerror", (e) => errors.push(String(e)));

const host = await browser.newPage({ viewport: { width: 1280, height: 760 }, timezoneId: DAY_TZ });
watch(host);
await host.goto(`http://localhost:${PORT}/?sensei=1&bosshp=40&peer=127.0.0.1:${PEER}`);
await host.locator(".raid-code .code span").first().waitFor();
const code = (await host.locator(".raid-code .code").innerText()).replace(/\D/g, "");
assert.equal(code.length, 4);

const kids = [];
for (const [i, viewport] of [{ width: 375, height: 667 }, { width: 820, height: 1180 }].entries()) {
  const kid = await browser.newPage({ viewport, timezoneId: DAY_TZ });
  watch(kid);
  await kid.goto(`http://localhost:${PORT}/?title=0&wait=0&peer=127.0.0.1:${PEER}`);
  await kid.locator(".egg").nth(i).click();
  await kid.locator("button", { hasText: "このたまごにする" }).first().click();
  await kid.locator(".raid-btn").click();
  for (const d of code) await kid.locator(".raid-enter .key", { hasText: new RegExp(`^${d}$`) }).click();
  if (i === 0) await kid.screenshot({ path: `${SHOTS}/raid-kid-code.png` });
  await kid.locator(".key.go", { hasText: "つなぐ" }).click();
  await kid.locator(".raid-wait h2").waitFor();
  kids.push(kid);
}
await host.waitForFunction(() => document.querySelectorAll(".raid-code .raid-kid .monster, .raid-code .raid-kid svg").length >= 2);
await kids[0].screenshot({ path: `${SHOTS}/raid-kid-wait.png` });
await host.screenshot({ path: `${SHOTS}/raid-host-lobby.png`, fullPage: true });

// 合言葉が ちがうと、みつからない
const lost = await browser.newPage({ viewport: { width: 375, height: 667 }, timezoneId: DAY_TZ });
await lost.goto(`http://localhost:${PORT}/?title=0&wait=0&peer=127.0.0.1:${PEER}`);
await lost.locator(".egg").first().click();
await lost.locator("button", { hasText: "このたまごにする" }).first().click();
await lost.locator(".raid-btn").click();
const wrong = code === "1111" ? "2222" : "1111";
for (const d of wrong) await lost.locator(".raid-enter .key", { hasText: new RegExp(`^${d}$`) }).click();
await lost.locator(".key.go", { hasText: "つなぐ" }).click();
await lost.locator(".raid-status", { hasText: "みつからない" }).waitFor({ timeout: 15000 });
await lost.close();

// たたかい
await host.locator(".btn.main", { hasText: "たたかい はじめる" }).click();
await host.locator(".raid-boss").waitFor();
const answer = async (page) => {
  const seat = page.locator(".seat");
  await seat.locator(".key.go").waitFor();
  const [a, b] = (await seat.locator(".formula").innerText()).match(/\d+/g).map(Number);
  for (const d of String(a * b)) await seat.locator(".key", { hasText: new RegExp(`^${d}$`) }).click();
  await seat.locator(".key.go").click();
  await page.waitForTimeout(600);
};
for (const k of kids) await k.locator(".seat .formula").waitFor();
await answer(kids[0]);
await answer(kids[1]);
await host.locator(".raid-count", { hasText: "2回" }).waitFor();
await host.screenshot({ path: `${SHOTS}/raid-host-fight.png` });
await kids[0].screenshot({ path: `${SHOTS}/raid-kid-fight.png` });
await answer(kids[0]);
await answer(kids[1]);
await host.locator(".family-end", { hasText: "たおした" }).waitFor();
await host.screenshot({ path: `${SHOTS}/raid-host-win.png` });
await kids[0].locator(".raid-wait h2", { hasText: "たおした" }).waitFor();
assert.ok((await kids[0].locator(".raid-wait").innerText()).includes("2回"));
await kids[0].locator(".raid-gold").waitFor();
await kids[0].screenshot({ path: `${SHOTS}/raid-kid-win.png` });
// もう一回：子供は待つ画面へ
await host.locator(".family-end .btn", { hasText: "もう一回" }).click();
await kids[1].locator(".raid-wait", { hasText: "まってね" }).waitFor();

assert.deepEqual(errors, []);
console.log("raid OK");
await browser.close();
await server.close();
relay.close?.();
process.exit(0);
