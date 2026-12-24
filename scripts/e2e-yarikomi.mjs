// やりこみ：ギルドの依頼・どうぐや・そうび・ずかんのコンプリート・伝説のすがた。npm run build の後に実行する。
import { DAY_TZ } from "./daytime.mjs";
import assert from "node:assert/strict";
import { chromium } from "playwright";
import { preview } from "vite";

const PORT = Number(process.env.PORT ?? 4181);
const SHOTS = process.env.SHOTS ?? "shots";
const server = await preview({ preview: { port: PORT } });
const browser = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : {});
const errors = [];
const sizes = { tablet: { width: 1180, height: 820 }, phone: { width: 375, height: 667 } };
for (const [name, viewport] of Object.entries(sizes).filter(([n]) => !process.env.ONLY || process.env.ONLY === n)) {
  const page = await browser.newPage({ viewport, timezoneId: DAY_TZ });
  await page.addInitScript(() => new MutationObserver(() => (document.querySelector(".invite.asking .btn:not(.main)")?.click(), document.querySelector(".slot.timeout") && document.querySelector(".btn.next")?.click())).observe(document, { childList: true, subtree: true }));
  page.on("pageerror", (e) => errors.push(String(e)));
  const url = `http://localhost:${PORT}/?title=0&wait=0`;
  await page.goto(url);
  const press = (t) => page.locator("button", { hasText: t }).first().click();
  const settle = () => page.waitForFunction(() => document.querySelector(".result") || document.querySelector(".slot.answer")?.textContent.trim() === "");
  const clear = async () => {
    while (!(await page.locator(".result").count())) {
      const [a, b] = (await page.locator(".formula").innerText()).match(/\d+/g).map(Number);
      await page.keyboard.type(String(a * b));
      await page.keyboard.press("Enter");
      await settle();
    }
  };
  const db = (fn) => page.evaluate(fn);
  await page.locator(".egg").first().click();
  await press("このたまごにする");
  // 10問を自分の力で正解 → 1つ目の依頼が たっせい
  await press("しゅぎょう");
  await page.locator(".five .chip", { hasText: /^10$/ }).click();
  await press("かいし");
  await clear();
  await press("たまごを見る").catch(() => {});
  await page.waitForTimeout(2500);
  await page.goto(url);
  await page.locator(".icon-btn", { hasText: "ギルド" }).click();
  await page.locator(".quest").first().waitFor();
  await page.screenshot({ path: `${SHOTS}/${name}-guild.png`, fullPage: true });
  assert.equal(await page.locator(".quests .quest").count(), 4, "毎日3つと毎週1つ");
  await page.locator(".quest.done .btn.main").first().click();
  await page.locator(".guild-msg", { hasText: "ゴールド もらった" }).waitFor();
  assert.equal(await page.locator(".gold b").innerText(), "10");
  // どうぐや：ゴールドがたりない物は買えない。ゴールドを足して買う
  await page.locator(".tabs .chip", { hasText: "どうぐや" }).click();
  assert.ok(await page.locator(".shop li .btn:disabled").count());
  await db(() => new Promise((ok) => { const r = indexedDB.open("sansu-monster.main"); r.onsuccess = () => { const t = r.result.transaction("settings", "readwrite"); const st = t.objectStore("settings"); st.get("main").onsuccess = (e) => st.put({ ...e.target.result, gold: 500 }); t.oncomplete = ok; }; }));
  await page.locator(".tabs .chip", { hasText: "依頼" }).click();
  await page.locator(".tabs .chip", { hasText: "どうぐや" }).click();
  await page.goto(url);
  await page.locator(".icon-btn", { hasText: "ギルド" }).click();
  await page.locator(".tabs .chip", { hasText: "どうぐや" }).click();
  await page.locator(".shop li", { hasText: "なべのふた" }).locator(".btn").click();
  await page.locator(".shop li", { hasText: "かいぞくぼうし" }).locator(".btn").click();
  await page.locator(".guild-msg", { hasText: "買った" }).waitFor();
  await page.screenshot({ path: `${SHOTS}/${name}-shop.png`, fullPage: true });
  await press("もどる");
  // ホーム：新しいそうびのお知らせ → つけてみる
  await page.locator(".new-gear").waitFor();
  await page.screenshot({ path: `${SHOTS}/${name}-new-gear.png`, fullPage: true });
  await page.locator(".new-gear .btn.main").click();
  await page.locator(".gear-pick").waitFor();
  await page.locator(".gear-pick .tabs .chip", { hasText: "たて" }).click();
  await page.locator(".gear-item[aria-label='なべのふた']").click();
  await page.locator(".gear-pick .tabs .chip", { hasText: "かぶと" }).click();
  await page.locator(".gear-item[aria-label='かいぞくぼうし']").click();
  // もっていない物を押すと、手に入れ方が出る
  await page.locator(".gear-item.locked").first().click();
  await page.locator(".gear-how").waitFor();
  await page.screenshot({ path: `${SHOTS}/${name}-gear-pick.png`, fullPage: true });
  await press("これに きめた");
  await page.locator(".hud").waitFor();
  assert.equal(await page.locator(".new-gear").count(), 0);
  await page.screenshot({ path: `${SHOTS}/${name}-home-gear.png` });
  // ずかんの コンプリート
  await page.locator(".icon-btn", { hasText: "ずかん" }).click();
  await page.locator(".sets li").first().waitFor();
  assert.equal(await page.locator(".sets li").count(), 10);
  await page.locator(".sets").screenshot({ path: `${SHOTS}/${name}-sets.png` });
  await press("もどる");
  // 伝説のすがた：記録に書きこんで、ホームの しるしと 伝説への道を見る
  await db(() => new Promise((ok) => { const r = indexedDB.open("sansu-monster.main"); r.onsuccess = () => { const t = r.result.transaction(["monsters", "evolutions"], "readwrite"); const st = t.objectStore("monsters"); st.getAll().onsuccess = (e) => { for (const m of e.target.result) { st.put({ ...m, seenStage: "growth", branch: "garu", xp: 4000 }); t.objectStore("evolutions").put({ id: `${m.id}:growth`, monsterId: m.id, at: new Date().toISOString(), from: "baby", to: "growth:garu", kind: "normal" }); } }; t.oncomplete = ok; }; }));
  await page.goto(url);
  await page.locator(".icon-btn", { hasText: "つよさ" }).click();
  await page.locator(".tabs .chip", { hasText: "まなびかた" }).click();
  await page.locator(".legend-road").waitFor();
  await page.locator(".legend-road").screenshot({ path: `${SHOTS}/${name}-legend-road.png` });
  await press("もどる");
  assert.equal(await page.locator(".hud .final-tag").count(), 0, "成長期は さいしゅう進化ではない");
  await db(() => new Promise((ok) => { const r = indexedDB.open("sansu-monster.main"); r.onsuccess = () => { const t = r.result.transaction("monsters", "readwrite"); const st = t.objectStore("monsters"); st.getAll().onsuccess = (e) => { for (const m of e.target.result) st.put({ ...m, seenStage: "legend" }); }; t.oncomplete = ok; }; }));
  await page.goto(url);
  await page.locator(".hud .final-tag").waitFor();
  assert.ok((await page.locator(".hud h1").innerText()).includes("レジェンド"));
  // 伝説になると「そらのけん」を手に入れる
  await page.locator(".new-gear", { hasText: "そらのけん" }).waitFor();
  await page.screenshot({ path: `${SHOTS}/${name}-legend-home.png` });
  console.log(name, "yarikomi OK");
  await page.close();
}
await browser.close();
server.httpServer.close();
if (errors.length) throw new Error(errors.join("\n"));
