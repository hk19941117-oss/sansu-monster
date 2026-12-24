// 本番用ビルドを実際のブラウザで操作して確かめる。npm run build の後に実行する。
import { DAY_TZ } from "./daytime.mjs";
import { chromium } from "playwright";
import { preview } from "vite";
import { mkdirSync } from "node:fs";
import assert from "node:assert/strict";

const out = process.env.SHOTS ?? "shots";
mkdirSync(out, { recursive: true });
const PORT = Number(process.env.PORT ?? 4173);
const server = await preview({ preview: { port: PORT } });
const url = `http://localhost:${PORT}/`;
const browser = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : {});
const sizes = { tablet: [1180, 820, true], tabletTall: [820, 1180, true], phone: [375, 667, true], pc: [1366, 768, false] };

const only = process.env.ONLY;
for (const [name, [width, height, touch]] of Object.entries(sizes).filter(([n]) => !only || n === only)) {
  const ctx = await browser.newContext({ viewport: { width, height }, hasTouch: touch, timezoneId: DAY_TZ });
  const page = await ctx.newPage();
  // 勝ったあとに、たまに「仲間になりたそうに見ている」が出る。このテストでは「やめておく」を押して進む
  await page.addInitScript(() => new MutationObserver(() => (document.querySelector(".invite.asking .btn:not(.main)")?.click(), document.querySelector(".slot.timeout") && document.querySelector(".btn.next")?.click())).observe(document, { childList: true, subtree: true }));
  const errors = [];
  const outside = [];
  page.on("pageerror", (e) => errors.push(String(e)));
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  page.on("request", (r) => !r.url().startsWith(url) && !/^(data|blob):/.test(r.url()) && outside.push(r.url()));
  const shot = (n) => page.screenshot({ path: `${out}/${name}-${n}.png` });
  const noOverflow = async (w) => assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `${name} ${w}: 横にはみ出し`);
  const press = (t) => page.locator("button", { hasText: t }).first()[touch ? "tap" : "click"]();
  const answerOf = async () => {
    const t = (await page.locator(".formula").evaluate((f) => [...f.children].map((c) => (c.classList.contains("slot") ? "□" : c.textContent)).join("")));
    if (t === "□時□分") {
      const [, h, m, d, dir] = (await page.locator(".lead").innerText()).match(/(\d+)時(?:(\d+)分)?の(\d+)分(前|後)/);
      const x = +h * 60 + +(m ?? 0) + (dir === "後" ? +d : -d);
      return [Math.floor(x / 60), x % 60];
    }
    if (t.includes("あまり")) {
      const [a, b] = t.match(/\d+/g).map(Number);
      return [Math.floor(a / b), a % b];
    }
    const SIZE = { km: 1e6, m: 1e3, cm: 10, mm: 1, t: 1e6, kg: 1e3, g: 1, L: 1e3, dL: 100, mL: 1, 時間: 3600, 分: 60, 秒: 1 };
    if (/[a-zA-Z時分秒]/.test(t)) {
      // ふりがなを除いてから、左右の大きさが同じになる数を求める
      const [l, r] = t.replaceAll("びょう", "").split("＝");
      return [...l.matchAll(/(\d+)(\D+)/g)].reduce((k, m) => k + m[1] * SIZE[m[2]], 0) / SIZE[r.replace("□", "")];
    }
    const n = t.match(/\d+/g).map(Number);
    if (t.includes("÷")) return n[0] / n[1];
    if (t.includes("＋")) return n[0] + n[1];
    if (t.includes("−")) return n[0] - n[1];
    return t.endsWith("□") ? n[0] * n[1] : n[1] / n[0];
  };
  const type = async (v) => {
    if (Array.isArray(v)) {
      // 欄が2つの問題。1つ目が決まったけた数になれば自動で、ならなければ「つぎの□」で2つ目へ
      await type(v[0]);
      if (await page.locator(".slot").first().evaluate((s) => s.classList.contains("now"))) await enter();
      return type(v[1]);
    }
    if (touch) for (const c of String(v)) await page.locator(".key", { hasText: new RegExp(`^${c}$`) }).tap();
    else await page.keyboard.type(String(v));
  };
  const enter = () => (touch ? page.locator(".key.go").tap() : page.keyboard.press("Enter"));
  const slotIs = (c) => page.locator(`.slot.${c}`).first().waitFor();
  const hp = async (side) => Number((await page.locator(`.${side} .hp span`).innerText()).match(/HP\s*(\d+)/)[1]);
  // 相手のHPがこの値で、次の問題が出るまで待つ
  const moved = (n) => page.waitForFunction((n) => document.querySelector(".slot.answer")?.textContent.trim() === "" && document.querySelector(".enemy .hp span")?.textContent.startsWith(`HP ${n}／`), n);
  // 2つ目の欄だけをまちがえる
  const wrong = (v) => (Array.isArray(v) ? [v[0], v[1] === 8 ? 7 : 8] : v === 9999 ? 1 : v + 1);
  const solve = async () => {
    await type(await answerOf());
    await enter();
    await slotIs("right");
    assert.equal(await page.locator(".next").count(), 0, "正解の時は「つぎへ」を出さない");
  };
  // 名前とHPの文字が重なっていないか
  const apart = async (w) =>
    assert.ok(
      await page.evaluate(() => [...document.querySelectorAll(".hp")].every((h) => {
        const [a, b] = [h.querySelector("b"), h.querySelector("span")].map((e) => { const r = document.createRange(); r.selectNodeContents(e); return r.getBoundingClientRect(); });
        return a.right <= b.left || a.bottom <= b.top + 4;
      })),
      `${name}: ${w}で名前とHPが重なる`,
    );
  const fits = async (w) => (await apart(w), touch && assert.ok(await page.evaluate(() => document.documentElement.scrollHeight <= innerHeight + 1), `${name}: ${w}で画面からはみ出す`));

  // スタート画面：ロゴとモンスターが出て、押すと始まる
  await page.goto(`${url}?wait=0`);
  await page.locator(".title .start").waitFor();
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(900);
  await shot("0-title");
  await noOverflow("title");
  await page.locator(".title .start").click({ force: true });
  await page.locator(".egg").first().waitFor();
  await page.evaluate(() => document.fonts.ready);
  await shot("1-egg");
  await noOverflow("egg");
  await page.locator(".egg").nth(name === "phone" ? 2 : name === "pc" ? 1 : 0).click();
  await press("このたまごにする");
  await page.locator(".hud").waitFor();
  await shot("2-home-egg");
  await press("しゅぎょう");
  await page.locator(".dans .chip", { hasText: /^7$/ }).click();
  await page.locator(".five .chip", { hasText: /^5$/ }).click();
  await shot("3-prepare");
  await noOverflow("prepare");
  await press("かいし");

  // 1問目：自力。ボタンを押さなくても次へ進む
  await moved(50);
  assert.equal(await hp("me"), 50);
  assert.equal(await page.getByText("ここで").count(), 0);
  await shot("4-question");
  await noOverflow("question");
  await fits("問題画面");
  await solve();
  await shot("4b-right");
  await moved(40);
  // 2問目：まちがい → 自分のHPが減る → もう一度考えて正解しても、戻らない
  await type(99);
  await enter();
  await page.locator(".choices").waitFor();
  assert.equal(await hp("me"), 40);
  await page.waitForTimeout(500);
  await shot("5-choose");
  await fits("選ぶ場面");
  await press("もう一度");
  await solve();
  assert.equal(await hp("me"), 40);
  await moved(30);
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
    await fits(`ヒント${h + 1}`);
  }
  await type(98);
  await enter();
  assert.equal(await hp("me"), 30, "1問で減るのは1回だけ");
  assert.equal(await page.locator(".choices .btn").count(), 2, "ヒントを使い切ったら、ヒントのボタンは出ない");
  await press("もう一度");
  await solve();
  await moved(20);
  // 4問目の途中で閉じる → 同じ場面から続ける
  await type(97);
  await page.reload();
  await page.locator(".title .start").click({ force: true });
  await press("つづきから");
  await moved(20);
  const seen = await page.locator(".formula span").innerText();
  await type(97);
  await enter();
  await press("解説");
  await page.locator(".explain-doc, .slot.explain").first().waitFor();
  await shot("7-explain");
  await noOverflow("explain");
  await fits("解説");
  await page.locator(".btn.next").click();
  await moved(20);
  assert.equal(await hp("me"), 20);
  await solve();
  // 解説を見た問題がもう一度出て、解くと勝ち（HPは戻らない）
  await moved(10);
  assert.equal(await page.locator(".formula span").innerText(), seen);
  await shot("7b-again");
  await solve();
  assert.equal(await hp("me"), 20);
  assert.equal(await hp("enemy"), 0);
  await page.waitForTimeout(500);
  await shot("7c-win");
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
  assert.deepEqual(byIndex, ["first", "retry", "hint", "explained", "first", "retry"]);
  assert.equal(data.m[0].xp, 50);

  await press("たまごを見る");
  await page.locator(".scene.open").waitFor();
  await page.waitForTimeout(900);
  await shot("10-hatch");
  await press("ホームへ");
  await page.locator(".who b").waitFor();
  await shot("11-home");
  // さわると、ちがう言葉をしゃべる。ふきだしは場面からも「設定」からも、はみ出さない
  const heard = new Set();
  for (let i = 0; i < 12; i++) {
    heard.add(await page.locator(".bubble").innerText());
    await page.waitForTimeout(320);
    const bad = await page.evaluate(() => {
      const [b, g, s] = [".bubble", ".gear", ".scene"].map((q) => document.querySelector(q).getBoundingClientRect());
      const over = b.left < g.right && g.left < b.right && b.top < g.bottom && g.top < b.bottom;
      return over || b.top < s.top || b.left < 0 || b.right > innerWidth ? document.querySelector(".bubble").textContent : null;
    });
    if (bad) await shot("11x-bubble");
    assert.equal(bad, null, `${name}: ふきだしがはみ出す`);
    await page.locator(".buddy").click();
  }
  assert.ok(heard.size >= 8, `しゃべる言葉が少ない: ${heard.size}`);
  await page.waitForTimeout(500);
  await shot("11b-home");
  await noOverflow("home");
  // ほかの単元：どの難しさでも、問題・ヒント・解説が画面に収まり、答えられる
  for (const [i, [u, unit]] of [["逆", "gyaku"], ["わり算", "warizan"], ["たし算", "tashizan"], ["ひき算", "hikizan"], ["単位", "tani"], ["あまり", "amari"], ["何十", "nanju"], ["時こく", "tokei"], ["まぜこぜ", "mix"]].entries()) {
    const lv = (i + Object.keys(sizes).indexOf(name)) % 3;
    for (const level of ["tani", "tokei", "amari"].includes(unit) ? [0, 1, 2] : [lv]) {
      await press("しゅぎょう");
      await page.locator(".units").first().locator(".chip", { hasText: new RegExp(`^${u}`) }).click();
      await page.locator(".three .chip").nth(level).click();
      await page.locator(".five:not(.units) .chip", { hasText: /^5$/ }).click();
      await shot(`20-${unit}-prepare`);
      assert.ok(await page.locator("footer .btn").evaluate((b) => b.getBoundingClientRect().bottom <= innerHeight), `${name}: ${unit}の「始める」が見えない`);
      await press("かいし");
      await moved(50);
      await page.waitForTimeout(850);
      const v = await answerOf();
      await type(wrong(v));
      await enter();
      for (let h = 1; h <= 3; h++) {
        await press("ヒントを見る");
        await page.locator(".say p").waitFor();
        await shot(`21-${unit}-${level + 1}-hint${h}`);
        await noOverflow(`${unit} ヒント${h}`);
        await fits(`${unit} ヒント${h}`);
        await page.waitForTimeout(850);
        await type(wrong(v));
        await enter();
      }
      await press("解説");
      await page.locator(".explain-doc, .slot.explain").first().waitFor();
      await shot(`22-${unit}-${level + 1}-explain`);
      await noOverflow(`${unit} 解説`);
      await fits(`${unit} 解説`);
      await page.locator(".btn.next").click();
      for (let k = 50; k > 0; k -= 10) {
        await moved(k);
        if (unit === "mix") await fits("まぜこぜの問題");
        await solve();
      }
      await page.locator(".result").waitFor();
      await noOverflow(`${unit} 結果`);
      await press("ここまで");
    }
  }
  // 解説ばかり見ていると、自分のHPが0になって、ひと休み
  if (name === "tablet") {
    await press("しゅぎょう");
    await page.locator(".units").first().locator(".chip", { hasText: /^九九$/ }).click();
    await page.locator(".five .chip", { hasText: /^10$/ }).click();
    await press("かいし");
    await moved(100);
    for (let i = 0; i < 40 && !(await page.locator(".result").count()); i++) {
      await page.waitForTimeout(820);
      await type(96);
      await enter();
      await press("解説");
      await page.locator(".btn.next").click();
      await page.waitForFunction(() => document.querySelector(".result") || document.querySelector(".slot.answer")?.textContent.trim() === "");
    }
    await page.getByRole("heading", { name: "ひと" }).waitFor();
    await shot("13-rest");
    await press("ここまで");
  }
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
