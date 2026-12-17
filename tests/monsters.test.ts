import { existsSync, readFileSync, readdirSync } from "node:fs";
import { expect, it } from "vitest";
import { SPECIES } from "../src/monsters/catalog";

it("どの種類・段階にも、48×48マスの絵がある", () => {
  for (const s of Object.values(SPECIES))
    for (const stage of Object.keys(s.forms)) {
      const f = `src/assets/monsters/${s.id}_${stage}.png`;
      expect(existsSync(f), f).toBe(true);
      const b = readFileSync(f);
      expect([b.readUInt32BE(16), b.readUInt32BE(20)]).toEqual([48, 48]);
    }
  expect(readdirSync("src/assets/monsters").length).toBe(6);
});
