import { existsSync, readFileSync, readdirSync } from "node:fs";
import { expect, it } from "vitest";
import { BRANCHES } from "../src/engine/evolve";
import { ENEMY_IDS, formOf, SPECIES } from "../src/monsters/catalog";

it("どの種類・段階にも、外部を読みに行かない絵がある", () => {
  for (const s of Object.values(SPECIES))
    for (const name of ["egg", "baby", ...BRANCHES.map((b) => `growth_${b}`)]) {
      const f = `src/assets/monsters/${s.id}_${name}.svg`;
      expect(existsSync(f), f).toBe(true);
      const t = readFileSync(f, "utf8");
      expect(t).toMatch(/^<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg" viewBox="[\d .-]+">/);
      expect(t).not.toMatch(/NaN|undefined|href=/);
    }
  for (const id of ENEMY_IDS) expect(existsSync(`src/assets/monsters/enemy_${id}.svg`), id).toBe(true);
  expect(readdirSync("src/assets/monsters").length).toBe(15 + ENEMY_IDS.length);
  // 一覧から、どの姿の絵も見つかる（見つからない時の印がない）
  for (const s of Object.values(SPECIES)) for (const b of BRANCHES) expect(formOf(s.id, "growth", b).image).not.toMatch(/^missing:/);
});
