// しゅぎょう（練習）のごほうび・未来の大陸・ボスの真の姿・称号を、画面で通して確かめる。npm run build の後に実行する。
import { DAY_TZ } from "./daytime.mjs";
import assert from "node:assert/strict";
import { preview } from "vite";
import { chromium } from "playwright";

const PORT = Number(process.env.PORT ?? 4190);
const SHOTS = process.env.SHOTS ?? "/tmp/shots";
const server = await preview({ preview: { port: PORT } });
const browser = await chromium.launch({ executablePath: process.env.CHROME || undefined });
const sizes = { tablet: [1180, 820], phone: [375, 667] };

for (const [name, [w, h]] of Object.entries(sizes).filter(([n]) => !process.env.ONLY || process.env.ONLY === n)) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1, timezoneId: DAY_TZ });
  const page = await ctx.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  // 仲間のさそいは、ことわって先へ
  await page.addInitScript(() => {
    new MutationObserver(() => document.querySelectorAll(".invite.asking .btn:not(.main)").forEach((x) => x.click())).observe(document, { subtree: true, childList: true });
  });
  await page.goto(`http://localhost:${PORT}/?title=0&wait=0`);
  const press = (t) => page.locator("button", { hasText: t }).first().click();
  const shot = (s) => page.screenshot({ path: `${SHOTS}/${name}-f-${s}.png`, fullPage: true });
  /** 式から答えを出す。小数は [整数, 小数第一位] */
  const answerOf = async () => {
    const f = (await page.locator(".formula").innerText()).replace(/\s/g, "");
    const lead = (await page.locator(".lead").count()) ? await page.locator(".lead").innerText() : "";
    let m;
    if ((m = f.match(/^(\d+)分の(\d+)([＋−])\d+分の(\d+)＝/))) return m[3] === "＋" ? +m[2] + +m[4] : m[2] - m[4];
    if ((m = f.match(/^(\d+)分の(\d+)([×÷])(\d+)＝/))) return m[3] === "×" ? m[2] * m[4] : m[2] / m[4];
    if (/面積/.test(f)) {
      const n = lead.match(/\d+/g).map(Number);
      return /正方形/.test(lead) ? n.at(-1) ** 2 : n[0] * n[1];
    }
    if ((m = f.match(/^([\d.]+)([＋−])([\d.]+)＝/))) return Math.round((m[2] === "＋" ? Number(m[1]) + Number(m[3]) : Number(m[1]) - Number(m[3])) * 10) / 10;
    if ((m = f.match(/^([\d.]+)([×÷])([\d.]+)＝/))) return m[2] === "×" ? Number(m[1]) * Number(m[3]) : Number(m[1]) / Number(m[3]);
    throw new Error(`わからない式: ${f}`);
  };
  let shotWhy = false;
  let waited = false;
  const decimal = async () => (await page.locator(".slot").count()) === 2;
  const answer = async () => {
    let v = await answerOf();
    if (await decimal()) {
      const r = Math.round(v * 10);
      v = [Math.floor(r / 10), r % 10];
    }
    if (Array.isArray(v)) {
      await page.keyboard.type(String(v[0]));
      if (await page.locator(".slot").first().evaluate((s) => s.classList.contains("now"))) await page.keyboard.press("Enter");
      await page.keyboard.type(String(v[1]));
    } else await page.keyboard.type(String(v));
    await page.keyboard.press("Enter");
    await page.waitForFunction(() => document.querySelector(".result") || document.querySelector(".slot.right"), null, { timeout: 8000 })
      .then(async () => {
        if (!shotWhy && (await page.locator(".why").count())) {
          shotWhy = true;
          await page.screenshot({ path: `${SHOTS}/${name}-f-why.png` });
        }
        // しくみが出たら、「次の問題へ」を押すまで進まない（1回だけ、待って確かめる）
        if (await page.locator(".why").count()) {
          if (!waited) {
            waited = true;
            await page.waitForTimeout(3500);
            assert.ok((await page.locator(".btn.next, .next-wait").count()) > 0, "時間では進まない");
            assert.equal(await page.locator(".formula").count(), 0, "正解のあとは式を消す");
            assert.equal(await page.locator(".say .explain-doc h3").count(), 3, "正解のあとも、くわしい解説を出す（この先は ボタン）");
            await shot("right-doc");
          }
          await page.locator(".btn.next").click();
        }
      }).catch(async (e) => {
      await page.screenshot({ path: `${SHOTS}/${name}-f-fail.png` });
      throw e;
    });
    await page.waitForFunction(() => {
      const xs = [...document.querySelectorAll(".slot")];
      return document.querySelector(".result") || (xs.length > 0 && xs.every((s) => s.classList.contains("answer") && s.textContent.trim() === ""));
    });
  };
  const clear = async () => {
    while (!(await page.locator(".result").count()))
      await answer().catch(async (e) => {
        await page.screenshot({ path: `${SHOTS}/${name}-f-fail.png` });
        throw e;
      });
  };
  const practice = async (chip) => {
    await press("しゅぎょう");
    await page.locator(".units .chip", { hasText: chip }).first().click();
    await page.locator(".five .chip", { hasText: /^5$/ }).click();
    await press("かいし");
    await page.locator(".formula").waitFor();
  };

  // たまごをかえして、しゅぎょうの間へ
  await page.locator(".egg").first().click();
  await press("このたまごにする");
  await page.locator(".hud").waitFor();
  await press("しゅぎょう");
  await page.locator(".train-card").waitFor();
  assert.ok((await page.locator(".units .chip").count()) >= 19, "未来の大陸の単元が出る");
  await page.locator(".units .chip", { hasText: "小数の" }).first().click();
  await shot("prepare");
  await press("もどる");

  // 小数のかけ算（答えの欄が2つ：□.□）
  await practice("小数の");
  await page.waitForTimeout(400);
  await shot("decimal");
  assert.equal(await page.locator(".slot").count(), 2);
  assert.ok((await page.locator(".bridge").innerText()).includes("3年"), "3年のどの学習とつながるかを出す");
  // わざとまちがえて解説を見る：つながり → しくみ → 答え の順
  await page.keyboard.type("0");
  await page.keyboard.press("Enter");
  await page.keyboard.type("0");
  await page.keyboard.press("Enter");
  await press("解説");
  await page.waitForTimeout(300);
  // 見えているのは 3年で習ったこと・考え方・たしかめ。「この先」は ボタンで ひらく
  assert.equal(await page.locator(".explain-doc h3").count(), 3, "3年で習ったこと・考え方・たしかめ");
  await page.locator(".doc-more .chip", { hasText: "この" }).click();
  assert.equal(await page.locator(".explain-doc h3").count(), 4, "この先を ひらく");
  await shot("explain");
  await page.locator(".btn.next").click();
  await page.locator(".slot.answer").first().waitFor();
  // 正解すると、しくみの一言が出る
  await clear();
  await page.locator(".train-gain").waitFor();
  await shot("result");
  assert.ok((await page.locator(".train-gain").innerText()).includes("こうげき"));
  await press("ここまで");
  if (await page.locator("button", { hasText: "たまごを見る" }).count()) {
    await press("たまごを見る");
    await page.locator(".scene.open").waitFor();
    await press("ホームへ");
  }

  // 3年の単元も、しゅぎょうでは、くわしい解説（前に習ったこと・考え方・たしかめ・この先）
  // ここだけは、解説を読む時間を待つ ふつうの設定で開く
  await page.goto(`http://localhost:${PORT}/?title=0`);
  await page.locator(".hud").waitFor();
  await practice("わり算");
  await page.waitForTimeout(2500);
  await page.keyboard.type("99");
  await page.keyboard.press("Enter");
  await press("解説");
  await page.locator(".next-wait").waitFor();
  await shot("explain3-wait");
  assert.equal(await page.locator(".btn.next").count(), 0, "読む時間のあいだは、次の問題へ を出さない");
  assert.equal(await page.locator(".play.doc .formula, .play.doc .ask-top, .play.doc .good").count(), 0, "解説の時は、式・タイマー・コメントを消す");
  await page.waitForTimeout(300);
  // 図が いちばん上。見えているのは 考え方・たしかめ だけ（前に習ったこと・この先は ボタン）
  assert.equal(await page.locator(".explain-doc h3").count(), 2, "考え方・たしかめ");
  assert.equal(await page.locator(".explain-doc .doc-fig").count(), 1, "図を出す");
  await page.locator(".doc-more .chip", { hasText: "この" }).click();
  assert.ok((await page.locator(".explain-doc").innerText()).includes("未来"), "この先で、未来の大陸とのつながりを出す");
  await shot("explain3");
  await page.locator(".btn.next").click();
  await page.locator(".slot.answer").first().waitFor();
  await clear();
  await press("ここまで");
  await page.goto(`http://localhost:${PORT}/?title=0&wait=0`);
  await page.locator(".hud").waitFor();

  // 小数のたし算・ひき算・分数・面積
  await practice("たし算・ひき算");
  await shot("shotashi");
  await clear();
  await press("ここまで");
  await practice("分数");
  await shot("bunsu");
  await clear();
  await press("ここまで");
  await practice("面積");
  await shot("menseki");
  await clear();
  await press("ここまで");

  // つよさ：しゅぎょう・しょうごう。称号をつけると、ホームに出る
  await page.locator("button", { hasText: "つよさ" }).click();
  await page.locator(".waza-list").waitFor();
  await shot("rec-train");
  await page.locator(".tabs .chip", { hasText: "しょうごう" }).click();
  await page.locator(".titles li.got").first().waitFor();
  await page.locator(".titles li.got .chip").first().click();
  await page.locator(".titles li.on").waitFor();
  await shot("rec-titles");
  await press("もどる");
  await page.locator(".hud-title").waitFor();
  await shot("home-title");

  // はじまりの大陸のメダルを10こ、九九のしゅぎょうを30問分にして、未来の大陸と真の姿を見る
  await page.evaluate(async () => {
    const home = ["kuku", "gyaku", "warizan", "amari", "nanju", "tashizan", "hikizan", "tani", "tokei", "mix"];
    await new Promise((ok, ng) => {
      const q = indexedDB.open("sansu-monster.main");
      q.onsuccess = () => {
        const t = q.result.transaction(["adventure", "monsters"], "readwrite");
        for (const id of home) t.objectStore("adventure").put({ id, floor: 1, at: null, fight: null, key: false, door: false, opened: [], next: 0, wins: 0, hp: null, medal: true, clears: 1, clearedAt: null, best: 0, last: null });
        const ms = t.objectStore("monsters").getAll();
        ms.onsuccess = () => {
          const m = ms.result.at(-1);
          t.objectStore("monsters").put({ ...m, xp: Math.max(m.xp ?? 0, 2500), train: { ...(m.train ?? {}), kuku: 30 } });
        };
        t.oncomplete = ok;
        t.onerror = ng;
      };
    });
  });
  await page.reload();
  await page.locator("button.adv").click();
  await page.locator(".land-head").waitFor();
  await page.locator(".land-head").scrollIntoViewIfNeeded();
  await page.screenshot({ path: `${SHOTS}/${name}-f-mirai.png` });
  assert.equal(await page.locator(".spot.mirai:not(.locked)").count(), 1, "未来の大陸の1つ目だけ開く");
  await page.locator(".spot").first().click();
  await page.locator(".spot-info .true-btn").click();
  await page.locator(".rpg.true").waitFor();
  await page.waitForTimeout(2200);
  await page.screenshot({ path: `${SHOTS}/${name}-f-true.png` });
  // わざゲージが満タンになったら「わざ」を おして正解すると、わざが出る
  const kuku = async () => {
    const t = (await page.locator(".formula").innerText()).trim();
    const [a, b] = t.match(/\d+/g).map(Number);
    await page.keyboard.type(String(/＝$/.test(t) ? (t.includes("÷") ? a / b : a * b) : b / a));
    await page.keyboard.press("Enter");
  };
  // 冒険は 時間で区切る ターン：わざは、ためた ちからの こうげき（ターンの おわり）で 出る
  let waza = false;
  let armedNow = false;
  for (let i = 0; i < 90 && !(await page.locator(".result").count()); i++) {
    if (!waza && !armedNow && (await page.locator(".waza-btn.full").count())) {
      await page.locator(".waza-btn").click();
      armedNow = true;
    }
    if (await page.locator(".turn-bar.foe").count()) {
      await page.waitForFunction(() => document.querySelector(".result") || document.querySelector(".turn-bar:not(.foe)"), null, { timeout: 15000 });
      continue;
    }
    if (await page.locator(".formula").count()) await kuku();
    if (armedNow && !waza) {
      await page.waitForFunction(() => document.querySelector(".result") || document.querySelector(".rpg.waza"), null, { timeout: 30000 });
      if (await page.locator(".rpg.waza").count()) {
        waza = true;
        await page.waitForTimeout(250);
        await page.screenshot({ path: `${SHOTS}/${name}-f-waza.png` });
      }
    }
    await page.waitForFunction(() => document.querySelector(".result") || document.querySelector(".turn-bar.foe") || document.querySelector(".slot.answer")?.textContent.trim() === "", null, { timeout: 15000 });
  }
  if (!waza) await page.screenshot({ path: `${SHOTS}/${name}-f-nowaza.png` });
  assert.ok(waza, "わざが出る");
  // 真の姿は Lv19。レベルが 足りないと 負けることもある（勝ち負けは 単体テストで たしかめる）
  await page.locator(".floor-result.true, .floor-result.truefail").first().waitFor({ timeout: 90000 });
  await shot("true-win");
  assert.deepEqual(errors, []);
  console.log(`${name} future OK`);
  await ctx.close();
}
await browser.close();
server.httpServer.close();
