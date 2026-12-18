import goturou from "../assets/monsters/enemy_goturou.svg";
import kinoppe from "../assets/monsters/enemy_kinoppe.svg";
import moyan from "../assets/monsters/enemy_moyan.svg";
import type { Branch } from "../engine/evolve";
import type { Stage } from "../engine/progress";

// 絵は assets/monsters の「種類_段階(_学び方).svg」。一覧だけを読み、プログラムは絵の名前を知らない
const art = import.meta.glob("../assets/monsters/*.svg", { eager: true, import: "default" }) as Record<string, string>;
const img = (name: string) => art[`../assets/monsters/${name}.svg`] ?? `missing:${name}`;

export type SpeciesId = "hidamo" | "shizumo" | "mebumo";
export type Form = {
  name: string;
  /** SVGの絵（PNGでもよい）。差し替える時は、同じ名前のファイルを上書きする */
  image: string;
  credit: string;
};
export type Species = { id: SpeciesId; element: string; eggHint: string; forms: { egg: Form; baby: Form; growth: Record<Branch, Form> } };

const own = "自作（Claude作）";
const grownForms = (sp: SpeciesId, egg: string, head: string): Species["forms"] => ({
  egg: { name: egg, image: img(`${sp}_egg`), credit: own },
  baby: { name: `${head}モ`, image: img(`${sp}_baby`), credit: own },
  growth: {
    sera: { name: `${head}セラ`, image: img(`${sp}_growth_sera`), credit: own },
    garu: { name: `${head}ガル`, image: img(`${sp}_growth_garu`), credit: own },
    ruka: { name: `${head}ルカ`, image: img(`${sp}_growth_ruka`), credit: own },
  },
});

/** 今の姿。成長期は学び方で決まる */
export function formOf(species: SpeciesId, stage: Stage, branch?: Branch | null): Form {
  const f = SPECIES[species].forms;
  return stage === "growth" ? f.growth[branch ?? "sera"] : f[stage];
}
export const SPECIES: Record<SpeciesId, Species> = {
  hidamo: {
    id: "hidamo",
    element: "{炎|ほのお}",
    eggHint: "さわると、ぽかぽかあたたかい",
    forms: grownForms("hidamo", "{炎|ほのお}のたまご", "ヒダ"),
  },
  shizumo: {
    id: "shizumo",
    element: "水",
    eggHint: "耳をあてると、水の音がする",
    forms: grownForms("shizumo", "水のたまご", "シズ"),
  },
  mebumo: {
    id: "mebumo",
    element: "草",
    eggHint: "ときどき、はっぱのにおいがする",
    forms: grownForms("mebumo", "草のたまご", "メブ"),
  },
};

/** 練習で出会う相手。強さはどれも同じ */
export type EnemyId = "moyan" | "goturou" | "kinoppe";
export const ENEMIES: Record<EnemyId, { name: string; image: string; credit: string }> = {
  moyan: { name: "モヤン", image: moyan, credit: own },
  goturou: { name: "ゴツロウ", image: goturou, credit: own },
  kinoppe: { name: "キノッペ", image: kinoppe, credit: own },
};
export const ENEMY_IDS = Object.keys(ENEMIES) as EnemyId[];
