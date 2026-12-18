// 冒険：九九の塔を1階からボスまで進み、メダルと図鑑を確かめる。HPが0になると1階にもどることも。npm run build の後に実行する。
import { chromium } from "playwright";
import { preview } from "vite";
import assert from "node:assert/strict";

const PORT = Number(process.env.PORT ?? 4182);
const SHOTS = process.env.SHOTS ?? "shots";
const server = await preview({ preview: { port: PORT } });
const browser = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : {});
const errors = [];
for (const [name, viewport] of Object.entries({ tablet: { width: 1180, height: 820 }, phone: { width: 375, height: 667 } })) {
  const page = await browser.newPage({ viewport });
  page.on("pageerror", (e) => errors.push(String(e)));
  await page.goto(`http://localhost:${PORT}/`);
  const press = (t) => page.locator("button", { hasText: t }).first().click();
  const settle = () => page.waitForFunction(() => document.querySelector(".result") || document.querySelector(".slot.answer")?.textContent.trim() === "");
  const answer = async (wrong = false) => {
    const t = await page.locator(".formula").innerText();
    const [a, b] = t.match(/\d+/g).map(Number);
    await page.keyboard.type(String((t.includes("÷") ? a / b : a * b) + (wrong ? 1 : 0)));
    await page.keyboard.press("Enter");
    if (wrong) {
      await press("解説");
      await press("つぎへ");
    }
    await settle();
  };
  const clear = async () => {
    while (!(await page.locator(".result").count())) await answer();
  };
  // たまごをかえす
  await page.locator(".egg").first().click();
  await press("このたまごにする");
  await press("算数の");
  await page.locator(".five .chip", { hasText: /^5$/ }).click();
  await press("バトルを");
  await clear();
  await press("たまごを見る");
  await page.waitForTimeout(2200);
  await press("ホームへ");
  // 冒険
  await page.locator(".btn.adv").click();
  await page.locator(".dungeon").first().waitFor();
  assert.equal(await page.locator(".dungeon").count(), 10);
  await page.screenshot({ path: `${SHOTS}/${name}-adv-list.png`, fullPage: true });
  await page.locator(".dungeon").first().click();
  await page.locator(".tower").waitFor();
  await page.screenshot({ path: `${SHOTS}/${name}-adv-floors.png` });
  await press("すすむ");
  for (let f = 1; f <= 4; f++) {
    await page.locator(".floor-tag", { hasText: `${f}階` }).waitFor();
    await clear();
    assert.ok((await page.locator("h1").innerText()).includes("クリア"), `${f}階`);
    if (f === 1) await page.screenshot({ path: `${SHOTS}/${name}-adv-clear.png` });
    await page.locator(".after .btn.main").click();
  }
  // ボス：半分まで正解してから、1問まちがえて解説を見る（ダメージ20）
  await page.locator(".floor-tag", { hasText: "ボス" }).waitFor();
  await page.screenshot({ path: `${SHOTS}/${name}-adv-boss.png` });
  for (let i = 0; i < 8; i++) await answer();
  assert.ok(await page.locator(".fighter.angry").count());
  const hp = async () => Number((await page.locator(".me .hp span").innerText()).match(/\d+/)[0]);
  const before = await hp();
  const [a, b] = (await page.locator(".formula").innerText()).match(/\d+/g).map(Number);
  await page.keyboard.type(String(a * b + 1));
  await page.keyboard.press("Enter");
  await press("解説");
  await page.waitForTimeout(300);
  await page.screenshot({ path: `${SHOTS}/${name}-adv-angry.png` });
  assert.equal(before - (await hp()), 20, "おこったボスのダメージ");
  await press("つぎへ");
  await settle();
  await clear();
  await page.locator(".floor-result.medal").waitFor();
  await page.screenshot({ path: `${SHOTS}/${name}-adv-medal.png`, fullPage: true });
  await press("ずかんを見る");
  await page.locator(".medal-row figure.got").waitFor();
  assert.ok((await page.locator(".entry:not(.unknown)", { hasText: "ランタンタ" }).count()) === 1);
  await page.screenshot({ path: `${SHOTS}/${name}-zukan.png`, fullPage: true });
  await press("もどる");
  // わり算の森：まちがえて解説を見つづけると、HPが0になって1階から
  await page.locator(".btn.adv").click();
  await page.locator(".dungeon").nth(2).click();
  await press("すすむ");
  await page.locator(".floor-tag", { hasText: "1階" }).waitFor();
  await clear();
  await page.locator(".after .btn.main").click();
  await page.locator(".floor-tag", { hasText: "2階" }).waitFor();
  while (!(await page.locator(".result").count())) {
    const n = (await page.locator(".formula").innerText()).match(/\d+/g).map(Number);
    await page.keyboard.type(String(n[0] / n[1] + 1));
    await page.keyboard.press("Enter");
    await press("解説");
    await press("つぎへ");
    await settle();
  }
  await page.locator(".floor-result.fail").waitFor();
  await page.screenshot({ path: `${SHOTS}/${name}-adv-fail.png` });
  await page.locator(".after .btn.main").click();
  await page.locator(".floor-tag", { hasText: "1階" }).waitFor();
  console.log(name, "adventure OK");
  await page.close();
}
assert.deepEqual(errors, []);
await browser.close();
await server.close();
