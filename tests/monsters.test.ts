import { existsSync, readFileSync, readdirSync } from "node:fs";
import { expect, it } from "vitest";
import { BRANCHES } from "../src/engine/evolve";
import { ENEMIES, ENEMY_IDS, formOf, SPECIES } from "../src/monsters/catalog";
import { ELEMENTS } from "../src/monsters/elements";
import { THINGS } from "../src/monsters/things";

it("どの種類・段階にも、外部を読みに行かない絵がある", () => {
  for (const s of Object.values(SPECIES))
    for (const name of ["egg", "baby", ...BRANCHES.map((b) => `growth_${b}`), ...BRANCHES.map((b) => `legend_${b}`)]) {
      const f = `src/assets/monsters/${s.id}_${name}.svg`;
      expect(existsSync(f), f).toBe(true);
      const t = readFileSync(f, "utf8");
      expect(t).toMatch(/^<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg" viewBox="[\d .-]+">/);
      expect(t).not.toMatch(/NaN|undefined|href=/);
    }
  for (const id of ["moyan", "goturou", "kinoppe"]) expect(existsSync(`src/assets/monsters/enemy_${id}.svg`), id).toBe(true);
  expect(readdirSync("src/assets/monsters").length).toBe(27);
  // 身近なもののモンスター：一覧と絵が1対1で、名前は重ならない
  expect(readdirSync("src/assets/things").sort()).toEqual(THINGS.map((t) => `${t.id}.svg`).sort());
  expect(new Set(THINGS.map((t) => t.name)).size).toBe(THINGS.length);
  for (const t of THINGS) {
    // 図鑑の説明は短く、たかさとおもさには単位がつく
    expect(t.desc.replace(/\{([^|}]+)\|[^}]+\}/g, "$1").length).toBeLessThanOrEqual(50);
    expect(t.height).toMatch(/^[\d.]+(cm|m)$/);
    expect(t.weight).toMatch(/(g|kg|t)$|重い|軽い/);
    expect(Object.keys(ELEMENTS)).toContain(t.element);
    expect(readFileSync(`src/assets/things/${t.id}.svg`, "utf8")).not.toMatch(/NaN|undefined|href=/);
    if (t.next) expect(THINGS.map((x) => x.id)).toContain(t.next);
  }
  for (const id of ENEMY_IDS) expect(ENEMIES[id].image, id).not.toMatch(/^missing:/);
  // 一覧から、どの姿の絵も見つかる（見つからない時の印がない）
  for (const s of Object.values(SPECIES)) for (const b of BRANCHES) expect(formOf(s.id, "growth", b).image).not.toMatch(/^missing:/);
});
