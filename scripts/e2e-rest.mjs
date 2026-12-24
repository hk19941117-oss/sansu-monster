// やりすぎ防止を、時計を早送りして確かめる。npm run build の後に実行する。
import { chromium } from "playwright";
import { preview } from "vite";
import assert from "node:assert/strict";

const PORT = Number(process.env.PORT ?? 4180);
const server = await preview({ preview: { port: PORT } });
const browser = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : {});
const page = await browser.newPage({ viewport: { width: 1180, height: 820 }, timezoneId: "Asia/Tokyo" });
// 勝ったあとに、たまに「仲間になりたそうに見ている」が出る。このテストでは「やめておく」を押して進む
await page.addInitScript(() => new MutationObserver(() => document.querySelector(".invite.asking .btn:not(.main)")?.click()).observe(document, { childList: true, subtree: true }));
const errors = [];
page.on("pageerror", (e) => errors.push(String(e)));
await page.clock.install({ time: new Date("2026-12-18T09:00:00+09:00") });
await page.goto(`http://localhost:${PORT}/?title=0&wait=0`);
const press = (t) => page.locator("button", { hasText: t }).first().click();
const answer = async () => {
  await page.locator(".slot.answer").waitFor();
  const [a, b] = (await page.locator(".formula").innerText()).match(/\d+/g).map(Number);
  await page.keyboard.type(String(a * b));
  await page.keyboard.press("Enter");
};
await page.locator(".egg").first().click();
await press("このたまごにする");
await press("しゅぎょう");
await page.locator(".five .chip", { hasText: /^50$/ }).click();
await press("かいし");
// 4分ごとに1問。20分をこえた問題のあとで休けいになる
for (let i = 0; i <= 5; i++) {
  await answer();
  if (i < 5) await page.clock.fastForward("04:00");
}
// たまごがかえる時は、先にかえるのを見てから休けい
await page.locator("button", { hasText: "たまごを見る" }).waitFor({ timeout: 8000 });
await press("たまごを見る");
await page.locator("button", { hasText: "ホームへ" }).waitFor();
await page.waitForTimeout(1500);
await press("ホームへ");
await page.locator(".rest").waitFor({ timeout: 8000 });
assert.ok(await page.locator(".rest").innerText().then((t) => t.includes("あと5分")));
assert.equal(await page.locator("button", { hasText: "つづきから" }).count(), 0);
await page.screenshot({ path: `${process.env.SHOTS ?? "shots"}/rest-home.png` });
// 開き直しても休けいのまま
await page.reload();
await page.locator(".rest").waitFor();
await page.clock.fastForward("03:00");
await page.locator(".rest", { hasText: "あと2分" }).waitFor();
await page.clock.fastForward("02:05");
await page.locator("button", { hasText: "つづきから" }).waitFor();
await press("つづきから");
await answer();
// 制限時間：九九のやさしいは30秒。過ぎると相手の攻撃でHPが減り、答えを見せて次の問題へ
await page.locator(".slot.answer").waitFor();
const before = await page.locator(".me .hp span").innerText();
await page.clock.runFor(31_000);
// しゅぎょうでは、時間切れのあと くわしい解説を出す（式とコメントは消す）
await page.locator(".say .explain-doc").waitFor();
assert.ok(await page.locator(".enemy .body.attack").count());
await page.screenshot({ path: `${process.env.SHOTS ?? "shots"}/timeout.png` });
assert.notEqual(await page.locator(".me .hp span").innerText(), before);
// 答えを見せたまま待つ。「次の問題へ」で進む
await page.clock.fastForward("00:03");
assert.equal(await page.locator(".say .explain-doc").count(), 1);
await page.locator(".btn.next").click();
await page.locator(".slot.answer").waitFor();
assert.equal((await page.locator(".slot.answer").innerText()).trim(), "");
// 夜9時〜朝6時は お休みタイム。朝6時に あける
await page.clock.setSystemTime(new Date("2026-12-18T21:30:00+09:00"));
await page.reload();
await page.locator(".rest.sleep", { hasText: "タイム" }).waitFor();
assert.equal(await page.locator("button", { hasText: "しゅぎょう" }).count(), 0);
await page.screenshot({ path: `${process.env.SHOTS ?? "shots"}/rest-night.png` });
await page.clock.setSystemTime(new Date("2026-12-19T06:00:30+09:00"));
await page.reload();
await page.locator("button", { hasText: "しゅぎょう" }).waitFor();
assert.equal(await page.locator(".rest").count(), 0);
assert.deepEqual(errors, []);
console.log("rest OK");
await browser.close();
await server.close();
