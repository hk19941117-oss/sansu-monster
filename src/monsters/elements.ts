/** 属性。見た目・図鑑の分け方と、冒険のバトルの「相性」に使う */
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

/**
 * 相性：こうげきする属性 → 強い相手（1.5倍）。ぎゃくに、相手から見て強い属性には 0.7倍。
 * 炎→草・氷・紙、水→炎・土、草→水・土、でんき→水・風、てつ→氷・紙、風→炎・草、氷→草・風、土→でんき・炎・てつ、紙→土・水
 */
export const STRONG: Record<ElementId, ElementId[]> = {
  honoo: ["kusa", "koori", "kami"],
  mizu: ["honoo", "tsuchi"],
  kusa: ["mizu", "tsuchi"],
  denki: ["mizu", "kaze"],
  tetsu: ["koori", "kami"],
  kaze: ["honoo", "kusa"],
  koori: ["kusa", "kaze"],
  tsuchi: ["denki", "honoo", "tetsu"],
  kami: ["tsuchi", "mizu"],
};
export type Eff = "good" | "bad" | null;
/** こうげきの 相性（good：こうかは ばつぐん、bad：いまひとつ） */
export const effOf = (atk: ElementId | null | undefined, def: ElementId | null | undefined): Eff => (!atk || !def ? null : STRONG[atk].includes(def) ? "good" : STRONG[def].includes(atk) ? "bad" : null);
