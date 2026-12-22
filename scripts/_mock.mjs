import { preview } from "vite";
import { chromium } from "playwright";
import { readFileSync } from "node:fs";
import { restyle } from "../art/restyle.mjs";
const server = await preview({ preview: { port: 6400 } });
const b = await chromium.launch({ executablePath: "/usr/bin/google-chrome" });
const styles = process.argv.slice(2);
for (const st of styles) {
  for (const [name, w, h] of [["tablet", 1180, 820], ["phone", 375, 667]]) {
    const ctx = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: name === "phone" ? 2 : 1, hasTouch: true });
    const page = await ctx.newPage();
    if (st !== "now") await page.route("**/*.svg", async (r) => { const res = await r.fetch(); const body = await res.text(); await r.fulfill({ response: res, body: restyle(body) }); });
    await page.addInitScript(() => { new MutationObserver(() => document.querySelectorAll(".invite.asking .btn:not(.main)").forEach((x) => x.click())).observe(document, { subtree: true, childList: true }); });
    await page.goto("http://localhost:6400/?title=0");
    if (st !== "now") await page.addStyleTag({ content: readFileSync(`/tmp/mock/${st}.css`, "utf8") });
    const press = (t) => page.locator("button", { hasText: t }).first().click();
    await page.locator(".egg").first().click(); await press("このたまごにする"); await press("算数の");
    await page.locator(".five .chip", { hasText: /^5$/ }).click(); await press("める");
    while (!(await page.locator(".result").count())) {
      const t = (await page.locator(".formula").innerText()).trim(); const [a, c] = t.match(/\d+/g).map(Number);
      await page.keyboard.type(String(/＝$/.test(t) ? a * c : c / a)); await page.keyboard.press("Enter");
      await page.waitForFunction(() => document.querySelector(".result") || document.querySelector(".slot.answer")?.textContent.trim() === "");
    }
    await press("たまごを見る"); await page.locator(".scene.open").waitFor(); await page.waitForTimeout(900); await press("ホームへ");
    await page.waitForTimeout(800);
    await page.screenshot({ path: `/tmp/mock/${st}-${name}-home.png` });
    await press("算数の"); await press("める"); await page.waitForTimeout(3600);
    await page.screenshot({ path: `/tmp/mock/${st}-${name}-battle.png` });
    await ctx.close();
  }
}
await b.close(); server.httpServer.close();
