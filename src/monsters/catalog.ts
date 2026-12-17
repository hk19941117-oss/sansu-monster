import hidamoBaby from "../assets/monsters/hidamo_baby.svg";
import hidamoEgg from "../assets/monsters/hidamo_egg.svg";
import shizumoBaby from "../assets/monsters/shizumo_baby.svg";
import shizumoEgg from "../assets/monsters/shizumo_egg.svg";
import mebumoBaby from "../assets/monsters/mebumo_baby.svg";
import mebumoEgg from "../assets/monsters/mebumo_egg.svg";
import type { Stage } from "../engine/progress";

export type SpeciesId = "hidamo" | "shizumo" | "mebumo";
export type Form = {
  name: string;
  /** SVGの絵（PNGでもよい）。差し替える時は、同じ名前のファイルを上書きする */
  image: string;
  credit: string;
};
export type Species = { id: SpeciesId; element: string; eggHint: string; forms: Record<Stage, Form> };

const own = "自作（Claude作）";
export const SPECIES: Record<SpeciesId, Species> = {
  hidamo: {
    id: "hidamo",
    element: "{炎|ほのお}",
    eggHint: "さわると、ぽかぽかあたたかい",
    forms: { egg: { name: "{炎|ほのお}のたまご", image: hidamoEgg, credit: own }, baby: { name: "ヒダモ", image: hidamoBaby, credit: own } },
  },
  shizumo: {
    id: "shizumo",
    element: "水",
    eggHint: "耳をあてると、水の音がする",
    forms: { egg: { name: "水のたまご", image: shizumoEgg, credit: own }, baby: { name: "シズモ", image: shizumoBaby, credit: own } },
  },
  mebumo: {
    id: "mebumo",
    element: "草",
    eggHint: "ときどき、はっぱのにおいがする",
    forms: { egg: { name: "草のたまご", image: mebumoEgg, credit: own }, baby: { name: "メブモ", image: mebumoBaby, credit: own } },
  },
};
export const STAGE_NAME: Record<Stage, string> = { egg: "たまご", baby: "{幼年期|ようねんき}" };
