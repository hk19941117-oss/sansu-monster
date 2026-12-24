import goturou from "../assets/monsters/enemy_goturou.svg";
import kinoppe from "../assets/monsters/enemy_kinoppe.svg";
import moyan from "../assets/monsters/enemy_moyan.svg";
import type { Branch } from "../engine/evolve";
import type { Stage } from "../engine/progress";
import type { ElementId } from "./elements";
import { THINGS } from "./things";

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
export type Species = { id: SpeciesId; element: string; type: ElementId; eggHint: string; forms: { egg: Form; baby: Form; growth: Record<Branch, Form>; legend: Record<Branch, Form> } };

const own = "自作（Claude作）";
const grownForms = (sp: SpeciesId, egg: string, head: string): Species["forms"] => ({
  egg: { name: egg, image: img(`${sp}_egg`), credit: own },
  baby: { name: `${head}モ`, image: img(`${sp}_baby`), credit: own },
  growth: {
    sera: { name: `${head}セラ`, image: img(`${sp}_growth_sera`), credit: own },
    garu: { name: `${head}ガル`, image: img(`${sp}_growth_garu`), credit: own },
    ruka: { name: `${head}ルカ`, image: img(`${sp}_growth_ruka`), credit: own },
  },
  // 伝説のすがた：成長期の すがたに、金の光と かんむりが つく
  legend: {
    sera: { name: `${head}セラ・レジェンド`, image: img(`${sp}_legend_sera`), credit: own },
    garu: { name: `${head}ガル・レジェンド`, image: img(`${sp}_legend_garu`), credit: own },
    ruka: { name: `${head}ルカ・レジェンド`, image: img(`${sp}_legend_ruka`), credit: own },
  },
});

/** 今の姿。成長期は学び方で決まる */
export function formOf(species: SpeciesId, stage: Stage, branch?: Branch | null): Form {
  const f = SPECIES[species].forms;
  return stage === "growth" ? f.growth[branch ?? "sera"] : stage === "legend" ? f.legend[branch ?? "sera"] : f[stage];
}
export const SPECIES: Record<SpeciesId, Species> = {
  hidamo: {
    id: "hidamo",
    type: "honoo",
    element: "{炎|ほのお}",
    eggHint: "さわると、ぽかぽかあたたかい",
    forms: grownForms("hidamo", "{炎|ほのお}のたまご", "ヒダ"),
  },
  shizumo: {
    id: "shizumo",
    type: "mizu",
    element: "水",
    eggHint: "耳をあてると、水の音がする",
    forms: grownForms("shizumo", "水のたまご", "シズ"),
  },
  mebumo: {
    id: "mebumo",
    type: "kusa",
    element: "草",
    eggHint: "ときどき、はっぱのにおいがする",
    forms: grownForms("mebumo", "草のたまご", "メブ"),
  },
};

/** 練習で出会う相手。強さはどれも同じ。はじめの3体と、身近なもののモンスター */
export type EnemyId = string;
type Enemy = { name: string; image: string; credit: string; element: ElementId };
const thingArt = import.meta.glob("../assets/things/*.svg", { eager: true, import: "default" }) as Record<string, string>;
export const ENEMIES: Record<EnemyId, Enemy> = {
  moyan: { name: "モヤン", image: moyan, credit: own, element: "kaze" },
  goturou: { name: "ゴツロウ", image: goturou, credit: own, element: "tsuchi" },
  kinoppe: { name: "キノッペ", image: kinoppe, credit: own, element: "kusa" },
  ...Object.fromEntries(THINGS.map((t) => [t.id, { name: t.name, image: thingArt[`../assets/things/${t.id}.svg`] ?? `missing:${t.id}`, credit: own, element: t.element }])),
};
export const ENEMY_IDS = Object.keys(ENEMIES) as EnemyId[];
/** 身近なモンスターの進化先（進化しないものはない） */
export const NEXT: Record<string, EnemyId> = Object.fromEntries(THINGS.filter((t) => t.next).map((t) => [t.id, t.next!]));
/** 前の記録にある相手が、あとで一覧から消えても止まらないように */
export const enemyOf = (id: EnemyId): Enemy => ENEMIES[id] ?? ENEMIES.moyan;
