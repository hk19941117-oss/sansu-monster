// 冒険：九九の塔の洞くつを矢印キーで歩き、出会ったモンスターとたたかい、かぎを取ってボスをたおす。メダルと図鑑を確かめる。HPが0になると入口にもどることも。npm run build の後に実行する。
import { DAY_TZ } from "./daytime.mjs";
import { chromium } from "playwright";
import { preview } from "vite";
import assert from "node:assert/strict";

const PORT = Number(process.env.PORT ?? 4182);
const SHOTS = process.env.SHOTS ?? "shots";
const server = await preview({ preview: { port: PORT } });
const browser = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : {});
const errors = [];
for (const [name, viewport] of Object.entries({ tablet: { width: 1180, height: 820 }, phone: { width: 375, height: 667 } })) {
  const page = await browser.newPage({ viewport, timezoneId: DAY_TZ });
  // 勝ったあとに、たまに「仲間になりたそうに見ている」が出る。このテストでは「やめておく」を押して進む
  await page.addInitScript(() => new MutationObserver(() => (document.querySelector(".invite.asking .btn:not(.main)")?.click(), document.querySelector(".slot.timeout") && document.querySelector(".btn.next")?.click())).observe(document, { childList: true, subtree: true }));
  page.on("pageerror", (e) => errors.push(String(e)));
  await page.goto(`http://localhost:${PORT}/?title=0&wait=0&turnms=4000`);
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
      await page.locator(".btn.next").click();
    }
    await settle();
  };
  // 時間いっぱい 解ける：1ターンに 5問 答えたら、ターンの おわりを 待つ
  const clear = async () => {
    while (!(await page.locator(".result").count())) {
      if (!(await page.locator(".turn-bar").count())) {
        await answer();
        continue;
      }
      for (let k = 0; k < 8 && !(await page.locator(".result").count()); k++) {
        if (await page.locator(".formula").count()) await answer();
        else await page.waitForTimeout(200);
      }
      await page.locator(".turn-bar.foe, .result").first().waitFor({ timeout: 30000 });
      await page.locator(".turn-bar:not(.foe), .result").first().waitFor({ timeout: 10000 });
    }
  };
  // たまごをかえす
  await page.locator(".egg").first().click();
  await press("このたまごにする");
  await press("しゅぎょう");
  await page.locator(".five .chip", { hasText: /^5$/ }).click();
  await press("かいし");
  await clear();
  await press("たまごを見る");
  await page.waitForTimeout(2200);
  await press("ホームへ");
  // 冒険
  await page.locator(".btn.adv").click();
  await page.locator(".spot").first().waitFor();
  // せかいちず：はじまりの大陸10＋うら＋未来の大陸10。はじめは九九の塔だけ開いている
  assert.equal(await page.locator(".spot").count(), 21);
  assert.equal(await page.locator(".spot.locked").count(), 20);
  // 開いていないダンジョンを えらぶと、開き方が出る
  await page.locator(".spot").nth(1).click();
  await page.locator(".spot-info.locked").waitFor();
  await page.locator(".spot").first().click();
  await page.screenshot({ path: `${SHOTS}/${name}-adv-map.png` });
  // てもち：おすすめレベルと、仲間えらび（まだ 仲間が いない時の 文）
  assert.ok((await page.locator(".team-row .rec").innerText()).includes("Lv"));
  await page.locator(".team-slot.empty").first().click();
  await page.locator(".team-picker").waitFor();
  // さいしょの モンスターも えらべる（はじめは 入っている）
  assert.equal(await page.locator(".team-choice[aria-pressed=true]").count(), 1);
  await page.screenshot({ path: `${SHOTS}/${name}-adv-team.png` });
  await page.locator(".team-picker .btn", { hasText: "やめる" }).click();
  // 洞くつ：画面のマップから道を調べて、矢印キーで1歩ずつ歩く。行き先は、かぎ→ボス
  const look = () =>
    page.evaluate(() => ({
      tiles: [...document.querySelectorAll(".tile")].map((t) => t.dataset.k),
      w: Number(getComputedStyle(document.querySelector(".cave-map")).getPropertyValue("--w")),
      at: Number(document.querySelector(".hero").dataset.at),
      key: !!document.querySelector(".key-badge.got"),
    }));
  const KEYS = { [-1]: "ArrowLeft", 1: "ArrowRight" };
  /** 次の1歩の向き。とびらはかぎがあれば通れる */
  const nextKey = ({ tiles, w, at, key }) => {
    const goal = tiles.indexOf(key ? "boss" : "key");
    const from = new Map([[at, -1]]);
    const q = [at];
    while (q.length) {
      const i = q.shift();
      if (i === goal) break;
      for (const n of [i - 1, i + 1, i - w, i + w]) {
        const t = tiles[n];
        if (from.has(n) || !t || t === "wall" || (t === "door" && !key) || (t === "boss" && n !== goal)) continue;
        from.set(n, i);
        q.push(n);
      }
    }
    let n = goal;
    while (from.get(n) !== at) n = from.get(n);
    return KEYS[n - at] ?? (n - at === -w ? "ArrowUp" : "ArrowDown");
  };
  /** バトルが始まるまで歩く。ボスなら true */
  const toFight = async (shots) => {
    let steps = 0;
    for (;;) {
      if (await page.locator(".cave-dock .btn", { hasText: "たたかう" }).count()) {
        const boss = (await page.locator(".cave-dock .btn").innerText()).includes("ボス");
        await page.locator(".cave-dock .btn").click();
        return boss;
      }
      const s = await look();
      const before = await page.locator(".cave-dock .msg .typed").getAttribute("aria-label").catch(() => null);
      await page.keyboard.press(nextKey(s));
      await page.waitForFunction(
        ([at, msg]) => document.querySelector(".play") || document.querySelector(".cave-view.meet") || Number(document.querySelector(".hero")?.dataset.at) !== at || document.querySelector(".cave-dock .msg .typed")?.getAttribute("aria-label") !== msg,
        [s.at, before],
      );
      if (shots && steps++ === 6) await page.screenshot({ path: `${SHOTS}/${name}-cave-walk.png` });
      if (await page.locator(".cave-view.meet").count()) {
        if (shots === true) {
          await page.waitForTimeout(500);
          await page.screenshot({ path: `${SHOTS}/${name}-cave-meet.png` });
          shots = "done";
        }
        const boss = await page.locator(".cave-view.meet.boss").count();
        await page.locator(".play").waitFor();
        return !!boss;
      }
    }
  };
  await page.locator(".spot-info .btn", { hasText: "ダンジョン" }).click();
  await page.locator(".cave-view").waitFor();
  assert.equal(await page.locator(".tile").count(), 17 * 15);
  await page.waitForTimeout(400);
  await page.screenshot({ path: `${SHOTS}/${name}-cave.png` });
  let battles = 0;
  let sawKey = false;
  for (;;) {
    const boss = await toFight(battles === 0);
    if (boss) break;
    await page.locator(".floor-tag").waitFor();
    await clear();
    assert.ok((await page.locator("h1").innerText()).includes("たおした"));
    if (battles++ === 0) await page.screenshot({ path: `${SHOTS}/${name}-adv-clear.png` });
    await page.locator(".after .btn.main", { hasText: "ダンジョン" }).click({ timeout: 15000 }).catch(async (e) => {
      await page.screenshot({ path: `${SHOTS}/${name}-adv-noback.png`, fullPage: true });
      throw e;
    });
    await page.locator(".cave-view").waitFor();
    if (!sawKey && (await page.locator(".key-badge.got").count())) {
      sawKey = true;
      await page.screenshot({ path: `${SHOTS}/${name}-cave-key.png` });
    }
  }
  assert.ok(battles >= 3, `バトルは${battles}回`);
  // ボス：おこるまで（HPが半分まで）正解してから、1問まちがえて解説を見る
  await page.locator(".floor-tag", { hasText: "ボス" }).waitFor();
  await page.screenshot({ path: `${SHOTS}/${name}-adv-boss.png` });
  // ターン制：相手のレベルと、ターンの 時計が出る
  assert.ok((await page.locator(".fighter.enemy .lv").innerText()).startsWith("Lv"));
  await page.locator(".turn-bar").waitFor();
  // 1ターンに 2問ずつ 答えて、ターンの おわりの こうげきを 待つ（ボスが おこるまで）
  for (let i = 0; i < 20 && !(await page.locator(".fighter.angry").count()); i++) {
    for (let k = 0; k < 10; k++) await answer();
    await page.locator(".turn-bar.foe").waitFor({ timeout: 30000 });
    await page.locator(".turn-bar:not(.foe)").waitFor({ timeout: 10000 }).catch(async (e) => {
      await page.screenshot({ path: `${SHOTS}/${name}-adv-bossfail.png` });
      throw e;
    });
  }
  assert.ok(await page.locator(".fighter.angry").count());
  const hp = async () => Number((await page.locator(".me .hp span").innerText()).match(/\d+/)[0]);
  const before = await hp();
  const [a, b] = (await page.locator(".formula").innerText()).match(/\d+/g).map(Number);
  await page.keyboard.type(String(a * b + 1));
  await page.keyboard.press("Enter");
  // 時間で区切る ターン：まちがえても すぐには ダメージを うけない（時間が へるだけ）
  await page.locator("button", { hasText: "もう一度考える" }).waitFor();
  assert.equal(await hp(), before, "まちがえても すぐには へらない");
  // ターンの おわりに、相手が こうげきしてくる
  // ターンの おわり：こちらの こうげき（ためた数）→ 相手の こうげき
  await page.locator(".turn-bar.foe").waitFor({ timeout: 30000 }).catch(async (e) => {
    await page.screenshot({ path: `${SHOTS}/${name}-adv-bossfail.png` });
    throw e;
  });
  await page.waitForTimeout(300);
  await page.screenshot({ path: `${SHOTS}/${name}-adv-mine.png` });
  await page.locator(".fighter.me .pop").waitFor({ timeout: 10000 });
  await page.waitForTimeout(300);
  await page.screenshot({ path: `${SHOTS}/${name}-adv-angry.png` });
  assert.ok((await page.locator(".msg .typed").getAttribute("aria-label")).includes("こうげき"));
  await page.locator(".turn-bar:not(.foe)").waitFor({ timeout: 10000 });
  assert.ok((await hp()) < before, "ターンの おわりに こうげきされた");
  await press("解説");
  await page.waitForTimeout(300);
  await page.locator(".btn.next").click();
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
  await page.locator(".spot").first().waitFor();
  assert.equal(await page.locator(".spot.locked").count(), 19);
  assert.equal(await page.locator(".spot").first().locator(".stars").innerText(), "★★");
  await page.waitForTimeout(400);
  await page.screenshot({ path: `${SHOTS}/${name}-adv-map2.png` });
  // 答えないまま ターンが すぎると、相手の こうげきで 手持ちが たおれ、入口へ（テスト用に ターンを 短くする）
  await page.goto(`http://localhost:${PORT}/?title=0&wait=0&turnms=700`);
  await page.locator(".btn.adv").click();
  await page.locator(".spot").nth(1).click();
  await page.locator(".spot-info .btn", { hasText: "ダンジョン" }).click();
  await page.locator(".cave-view").waitFor();
  assert.equal(await toFight(false), false);
  await page.locator(".floor-tag").waitFor();
  await page.locator(".result").waitFor({ timeout: 120000 }).catch(async (e) => { await page.screenshot({ path: `${SHOTS}/${name}-adv-stuck.png` }); throw e; });
  await page.locator(".floor-result.fail").waitFor();
  await page.screenshot({ path: `${SHOTS}/${name}-adv-fail.png` });
  // まけた時は「しゅぎょうで きたえる」：同じ 問題の しゅぎょうが はじまる（ターンの 時計は ない）
  await page.locator(".after .btn.main", { hasText: "しゅぎょう" }).click();
  await page.locator(".formula").waitFor();
  assert.equal(await page.locator(".turn-bar").count(), 0);
  assert.equal(await page.locator(".floor-tag").count(), 0);
  await page.waitForTimeout(300);
  await page.screenshot({ path: `${SHOTS}/${name}-adv-train.png` });
  // 無限タワー：3階までのぼって、あとはまちがえる。まちがいは答えを見せて次へ
  await page.goto(`http://localhost:${PORT}/?title=0&wait=0`);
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
  // たまごが かえりそうな時は「ようすを見る」が先に出る
  if (!(await page.locator("button", { hasText: "ようすを見る" }).count())) {
    await press("もう一度のぼる");
    await page.locator(".floor-tag.tower", { hasText: "1階" }).waitFor();
  }
  console.log(name, "adventure OK");
  await page.close();
}
assert.deepEqual(errors, []);
await browser.close();
await server.close();
