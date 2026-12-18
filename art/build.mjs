// モンスターと卵の絵を作り直す。使い方: node art/build.mjs
import { writeFileSync } from "node:fs";
import { cute, egg } from "./draw.mjs";
import { enemies } from "./enemies.mjs";
import { grown } from "./grow.mjs";

const out = new URL("../src/assets/monsters/", import.meta.url);
for (const sp of ["hidamo", "shizumo", "mebumo"]) {
  writeFileSync(new URL(`${sp}_baby.svg`, out), cute(sp, 1));
  writeFileSync(new URL(`${sp}_egg.svg`, out), egg(sp));
  for (const br of ["sera", "garu", "ruka"]) writeFileSync(new URL(`${sp}_growth_${br}.svg`, out), grown(sp, br));
}
for (const [id, draw] of Object.entries(enemies)) writeFileSync(new URL(`enemy_${id}.svg`, out), draw());
