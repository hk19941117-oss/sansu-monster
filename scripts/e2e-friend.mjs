// 仲間：勝ったあと「仲間になりたそうに見ている」→ 仲間にする → 図鑑で選ぶ → バトルに仲間が出る → 仲間が進化する。npm run build の後に実行する。
import { DAY_TZ } from "./daytime.mjs";
import assert from "node:assert/strict";
import { chromium } from "playwright";
import { preview } from "vite";

const PORT = Number(process.env.PORT ?? 4177);
const SHOTS = process.env.SHOTS ?? "shots";
const server = await preview({ preview: { port: PORT } });
const browser = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : {});
const errors = [];
for (const [name, viewport] of Object.entries({ tablet: { width: 1180, height: 820 }, phone: { width: 375, height: 667 } })) {
  const page = await browser.newPage({ viewport, timezoneId: DAY_TZ });
  page.on("pageerror", (e) => errors.push(String(e)));
  await page.goto(`http://localhost:${PORT}/?title=0&wait=0`);
  const press = (t) => page.locator("button", { hasText: t }).first().click();
  const settle = () => page.waitForFunction(() => document.querySelector(".result") || document.querySelector(".slot.answer")?.textContent.trim() === "");
  const solve = async () => {
    const [a, b] = (await page.locator(".formula").innerText()).match(/\d+/g).map(Number);
    return a * b;
  };
  // 最後の1問の前に、仲間になる確率の当たりを必ず引くようにする
  const clear = async () => {
    while (!(await page.locator(".result").count())) {
      const hp = await page.locator(".enemy .hp span").innerText();
      if (process.env.DEBUG) console.log(JSON.stringify(hp));
      if (/HP 10(\D|$)/.test(hp)) await page.evaluate(() => (Math.random = () => 0));
      await page.keyboard.type(String(await solve()));
      await page.keyboard.press("Enter");
      await settle();
    }
  };
  await page.locator(".egg").first().click();
  await press("このたまごにする");
  await press("しゅぎょう");
  await page.locator(".five .chip", { hasText: /^5$/ }).click();
  await press("かいし");
  const enemy = await page.locator(".enemy .hp b").innerText();
  await clear();
  await page.locator(".invite.asking").waitFor();
  await page.waitForTimeout(900);
  assert.equal(await page.locator(".after").count(), 0, "答えるまでは、ほかのボタンを出さない");
  await page.screenshot({ path: `${SHOTS}/${name}-invite.png` });
  await page.locator(".invite .btn.main").click();
  await page.locator(".invite.got").waitFor();
  await page.screenshot({ path: `${SHOTS}/${name}-invite-joined.png` });
  await press("たまごを見る");
  await page.waitForTimeout(2200);
  await press("ホームへ");
  // 図鑑で仲間を選ぶ
  await press("ずかん");
  await page.locator(".entry.friend").click();
  await press("いっしょに");
  await page.locator(".entry.friend .friend-tag", { hasText: "いっしょ" }).waitFor();
  assert.ok((await page.locator(".friend-lv b").innerText()).startsWith("Lv"), "ずかんに 仲間のレベル");
  await page.screenshot({ path: `${SHOTS}/${name}-zukan-friend.png` });
  await press("もどる");
  // ホームにも「いっしょ」の仲間が出る（最初のモンスターに固定しない）
  await page.locator(".hud").waitFor();
  const hudName = (await page.locator(".hud h1").innerText()).replace(/\s/g, "");
  assert.ok(hudName.includes(enemy.replace(/\s/g, "").replace(/^.*?([ァ-ヶー]+)$/, "$1")), `ホーム：${hudName} / ${enemy}`);
  assert.ok(await page.locator(".buddy img.monster").count(), "ホームの仲間の絵");
  assert.equal((await page.locator(".hud .lv").innerText()).replace(/\s/g, ""), "Lv1", "ホームに 仲間のレベル");
  await page.screenshot({ path: `${SHOTS}/${name}-partner-home.png` });
  await press("つづきから");
  await page.locator(".formula").waitFor();
  const me = (await page.locator(".me .hp b").innerText()).replace(/\s/g, "");
  assert.ok(me.includes(enemy.replace(/\s/g, "").replace(/^.*?([ァ-ヶー]+)$/, "$1")), `${me} / ${enemy}`);
  await page.waitForTimeout(3200);
  await page.screenshot({ path: `${SHOTS}/${name}-partner-battle.png` });
  // 仲間の進化：ネジネジを連れて、あと少しで進化するところから勝つ
  await page.evaluate(() => new Promise((ok) => { const r = indexedDB.open("sansu-monster.main"); r.onsuccess = () => { const t = r.result.transaction("monsters", "readwrite"); const st = t.objectStore("monsters"); st.getAll().onsuccess = (e) => { for (const m of e.target.result) st.put({ ...m, friends: [...m.friends, "nejineji"], partner: "nejineji", friendXp: { nejineji: 290 } }); }; t.oncomplete = ok; }; }));
  await page.reload();
  await press("つづきから");
  await page.locator(".formula").waitFor();
  assert.ok((await page.locator(".me .hp b").innerText()).includes("ネジネジ"));
  await page.evaluate(() => (Math.random = () => 0.99));
  while (!(await page.locator(".result").count())) {
    await page.keyboard.type(String(await solve()));
    await page.keyboard.press("Enter");
    await settle();
  }
  await page.locator(".friend-evo.asking").waitFor();
  await page.waitForTimeout(600);
  await page.screenshot({ path: `${SHOTS}/${name}-friend-evo-1.png` });
  await page.locator(".friend-evo.got").waitFor();
  await page.waitForTimeout(800);
  await page.screenshot({ path: `${SHOTS}/${name}-friend-evo-2.png` });
  assert.ok((await page.locator(".friend-evo .say").innerText()).includes("ボルトン"));
  console.log(name, "friend OK");
  await page.close();
}
await browser.close();
server.httpServer.close();
if (errors.length) throw new Error(errors.join("\n"));
