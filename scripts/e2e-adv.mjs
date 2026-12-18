// 冒険：九九の塔のすごろくをサイコロで進み、ボスをたおしてメダルと図鑑を確かめる。HPが0になるとスタートにもどることも。npm run build の後に実行する。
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
  await page.goto(`http://localhost:${PORT}/?title=0`);
  const press = (t) => page.locator("button", { hasText: t }).first().click();
  const settle = () => page.waitForFunction(() => document.querySelector(".result") || document.querySelector(".slot.answer")?.textContent.trim() === "");
  // 九九「7×8＝□」、逆九九「□×7＝56」「3×□＝12」、わり算「56÷7＝□」
  const solve = async () => {
    const t = (await page.locator(".formula").innerText()).trim();
    const [a, b] = t.match(/\d+/g).map(Number);
    return /＝$/.test(t) ? (t.includes("÷") ? a / b : a * b) : b / a;
  };
  const answer = async (wrong = false) => {
    await page.keyboard.type(String((await solve()) + (wrong ? 1 : 0)));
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
  await page.locator(".area").first().waitFor();
  assert.equal(await page.locator(".area").count(), 10);
  assert.equal(await page.locator(".area.locked").count(), 9);
  await page.screenshot({ path: `${SHOTS}/${name}-adv-map.png` });
  // サイコロをふって進み、バトルのマスでたたかう。ボスのマスまで
  const idle = () => page.waitForFunction(() => { const b = document.querySelector(".dock .btn"); return b && !b.disabled && !document.querySelector(".die.rolling"); });
  const toFight = async (shots) => {
    let rolls = 0;
    for (;;) {
      await idle();
      const fight = page.locator(".dock .btn", { hasText: "たたかう" });
      if (await fight.count()) return fight;
      await page.locator(".dock .btn", { hasText: "サイコロ" }).click();
      await page.locator(".dock .btn[disabled]").waitFor();
      if (shots && rolls === 0) {
        await page.waitForTimeout(250);
        await page.screenshot({ path: `${SHOTS}/${name}-board-roll.png` });
      }
      rolls++;
    }
  };
  await page.locator(".area").first().locator(".btn", { hasText: "すごろくへ" }).click();
  await page.locator(".board").waitFor();
  assert.equal(await page.locator(".sq").count(), 24);
  await page.screenshot({ path: `${SHOTS}/${name}-board.png` });
  let battles = 0;
  for (;;) {
    const fight = await toFight(battles === 0);
    if (battles === 0) await page.screenshot({ path: `${SHOTS}/${name}-board-fight.png` });
    const boss = (await fight.innerText()).includes("ボス");
    await fight.click();
    if (boss) break;
    await page.locator(".floor-tag", { hasText: "マスめ" }).waitFor();
    await clear();
    assert.ok((await page.locator("h1").innerText()).includes("たおした"));
    if (battles++ === 0) await page.screenshot({ path: `${SHOTS}/${name}-adv-clear.png` });
    await page.locator(".after .btn.main", { hasText: "すごろく" }).click();
    await page.locator(".board").waitFor();
  }
  assert.ok(battles >= 2, `バトルは${battles}回`);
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
  // 図鑑でモンスターを押すと、説明・たかさ・おもさ・進化が出る
  await page.locator(".entry", { hasText: "ランタンタ" }).click();
  await page.locator(".zukan-detail .desc").waitFor();
  assert.ok((await page.locator(".zukan-detail").innerText()).includes("ガラス"));
  assert.ok((await page.locator(".zukan-detail .evo").innerText()).includes("したすがた"));
  await page.screenshot({ path: `${SHOTS}/${name}-zukan-detail.png` });
  await press("もどる");
  // 次のダンジョン（逆九九の洞くつ）が開いている。まちがえて解説を見つづけると、HPが0になってスタートから
  await page.locator(".btn.adv").click();
  await page.locator(".area").first().waitFor();
  assert.equal(await page.locator(".area.locked").count(), 8);
  await page.waitForTimeout(400);
  await page.screenshot({ path: `${SHOTS}/${name}-adv-map2.png` });
  await page.locator(".area").nth(1).locator(".btn", { hasText: "すごろくへ" }).click();
  await page.locator(".board").waitFor();
  await (await toFight(false)).click();
  await page.locator(".floor-tag", { hasText: "マスめ" }).waitFor();
  while (!(await page.locator(".result").count())) await answer(true);
  await page.locator(".floor-result.fail").waitFor();
  await page.screenshot({ path: `${SHOTS}/${name}-adv-fail.png` });
  await page.locator(".after .btn.main").click();
  await page.locator(".sq.start.here").waitFor();
  // 無限タワー：3階までのぼって、あとはまちがえる。まちがいは答えを見せて次へ
  await page.goto(`http://localhost:${PORT}/?title=0`);
  await page.locator(".btn.adv").click();
  await page.locator(".tower-banner").click();
  await page.locator(".floor-tag.tower", { hasText: "1階" }).waitFor();
  for (let i = 0; i < 3; i++) await answer();
  await page.locator(".floor-tag.tower", { hasText: "4階" }).waitFor();
  await page.screenshot({ path: `${SHOTS}/${name}-tower.png` });
  let misses = 0;
  while (!(await page.locator(".result").count())) {
    await page.keyboard.type(String((await solve()) + 1));
    await page.keyboard.press("Enter");
    await page.locator(".say", { hasText: "ざんねん" }).waitFor();
    if (!misses++) await page.screenshot({ path: `${SHOTS}/${name}-tower-miss.png` });
    await page.waitForFunction(() => document.querySelector(".result") || document.querySelector(".slot.answer")?.textContent.trim() === "", null, { timeout: 8000 });
  }
  assert.ok((await page.locator("h1").innerText()).includes("3"), "のぼった階");
  assert.ok((await page.locator(".floor-result").innerText()).includes("新記録"));
  await page.screenshot({ path: `${SHOTS}/${name}-tower-result.png` });
  await press("もう一度のぼる");
  await page.locator(".floor-tag.tower", { hasText: "1階" }).waitFor();
  console.log(name, "adventure OK");
  await page.close();
}
assert.deepEqual(errors, []);
await browser.close();
await server.close();
