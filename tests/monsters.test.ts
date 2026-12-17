import { existsSync, readFileSync, readdirSync } from "node:fs";
import { expect, it } from "vitest";
import { SPECIES } from "../src/monsters/catalog";

it("どの種類・段階にも、外部を読みに行かない絵がある", () => {
  for (const s of Object.values(SPECIES))
    for (const stage of Object.keys(s.forms)) {
      const f = `src/assets/monsters/${s.id}_${stage}.svg`;
      expect(existsSync(f), f).toBe(true);
      const t = readFileSync(f, "utf8");
      expect(t).toMatch(/^<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg" viewBox="[\d .-]+">/);
      expect(t).not.toMatch(/NaN|undefined|href=/);
    }
  expect(readdirSync("src/assets/monsters").length).toBe(6);
});
