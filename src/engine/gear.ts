/**
 * そうび（けん・たて・かぶと）。主人公の見た目だけが かわる（強さは かわらない）。
 * 手に入れ方：はじめから／どうぐや（ゴールド）／ダンジョンのメダル（宝箱）／真のメダル／タワー／ずかんのコンプリート／毎週の依頼／伝説のすがた。
 * 買ったもの以外は、記録（冒険・ずかん・依頼）から決まるので、保存しなくてよい。
 */
import type { Run } from "./adventure";

export type Slot = "weapon" | "shield" | "helm";
export const SLOTS: Slot[] = ["weapon", "shield", "helm"];
export const SLOT_NAME: Record<Slot, string> = { weapon: "けん", shield: "たて", helm: "かぶと" };

export type WeaponLook = { blade: string; guard: string; grip: string; gem?: string; shape: "straight" | "flame" | "wave" | "bolt" | "wide" | "candy" | "crystal" };
export type ShieldLook = { shape: "round" | "kite" | "heater" | "heart" | "gear" | "pot"; face: string; rim: string; mark?: "star" | "moon" | "sun" | "wave" | "leaf" | "cross" | "heart" };
export type HelmLook = { kind: "band" | "ribbon" | "cap" | "wizard" | "iron" | "wing" | "knight" | "flower" | "cat" | "crown" | "pirate"; color: string; accent: string };

export type Src =
  | { kind: "start" }
  | { kind: "shop"; price: number }
  | { kind: "medal"; dungeon: string }
  | { kind: "true"; n: number }
  | { kind: "tower"; floor: number }
  | { kind: "zukan"; set: string }
  | { kind: "weekly"; n: number }
  | { kind: "legend" }
  | { kind: "chapter1"; n: number };

export type Gear =
  | { id: string; slot: "weapon"; name: string; src: Src; look: WeaponLook }
  | { id: string; slot: "shield"; name: string; src: Src; look: ShieldLook }
  | { id: string; slot: "helm"; name: string; src: Src; look: HelmLook };

export const GEAR: Gear[] = [
  // けん
  { id: "w-wood", slot: "weapon", name: "きのけん", src: { kind: "start" }, look: { blade: "#d9b27a", guard: "#8a5a36", grip: "#6a4226", shape: "straight" } },
  { id: "w-bronze", slot: "weapon", name: "ブロンズソード", src: { kind: "shop", price: 40 }, look: { blade: "#e0a060", guard: "#9a6a3a", grip: "#5a3a2a", shape: "straight" } },
  { id: "w-candy", slot: "weapon", name: "キャンディソード", src: { kind: "shop", price: 150 }, look: { blade: "#ffffff", guard: "#ff6fa0", grip: "#ff6fa0", gem: "#ffd84a", shape: "candy" } },
  { id: "w-iron", slot: "weapon", name: "てつのけん", src: { kind: "medal", dungeon: "warizan" }, look: { blade: "#cfd6e2", guard: "#6d7686", grip: "#3a3346", shape: "straight" } },
  { id: "w-fire", slot: "weapon", name: "ほのおのけん", src: { kind: "medal", dungeon: "kuku" }, look: { blade: "#ff8a4a", guard: "#c0392b", grip: "#5a2a2a", gem: "#ffd84a", shape: "flame" } },
  { id: "w-ice", slot: "weapon", name: "こおりのけん", src: { kind: "medal", dungeon: "hikizan" }, look: { blade: "#b8ecff", guard: "#3e8fd8", grip: "#2a4a7a", gem: "#e8fbff", shape: "crystal" } },
  { id: "w-bolt", slot: "weapon", name: "いなずまのけん", src: { kind: "medal", dungeon: "m-jikan" }, look: { blade: "#ffe45c", guard: "#7a5ad8", grip: "#3a2a5a", gem: "#7ad0ff", shape: "bolt" } },
  { id: "w-knight", slot: "weapon", name: "ナイトソード", src: { kind: "medal", dungeon: "mix" }, look: { blade: "#e8eef8", guard: "#f2c14a", grip: "#2a3a7a", gem: "#e8483a", shape: "wide" } },
  { id: "w-star", slot: "weapon", name: "ほしのけん", src: { kind: "tower", floor: 30 }, look: { blade: "#fff6c8", guard: "#f2c14a", grip: "#3a2a5a", gem: "#ff7dc0", shape: "wave" } },
  { id: "w-sky", slot: "weapon", name: "そらのけん", src: { kind: "legend" }, look: { blade: "#e6f6ff", guard: "#5ac8ff", grip: "#ffffff", gem: "#ffe45c", shape: "wide" } },
  { id: "w-hajime", slot: "weapon", name: "はじまりのけん", src: { kind: "chapter1", n: 1 }, look: { blade: "#ffeaa0", guard: "#c0392b", grip: "#2a3a7a", gem: "#5ad1ff", shape: "wide" } },
  // たて
  { id: "s-pot", slot: "shield", name: "なべのふた", src: { kind: "shop", price: 20 }, look: { shape: "pot", face: "#b9c3d6", rim: "#6d7686" } },
  { id: "s-heart", slot: "shield", name: "ハートのたて", src: { kind: "shop", price: 80 }, look: { shape: "heart", face: "#ff7d9a", rim: "#f2c14a" } },
  { id: "s-wood", slot: "shield", name: "きのたて", src: { kind: "medal", dungeon: "gyaku" }, look: { shape: "round", face: "#c8955a", rim: "#7a5136", mark: "cross" } },
  { id: "s-iron", slot: "shield", name: "てつのたて", src: { kind: "medal", dungeon: "nanju" }, look: { shape: "heater", face: "#b9c3d6", rim: "#5a6476" } },
  { id: "s-gear", slot: "shield", name: "はぐるまのたて", src: { kind: "medal", dungeon: "tani" }, look: { shape: "gear", face: "#9aa6ba", rim: "#4a5466", mark: "star" } },
  { id: "s-water", slot: "shield", name: "みずのたて", src: { kind: "medal", dungeon: "tashizan" }, look: { shape: "round", face: "#5ab4f0", rim: "#e8f6ff", mark: "wave" } },
  { id: "s-leaf", slot: "shield", name: "はっぱのたて", src: { kind: "medal", dungeon: "m-bunsu" }, look: { shape: "kite", face: "#6ac85a", rim: "#2e7d34", mark: "leaf" } },
  { id: "s-knight", slot: "shield", name: "ナイトシールド", src: { kind: "medal", dungeon: "ura" }, look: { shape: "kite", face: "#3d6fd8", rim: "#f2c14a", mark: "cross" } },
  { id: "s-moon", slot: "shield", name: "つきのたて", src: { kind: "weekly", n: 3 }, look: { shape: "round", face: "#2a3a7a", rim: "#e8e2c0", mark: "moon" } },
  { id: "s-sun", slot: "shield", name: "たいようのたて", src: { kind: "true", n: 1 }, look: { shape: "heater", face: "#ff9a3a", rim: "#f2c14a", mark: "sun" } },
  { id: "s-hajime", slot: "shield", name: "ゆうしゃのたて", src: { kind: "chapter1", n: 10 }, look: { shape: "kite", face: "#c0392b", rim: "#f2c14a", mark: "star" } },
  // かぶと
  { id: "h-band", slot: "helm", name: "はちまき", src: { kind: "medal", dungeon: "amari" }, look: { kind: "band", color: "#e8483a", accent: "#fff" } },
  { id: "h-ribbon", slot: "helm", name: "リボン", src: { kind: "shop", price: 30 }, look: { kind: "ribbon", color: "#ff6fa0", accent: "#fff" } },
  { id: "h-cap", slot: "helm", name: "かわのぼうし", src: { kind: "shop", price: 60 }, look: { kind: "cap", color: "#a8693e", accent: "#6a4226" } },
  { id: "h-pirate", slot: "helm", name: "かいぞくぼうし", src: { kind: "shop", price: 100 }, look: { kind: "pirate", color: "#2a2440", accent: "#f2c14a" } },
  { id: "h-wizard", slot: "helm", name: "まほうのぼうし", src: { kind: "medal", dungeon: "tokei" }, look: { kind: "wizard", color: "#7a5ad8", accent: "#ffe45c" } },
  { id: "h-iron", slot: "helm", name: "てつかぶと", src: { kind: "medal", dungeon: "m-oki" }, look: { kind: "iron", color: "#b9c3d6", accent: "#6d7686" } },
  { id: "h-wing", slot: "helm", name: "つばさのかぶと", src: { kind: "medal", dungeon: "m-shokake" }, look: { kind: "wing", color: "#d6dce8", accent: "#ffffff" } },
  { id: "h-knight", slot: "helm", name: "ナイトヘルム", src: { kind: "medal", dungeon: "m-mirai" }, look: { kind: "knight", color: "#c4ccdc", accent: "#e8483a" } },
  { id: "h-flower", slot: "helm", name: "はなのかんむり", src: { kind: "zukan", set: "el-kusa" }, look: { kind: "flower", color: "#ff8ab0", accent: "#ffe45c" } },
  { id: "h-cat", slot: "helm", name: "ねこみみフード", src: { kind: "weekly", n: 1 }, look: { kind: "cat", color: "#f0e6d8", accent: "#ff9ab0" } },
  { id: "h-crown", slot: "helm", name: "おうかん", src: { kind: "zukan", set: "seen-all" }, look: { kind: "crown", color: "#f2c14a", accent: "#e8483a" } },
];
export const GEAR_BY_ID: Record<string, Gear> = Object.fromEntries(GEAR.map((g) => [g.id, g]));

/** そうびを手に入れたかを決める材料 */
/** chapter1：第1章で あつめた メダルの数 */
export type GearCtx = { runs: Record<string, Run>; bought: string[]; sets: string[]; weeklies: number; legend: boolean; chapter1?: number };

export function hasGear(g: Gear, c: GearCtx): boolean {
  const s = g.src;
  switch (s.kind) {
    case "start":
      return true;
    case "shop":
      return c.bought.includes(g.id);
    case "medal":
      return !!c.runs[s.dungeon]?.medal;
    case "true":
      return Object.values(c.runs).filter((r) => r.trueMedal).length >= s.n;
    case "tower":
      return (c.runs.tower?.best ?? 0) >= s.floor;
    case "zukan":
      return c.sets.includes(s.set);
    case "weekly":
      return c.weeklies >= s.n;
    case "legend":
      return c.legend;
    case "chapter1":
      return (c.chapter1 ?? 0) >= s.n;
  }
}
export const ownedGear = (c: GearCtx) => new Set(GEAR.filter((g) => hasGear(g, c)).map((g) => g.id));

/** 手に入れ方の説明（ふりがなつき） */
export function howOf(g: Gear, dungeonName: (id: string) => string, setName: (id: string) => string): string {
  const s = g.src;
  switch (s.kind) {
    case "start":
      return "はじめから もっている";
    case "shop":
      return `どうぐやで ${s.price}ゴールド`;
    case "medal":
      return `${dungeonName(s.dungeon)}の ボスの宝箱`;
    case "true":
      return "ボスの{真|しん}の{姿|すがた}を たおす";
    case "tower":
      return `{無限|むげん}タワー ${s.floor}{階|かい}`;
    case "zukan":
      return `ずかん「${setName(s.set)}」を コンプリート`;
    case "weekly":
      return `{毎週|まいしゅう}の{依頼|いらい}を ${s.n}回 たっせい`;
    case "legend":
      return "モンスターが {伝説|でんせつ}の すがたになる";
    case "chapter1":
      return s.n > 1 ? `{第|だい}1{章|しょう}で メダルを ${s.n}こ あつめた` : "{第|だい}1{章|しょう}で メダルを とった";
  }
}

/** つけている そうび。もっていない物は はずす */
export type Equip = Partial<Record<Slot, string | null>>;
export function equipped(e: Equip | undefined, own: Set<string>): { weapon: Gear & { slot: "weapon" }; shield: (Gear & { slot: "shield" }) | null; helm: (Gear & { slot: "helm" }) | null } {
  const pick = (slot: Slot) => {
    const id = e?.[slot];
    return id && own.has(id) && GEAR_BY_ID[id]?.slot === slot ? GEAR_BY_ID[id] : null;
  };
  return {
    weapon: (pick("weapon") ?? GEAR_BY_ID["w-wood"]) as Gear & { slot: "weapon" },
    shield: pick("shield") as (Gear & { slot: "shield" }) | null,
    helm: pick("helm") as (Gear & { slot: "helm" }) | null,
  };
}
