/** 属性。強さの差はつけない（どのモンスターでも、ダメージは同じ）。見た目と、図鑑の分け方に使う */
export type ElementId = "honoo" | "mizu" | "kusa" | "denki" | "tetsu" | "kaze" | "koori" | "tsuchi" | "kami";
export const ELEMENTS: Record<ElementId, { name: string; color: string }> = {
  honoo: { name: "{炎|ほのお}", color: "#f26b4a" },
  mizu: { name: "水", color: "#3e9fe6" },
  kusa: { name: "草", color: "#4fae3e" },
  denki: { name: "でんき", color: "#e0a21a" },
  tetsu: { name: "てつ", color: "#7d889a" },
  kaze: { name: "{風|かぜ}", color: "#35b4a0" },
  koori: { name: "{氷|こおり}", color: "#56b6dc" },
  tsuchi: { name: "{土|つち}", color: "#a8693e" },
  kami: { name: "{紙|かみ}", color: "#8a74dc" },
};
