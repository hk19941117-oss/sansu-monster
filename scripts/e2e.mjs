// 本番用ビルドを実際のブラウザで操作して確かめる。npm run build の後に実行する。
import { chromium } from "playwright";
import { preview } from "vite";
import { mkdirSync } from "node:fs";
import assert from "node:assert/strict";

const out = process.env.SHOTS ?? "shots";
mkdirSync(out, { recursive: true });
const server = await preview({ preview: { port: 4173 } });
const url = "http://localhost:4173/";
const browser = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : {});
const sizes = { tablet: [1180, 820, true], tabletTall: [820, 1180, true], phone: [375, 667, true], pc: [1366, 768, false] };

for (const [name, [width, height, touch]] of Object.entries(sizes)) {
  const ctx = await browser.newContext({ viewport: { width, height }, hasTouch: touch });
  const page = await ctx.newPage();
  const errors = [];
  const outside = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  page.on("request", (r) => !r.url().startsWith(url) && !/^(data|blob):/.test(r.url()) && outside.push(r.url()));
  const shot = (n) => page.screenshot({ path: `${out}/${name}-${n}.png` });
  const noOverflow = async (w) => assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${name} ${w}: 横にはみ出し`);
  const press = (t) => page.locator("button", { hasText: t }).first()[touch ? "tap" : "click"]();
  const answerOf = async () => {
    const [a, b] = (await page.locator(".formula span").innerText()).match(/\d+/g).map(Number);
    return a * b;
  };
  const type = async (v) => {
    if (touch) for (const c of String(v)) await page.locator(".key", { hasText: new RegExp(`^${c}$`) }).tap();
    else await page.keyboard.type(String(v));
  };
  const enter = () => (touch ? page.locator(".key.go").tap() : page.keyboard.press("Enter"));
  const slotIs = (c) => page.locator(`.slot.${c}`).waitFor();
  const moved = (n) => page.locator(".left", { hasText: new RegExp(`^${n}`) }).waitFor();

  await page.goto(url);
  await page.locator(".egg").first().waitFor();
  await page.evaluate(() => document.fonts.ready);
  await shot("1-egg");
  await noOverflow("egg");
  await page.locator(".egg").nth(name === "phone" ? 2 : name === "pc" ? 1 : 0).click();
  await press("このたまごにする");
  await page.locator(".status").waitFor();
  await shot("2-home-egg");
  await press("算数の");
  await page.locator(".dans .chip", { hasText: /^7$/ }).click();
  await page.locator(".five .chip", { hasText: /^5$/ }).click();
  await shot("3-prepare");
  await noOverflow("prepare");
  await press("める");

  // 1問目：自力
  await moved(1);
  await shot("4-question");
  await noOverflow("question");
  if (touch) {
    const fits = await page.evaluate(() => document.documentElement.scrollHeight <= innerHeight + 1);
    assert.ok(fits, `${name}: 問題画面が縦に収まらない`);
  }
  await type(await answerOf());
  await enter();
  await slotIs("right");
  if (!touch) for (let i = 0; i < 4; i++) await page.keyboard.press("Enter");
  await moved(2);
  // 2問目：まちがい → もう一度
  await type(99);
  await enter();
  await page.locator(".choices").waitFor();
  await shot("5-choose");
  await press("もう一度");
  await type(await answerOf());
  await enter();
  await moved(3);
  // 3問目：まちがい → ヒント3段階 → 正解
  // 急いだ誤答と見なされないよう、人と同じくらいの間をあける
  for (let h = 0; h < 3; h++) {
    await page.waitForTimeout(900);
    await type(98);
    await enter();
    await press("ヒントを見る");
    await page.locator(".say p").waitFor();
    await shot(`6-hint${h + 1}`);
    await noOverflow("hint");
    if (touch) assert.ok(await page.evaluate(() => document.documentElement.scrollHeight <= innerHeight + 1), `${name}: ヒント${h + 1}で数字ボタンがはみ出す`);
  }
  await type(98);
  await enter();
  assert.equal(await page.locator(".choices .btn").count(), 2, "ヒントを使い切ったら、ヒントのボタンは出ない");
  await press("もう一度");
  await type(await answerOf());
  await enter();
  await moved(4);
  // 4問目の途中で閉じる → 続きから
  await type(97);
  await page.reload();
  await press("つづきから");
  await moved(4);
  await type(97);
  await enter();
  await press("解説");
  await slotIs("explain");
  await shot("7-explain");
  await noOverflow("explain");
  await press("つぎへ");
  await moved(5);
  await type(await answerOf());
  await enter();
  if (!touch) await page.keyboard.press("Enter");
  await page.locator(".result").waitFor();
  await shot("8-result");
  await noOverflow("result");
  const data = await page.evaluate(
    () =>
      new Promise((ok) => {
        const q = indexedDB.open("sansu-monster.main");
        q.onsuccess = () => {
          const t = q.result.transaction(["attempts", "monsters"]);
          const a = t.objectStore("attempts").getAll();
          const m = t.objectStore("monsters").getAll();
          t.oncomplete = () => ok({ a: a.result, m: m.result });
        };
      }),
  );
  const byIndex = data.a.sort((x, y) => (x.id.split(":")[1] < y.id.split(":")[1] ? -1 : 1)).map((x) => x.outcome);
  assert.deepEqual(byIndex, ["first", "retry", "hint", "explained", "first"]);
  assert.equal(data.m[0].xp, 45);

  // 45点なので卵はまだ。同じ練習をもう一度して、かえす
  await press("同じ");
  await moved(1);
  await type(await answerOf());
  await enter();
  await moved(2);
  await press("ここで");
  await page.locator(".dialog").waitFor();
  await shot("9-quit");
  await page.locator(".dialog .btn").first().click();
  await page.locator(".result").waitFor();
  await press("たまごを見る");
  await page.locator(".scene.open").waitFor();
  await page.waitForTimeout(900);
  await shot("10-hatch");
  await press("ホームへ");
  await page.locator(".who b").waitFor();
  await shot("11-home");
  await noOverflow("home");
  await press("設定");
  await page.locator(".switch").first().click();
  await shot("12-settings");
  const dl = page.waitForEvent("download");
  await press("ファイルに書き出す");
  assert.match((await dl).suggestedFilename(), /^sansu-monster_\d{4}-\d\d-\d\d\.json$/);
  await page.locator(".danger .btn").click();
  await page.locator(".danger .btn").last().click();
  await page.locator(".danger .btn").last().click();
  await page.locator(".egg").first().waitFor();

  assert.deepEqual(errors, [], name);
  assert.deepEqual(outside, [], `${name}: 外部への通信`);
  console.log(`${name} ${width}x${height} OK`);
  await ctx.close();
}
await browser.close();
await server.close();
