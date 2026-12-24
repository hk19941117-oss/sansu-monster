/** 主人公の絵（SVGの中み）。モンスターと同じく、丸い体・色つきの線・右下のかげで描く */
export type Gender = "boy" | "girl";
export type HeroLook = { hair: number; hairColor: number; skin: number; clothes: number; gender?: Gender };
/** かみがた（番号は前からのまま。4・5は男の子用に足した） */
export const HAIRS = ["みじかい", "ボブ", "ふたつむすび", "ポニーテール", "ツンツン", "さらさら"];
/** 男の子・女の子 それぞれの かみがた（3つずつ） */
export const HAIRS_OF: Record<Gender, number[]> = { boy: [0, 4, 5], girl: [1, 2, 3] };
/** 男の子か女の子か（前の きせかえには gender がないので、かみがたで決める） */
export const genderOf = (l: HeroLook): Gender => l.gender ?? (HAIRS_OF.boy.includes(l.hair) ? "boy" : "girl");
export const HAIR_COLORS = ["#3a2c33", "#7a4b2a", "#d39a45", "#3b4f8f", "#b5503f"];
export const SKINS = ["#ffe6d2", "#f8cda8", "#dca57a", "#a8714a"];
export const CLOTHES = ["#ee5f52", "#3f8fe6", "#3db56f", "#9064dc", "#f5a738"];
export const DEFAULT_HERO: HeroLook = { hair: 0, hairColor: 0, skin: 0, clothes: 1 };
export const HERO_VIEW = "0 0 120 150";

const hex = (c: string) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
const mix = (c: string, to: string, t: number) => {
  const a = hex(c), b = hex(to);
  return "#" + a.map((v, i) => Math.round(v + (b[i] - v) * t).toString(16).padStart(2, "0")).join("");
};
const light = (c: string) => mix(c, "#ffffff", 0.28);
const ink = (c: string) => mix(c, "#2a1e2e", 0.62);

/** variant 0: ふつう、1: マントつき（ぼうけん） */
export function heroSvg(look: HeroLook, uid: string, variant = 0): string {
  const hc = HAIR_COLORS[look.hairColor] ?? HAIR_COLORS[0];
  const sk = SKINS[look.skin] ?? SKINS[0];
  const cl = CLOTHES[look.clothes] ?? CLOTHES[1];
  const pants = "#4a5a80", shoe = "#6a4a3c";
  let defs = "", out = "", n = 0;
  // 色をぬって、左上に明るい色を少しずらして重ね、ふちを色つきの線でかく
  const part = (d: string, c: string, o: { t?: string; w?: number; dx?: number; line?: string } = {}) => {
    const id = `${uid}h${n++}`;
    const dx = o.dx ?? 2.6;
    defs += `<clipPath id="${id}"><path d="${d}"/></clipPath>`;
    out += `<g${o.t ? ` transform="${o.t}"` : ""}><path d="${d}" fill="${c}"/><g clip-path="url(#${id})"><path d="${d}" fill="${light(c)}" transform="translate(${-dx} ${-dx * 1.2})"/></g><path d="${d}" fill="none" stroke="${o.line ?? ink(c)}" stroke-width="${o.w ?? 3.2}" stroke-linejoin="round"/></g>`;
  };
  const ell = (x: number, y: number, rx: number, ry: number) => `M${x - rx} ${y}A${rx} ${ry} 0 1 1 ${x + rx} ${y}A${rx} ${ry} 0 1 1 ${x - rx} ${y}Z`;
  const flat = (d: string, fill: string, extra = "") => (out += `<path d="${d}" fill="${fill}" ${extra}/>`);
  const skInk = ink(sk);

  out += `<ellipse cx="60" cy="142" rx="30" ry="5" fill="#000" opacity=".14"/>`;
  // マント（体のうしろ）
  if (variant === 1) part("M42 90C24 104 17 126 19 138C38 142 82 142 101 138C103 126 96 104 78 90Z", mix(cl, "#2a1e2e", 0.25));
  // かみのうしろ
  const back = [
    "",
    "M23 54C23 28 40 16 60 16S97 28 97 54V80C97 86 93 89 88 89H32C27 89 23 86 23 80Z",
    "M24 46C8 46 4 64 10 76C14 84 22 84 25 78ZM96 46C112 46 116 64 110 76C106 84 98 84 95 78Z",
    "M88 30C106 32 112 54 104 74C100 82 92 80 93 72C95 60 96 44 84 36Z",
    "M26 44L14 32L30 32L26 16L44 24L50 8L62 20L72 6L80 22L96 12L94 30L108 30L96 44Z",
    "",
  ][look.hair];
  if (back) part(back, hc);
  // あし・くつ
  part("M44 118H56V132H44ZM64 118H76V132H64Z", pants, { dx: 1.6 });
  part(ell(49, 134, 9.5, 5.5), shoe, { dx: 1.6, w: 2.8 });
  part(ell(71, 134, 9.5, 5.5), shoe, { dx: 1.6, w: 2.8 });
  // うで（体のうしろから出す）
  part(ell(35, 106, 7, 12), cl, { t: "rotate(22 35 106)", dx: 1.8 });
  part(ell(85, 106, 7, 12), cl, { t: "rotate(-22 85 106)", dx: 1.8 });
  part(ell(31, 117, 5.6, 5.6), sk, { dx: 1.2, w: 2.8 });
  part(ell(89, 117, 5.6, 5.6), sk, { dx: 1.2, w: 2.8 });
  // からだ
  part("M40 122C37 104 44 88 60 88S83 104 80 122C80 126 74 127 60 127S40 126 40 122Z", cl);
  if (variant === 1) {
    flat("M41 112H79V118H41Z", "#7a5136");
    part(ell(60, 115, 4.5, 4), "#ffd84a", { dx: 1, w: 2.2 });
  }
  // えり
  part("M47 90C52 98 68 98 73 90C68 87 52 87 47 90Z", variant === 1 ? "#ffd84a" : "#ffffff", { dx: 1, w: 2.6, line: ink(cl) });
  // かお
  part(ell(60, 54, 37, 34), sk, { line: skInk });
  for (const x of [44, 76]) {
    out += `<ellipse cx="${x}" cy="61" rx="5.2" ry="6.6" fill="#2a1e2e"/><circle cx="${x + 1.8}" cy="58" r="2.1" fill="#fff"/><circle cx="${x - 1.6}" cy="64" r="1" fill="#fff"/>`;
  }
  out += `<ellipse cx="34" cy="70" rx="6.5" ry="3.8" fill="#ff8a9e" opacity=".5"/><ellipse cx="86" cy="70" rx="6.5" ry="3.8" fill="#ff8a9e" opacity=".5"/>`;
  out += `<path d="M54 71C57 75 63 75 66 71" fill="none" stroke="${skInk}" stroke-width="2.8" stroke-linecap="round"/>`;
  // 前がみ
  const front = [
    "M23 52C21 30 37 15 60 15S99 30 97 52C92 44 86 40 80 39L76 46L68 37L60 46L52 37L44 46L40 39C34 40 28 44 23 52Z",
    "M23 54C21 31 37 14 60 14S99 31 97 54C88 50 80 42 75 33C68 42 50 50 23 54Z",
    "M23 52C21 30 37 15 60 15S99 30 97 52C85 50 74 43 66 33C60 43 46 50 23 52Z",
    "M23 52C21 30 37 15 60 15S99 30 97 52C89 46 81 38 76 30C71 39 54 48 23 52Z",
    "M23 52C21 30 37 15 60 15S99 30 97 52C93 46 88 42 82 40L80 48L72 37L65 48L58 36L51 47L46 38L40 44C33 45 27 48 23 52Z",
    "M23 54C21 30 37 14 60 14S99 30 97 50C92 46 86 44 80 44C70 44 56 40 46 31C42 40 34 48 23 54Z",
  ][look.hair];
  part(front, hc);
  if (look.hair === 2) {
    part(ell(22, 44, 4.4, 4.4), "#ffd84a", { dx: 1, w: 2.2 });
    part(ell(98, 44, 4.4, 4.4), "#ffd84a", { dx: 1, w: 2.2 });
  }
  if (look.hair === 3) part(ell(88, 30, 4.4, 4.4), "#ffd84a", { dx: 1, w: 2.2 });
  return `<defs>${defs}</defs>${out}`;
}
