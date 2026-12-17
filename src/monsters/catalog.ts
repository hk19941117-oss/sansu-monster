import type { Stage } from "../engine/progress";

export type SpeciesId = "hidamo" | "shizumo" | "mebumo";
export type Form = {
  name: string;
  /** ドット絵のデータ名。image があれば画像ファイルを優先して使う */
  sprite: string;
  image?: string;
  credit: string;
};
export type Species = { id: SpeciesId; element: string; eggHint: string; forms: Record<Stage, Form> };

const own = "自作（Claude作の仮の絵）";
export const SPECIES: Record<SpeciesId, Species> = {
  hidamo: {
    id: "hidamo",
    element: "{炎|ほのお}",
    eggHint: "さわると、ぽかぽかあたたかい",
    forms: { egg: { name: "{炎|ほのお}のたまご", sprite: "hidamo_egg", credit: own }, baby: { name: "ヒダモ", sprite: "hidamo_baby", credit: own } },
  },
  shizumo: {
    id: "shizumo",
    element: "水",
    eggHint: "耳をあてると、水の音がする",
    forms: { egg: { name: "水のたまご", sprite: "shizumo_egg", credit: own }, baby: { name: "シズモ", sprite: "shizumo_baby", credit: own } },
  },
  mebumo: {
    id: "mebumo",
    element: "草",
    eggHint: "ときどき、はっぱのにおいがする",
    forms: { egg: { name: "草のたまご", sprite: "mebumo_egg", credit: own }, baby: { name: "メブモ", sprite: "mebumo_baby", credit: own } },
  },
};
export const STAGE_NAME: Record<Stage, string> = { egg: "たまご", baby: "{幼年期|ようねんき}" };
