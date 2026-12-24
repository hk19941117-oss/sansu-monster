// 成長期への進化を、時計を早送りして何日かに分けて確かめる（進化の条件はレベル10だけ）。npm run build の後に実行する。
// 3問に1問まちがえて、すぐ解説を見る子：どの学び方の点も低いので、3つから選ぶ画面になる。
import { chromium } from "playwright";
import { preview } from "vite";
import assert from "node:assert/strict";

const PORT = Number(process.env.PORT ?? 4181);
const SHOTS = process.env.SHOTS ?? "shots";
const server = await preview({ preview: { port: PORT } });
const browser = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : {});
const errors = [];
for (const [name, viewport] of Object.entries({ tablet: { width: 1180, height: 820 }, phone: { width: 375, height: 667 } })) {
  const page = await browser.newPage({ viewport, timezoneId: "Asia/Tokyo" });
  // 勝ったあとに、たまに「仲間になりたそうに見ている」が出る。このテストでは「やめておく」を押して進む
  await page.addInitScript(() => new MutationObserver(() => (document.querySelector(".invite.asking .btn:not(.main)")?.click(), document.querySelector(".slot.timeout") && document.querySelector(".btn.next")?.click())).observe(document, { childList: true, subtree: true }));
  page.on("pageerror", (e) => errors.push(String(e)));
  await page.clock.install({ time: new Date("2026-12-18T09:00:00+09:00") });
  await page.goto(`http://localhost:${PORT}/?title=0&wait=0`);
  const press = (t) => page.locator("button", { hasText: t }).first().click();
  const settle = () => page.waitForFunction(() => document.querySelector(".result") || document.querySelector(".slot.answer")?.textContent.trim() === "");
  let n = 0;
  const answer = async () => {
    const [a, b] = (await page.locator(".formula").innerText()).match(/\d+/g).map(Number);
    const wrong = ++n % 3 === 0;
    await page.keyboard.type(String(a * b + (wrong ? 1 : 0)));
    await page.keyboard.press("Enter");
    if (wrong) {
      await press("解説");
      await page.locator(".btn.next").click();
    }
    await settle();
  };
  await page.locator(".egg").first().click();
  await press("このたまごにする");
  await press("しゅぎょう");
  await page.locator(".five .chip", { hasText: /^20$/ }).click();
  await page.locator(".row", { hasText: "むずかしい" }).locator(".chip", { hasText: "むずかしい" }).click();
  await press("かいし");
  for (let battle = 0; battle < 20; battle++) {
    while (!(await page.locator(".result").count())) await answer();
    if (await page.locator("button", { hasText: "ようすを見る" }).count()) break;
    // 1回ごとに次の日にする（結果の画面には制限時間がないので、ここで進める）
    await page.clock.fastForward("24:00:00");
    if (await page.locator("button", { hasText: "たまごを見る" }).count()) {
      await press("たまごを見る");
      await page.waitForTimeout(2200);
      await press("ホームへ");
      await press("つづきから");
    } else await press("同じ");
    // 次のバトルの問題が出てから進める
    await page.locator(".formula").waitFor();
  }
  // 進化する前のステータス（学び方の数字が出ている）
  await page.locator(".after .btn", { hasText: "ここまで" }).click();
  await page.locator("button", { hasText: "つよさ" }).click();
  await page.locator(".status .sheet").waitFor();
  await page.locator(".tabs .chip", { hasText: "まなびかた" }).click();
  await page.locator(".stat-num", { hasText: /\d/ }).first().waitFor();
  await page.screenshot({ path: `${SHOTS}/${name}-rec-before.png`, fullPage: true });
  await press("もどる");
  await press("ようすを見る");
  await page.locator(".way").first().waitFor({ timeout: 8000 });
  assert.equal(await page.locator(".way").count(), 3);
  await page.screenshot({ path: `${SHOTS}/${name}-grow-choose.png` });
  await page.locator(".way").nth(1).click();
  await page.locator("h1", { hasText: "ヒダガルに" }).waitFor();
  await page.waitForTimeout(700);
  await page.screenshot({ path: `${SHOTS}/${name}-grow-open.png` });
  assert.ok((await page.locator(".talk").innerText()).includes("ガル"));
  await press("ホームへ");
  await page.getByRole("heading", { name: "ヒダガル" }).waitFor();
  await page.waitForTimeout(600);
  await page.screenshot({ path: `${SHOTS}/${name}-grow-home.png` });
  // 開き直しても成長期のまま
  await page.reload();
  await page.getByRole("heading", { name: "ヒダガル" }).waitFor();
  // 学習の記録（ステータス）：つよさと学び方・できること・これまで
  await page.locator("button", { hasText: "つよさ" }).click();
  await page.locator(".status .sheet").waitFor();
  await page.locator(".waza-list").waitFor();
  await page.screenshot({ path: `${SHOTS}/${name}-rec-train.png`, fullPage: true });
  await page.locator(".tabs .chip", { hasText: "まなびかた" }).click();
  await page.locator(".trend").first().waitFor();
  assert.equal(await page.locator(".trend").count(), 6);
  await page.screenshot({ path: `${SHOTS}/${name}-rec-ways.png`, fullPage: true });
  await page.locator(".tabs .chip", { hasText: "できること" }).click();
  await page.locator(".kuku-map").waitFor();
  assert.ok((await page.locator(".kuku-map .cell.mastered, .kuku-map .cell.practice, .kuku-map .cell.review").count()) > 10);
  await page.screenshot({ path: `${SHOTS}/${name}-rec-map.png`, fullPage: true });
  await page.locator(".kuku-map .cell:not([disabled])").first().click();
  await page.locator(".detail").waitFor();
  await page.screenshot({ path: `${SHOTS}/${name}-rec-detail.png` });
  await page.locator(".tabs .chip", { hasText: "きろく" }).click();
  await page.locator(".past li").first().waitFor();
  await page.screenshot({ path: `${SHOTS}/${name}-rec-past.png` });
  await press("もどる");
  // 苦手克服：まちがえた問題から出る。ぜんぶ自分の力で解く
  await page.locator("button", { hasText: "リベンジ" }).first().click();
  await page.locator(".formula").waitFor();
  const asked = [];
  while (!(await page.locator(".result").count())) {
    asked.push(await page.locator(".formula").innerText());
    const [a, b] = (await page.locator(".formula").innerText()).match(/\d+/g).map(Number);
    await page.keyboard.type(String(a * b));
    await page.keyboard.press("Enter");
    await settle();
  }
  assert.ok(asked.length >= 1 && asked.length <= 10, `苦手克服の問題数 ${asked.length}`);
  await page.screenshot({ path: `${SHOTS}/${name}-weak-result.png`, fullPage: true });
  console.log(name, "grow OK", n, "問");
  await page.close();
}
assert.deepEqual(errors, []);
await browser.close();
await server.close();
