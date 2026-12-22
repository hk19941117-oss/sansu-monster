/**
 * ホームで見せる、すこしリアルな主人公（6頭身くらいの ぼうけんしゃ）。
 * かみがた・かみの色・はだの色・ふくの色は、きせかえ（heroSvg と同じ HeroLook）をそのまま使う。
 * ダンジョンなどでは、今までの かわいい主人公（heroSvg）を使う。
 */
import { CLOTHES, HAIR_COLORS, SKINS, type HeroLook } from "./heroSvg";

export const HERO_REAL_VIEW = "0 0 120 240";

const hex = (c: string) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
const mix = (c: string, to: string, t: number) => {
  const a = hex(c), b = hex(to);
  return "#" + a.map((v, i) => Math.round(v + (b[i] - v) * t).toString(16).padStart(2, "0")).join("");
};

export function heroRealSvg(look: HeroLook, uid: string): string {
  const hc = HAIR_COLORS[look.hairColor] ?? HAIR_COLORS[0];
  const sk = SKINS[look.skin] ?? SKINS[0];
  const cl = CLOTHES[look.clothes] ?? CLOTHES[1];
  const cape = mix(cl, "#1c1430", 0.42), pants = "#39415e", leather = "#7a5136", steel = "#b9c3d6", gold = "#f0c04a";
  let defs = "", out = "", n = 0;
  // 光は左上から：明るい色 → もとの色 → こい色 のグラデーションでぬり、こい色の細い線でふちどる
  const part = (d: string, c: string, o: { w?: number; line?: string; flat?: boolean } = {}) => {
    const id = `${uid}r${n++}`;
    defs += `<linearGradient id="${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${mix(c, "#ffffff", 0.32)}"/><stop offset=".45" stop-color="${c}"/><stop offset="1" stop-color="${mix(c, "#120c1e", 0.32)}"/></linearGradient>`;
    out += `<path d="${d}" fill="${o.flat ? c : `url(#${id})`}" stroke="${o.line ?? mix(c, "#1a1226", 0.6)}" stroke-width="${o.w ?? 1.5}" stroke-linejoin="round"/>`;
  };
  const line = (d: string, c: string, w = 1.2, op = 1) => (out += `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" opacity="${op}"/>`);
  const ell = (x: number, y: number, rx: number, ry: number) => `M${x - rx} ${y}A${rx} ${ry} 0 1 1 ${x + rx} ${y}A${rx} ${ry} 0 1 1 ${x - rx} ${y}Z`;
  const skInk = mix(sk, "#3a1e1e", 0.55);

  out += `<ellipse cx="60" cy="231" rx="36" ry="5.5" fill="#000" opacity=".28"/>`;
  // マント（うしろ）
  part("M40 76C28 110 21 168 18 214C38 222 82 222 102 214C99 168 92 110 80 76Z", cape);
  line("M42 118C37 156 35 188 34 214", mix(cape, "#000", 0.35), 1.2, 0.7);
  line("M78 118C83 156 85 188 86 214", mix(cape, "#000", 0.35), 1.2, 0.7);
  line("M60 150V218", mix(cape, "#000", 0.35), 1, 0.5);
  // 頭は、あごを中心に すこし大きく（顔が はっきり見えるように）
  const HEAD = `<g transform="translate(60 66) scale(1.16) translate(-60 -66)">`;
  // かみ（うしろ）
  out += HEAD;
  if (look.hair !== 0) part("M41 42C40 18 80 18 79 42V58H41Z", hc);
  if (look.hair === 1) part("M40 34C40 14 80 14 80 34L82 66C82 70 77 72 73 70H47C43 72 38 70 38 66Z", hc);
  if (look.hair === 2) {
    part("M42 40C30 44 25 64 27 86C28 94 34 96 36 89C36 74 40 59 45 50Z", hc);
    part("M78 40C90 44 95 64 93 86C92 94 86 96 84 89C84 74 80 59 75 50Z", hc);
  }
  if (look.hair === 3) part("M73 28C91 28 98 52 93 80C91 90 84 90 84 81C87 63 84 46 71 38Z", hc);
  out += "</g>";
  // さや（体のうしろ、右の こしに）
  part("M84 116L104 194L99 197L80 119Z", "#4a3326");
  part("M99 194L104 192L106 198L101 200Z", gold, { w: 1 });
  // あし・ブーツ
  part("M46 136H59L58 196H48Z", pants);
  part("M61 136H74L72 196H62Z", pants);
  part("M46 196H59V221C59 226 56 228 52 228H42C38 228 37 224 40 222L46 217Z", leather);
  part("M61 196H74V217L80 222C83 224 82 228 78 228H68C64 228 61 226 61 221Z", leather);
  part("M45 190H60V198H45Z", mix(leather, "#ffffff", 0.18), { w: 1.2 });
  part("M60 190H75V198H60Z", mix(leather, "#ffffff", 0.18), { w: 1.2 });
  // くび
  part("M54 60H66V79H54Z", sk, { line: skInk });
  out += `<path d="M54 66C57 70 63 70 66 66V72H54Z" fill="${skInk}" opacity=".25"/>`;
  // うで（そで）・うでわ・手
  part("M35 83C30 92 27 103 28 113C28 120 28.5 126 28 132H37.5C37.5 125 37 119 37.5 113C38 103 40 95 43 89Z", cl);
  part("M85 83C90 92 93 103 92 113C92 120 91.5 126 92 132H82.5C82.5 125 83 119 82.5 113C82 103 80 95 77 89Z", cl);
  part("M27 127H38V139H27Z", leather, { w: 1.2 });
  part("M82 127H93V139H82Z", leather, { w: 1.2 });
  line("M27.5 131H37.5M27.5 135H37.5", mix(leather, "#000", 0.4), 0.9);
  line("M82.5 131H92.5M82.5 135H92.5", mix(leather, "#000", 0.4), 0.9);
  // チュニック
  part("M42 80C46 76 52 75 60 75S74 76 78 80L82 112L88 148C78 153 42 153 32 148L38 112Z", cl);
  out += `<path d="M38 112L32 148C42 153 50 153 54 152L50 112Z" fill="#000" opacity=".08"/>`;
  line("M60 92V150", mix(cl, "#1a1226", 0.5), 1.1, 0.8);
  line("M33 146C46 151 74 151 87 146", mix(cl, "#ffffff", 0.45), 1.4, 0.8);
  // えり（白いシャツ）
  part("M52 76L60 92L68 76C64 78 56 78 52 76Z", "#f4f1ea", { line: mix(cl, "#1a1226", 0.5), w: 1.2 });
  // ベルト
  part("M37 115H83L84 124H36Z", leather);
  part("M55 113.5H65V125.5H55Z", gold, { w: 1.2 });
  out += `<rect x="58" y="116.5" width="4" height="6" fill="${leather}" rx=".6"/>`;
  // つか（右の こし）
  part("M78 112L92 107L93.5 111L79.5 116Z", gold, { w: 1 });
  part("M85.5 101L89 100L91 108.5L87.5 109.5Z", "#5a3a2a", { w: 1 });
  part(ell(87, 99.5, 2.4, 2.4), gold, { w: 1 });
  // 手（つかに そえる右手と、下ろした左手）
  part(ell(32.5, 144, 5, 6.2), sk, { line: skInk, w: 1.2 });
  part(ell(87.5, 144, 5, 6.2), sk, { line: skInk, w: 1.2 });
  // かたあて（よろい）とマントの とめ金
  part("M31 88C30 79 37 74 46 76C49 80 48 86 44 90C40 92 34 92 31 88Z", steel);
  part("M89 88C90 79 83 74 74 76C71 80 72 86 76 90C80 92 86 92 89 88Z", steel);
  line("M34 84C37 80 42 79 45 80", "#ffffff", 1.1, 0.7);
  line("M86 84C83 80 78 79 75 80", "#ffffff", 1.1, 0.4);
  part(ell(50, 80, 2.6, 2.6), gold, { w: 1 });
  part(ell(70, 80, 2.6, 2.6), gold, { w: 1 });
  // みみ・かお
  out += HEAD;
  part(ell(43.2, 46, 3, 5), sk, { line: skInk, w: 1.2 });
  part(ell(76.8, 46, 3, 5), sk, { line: skInk, w: 1.2 });
  part("M43 41C43 26 51 21 60 21S77 26 77 41C77 53 72 62 64.5 66.5C61.5 68 58.5 68 55.5 66.5C48 62 43 53 43 41Z", sk, { line: skInk, w: 1.3 });
  // め（白め・こい色のひとみ・ひかり）・まゆ
  const iris = mix(hc, "#2a1a14", 0.35);
  for (const x of [52, 68]) {
    out += `<ellipse cx="${x}" cy="46.5" rx="4.4" ry="3.3" fill="#fff"/>`;
    out += `<ellipse cx="${x + (x < 60 ? 0.4 : -0.4)}" cy="46.6" rx="2.7" ry="3.1" fill="${iris}"/><circle cx="${x + (x < 60 ? 0.4 : -0.4)}" cy="46.8" r="1.3" fill="#120c10"/>`;
    out += `<circle cx="${x + 1.4}" cy="45.4" r="1" fill="#fff"/>`;
  }
  line("M47.2 44.8Q52 41.6 56.8 44.4", "#2a1a1e", 1.6);
  line("M63.2 44.4Q68 41.6 72.8 44.8", "#2a1a1e", 1.6);
  line("M47 39.2Q51.5 37 56 38.4", mix(hc, "#000", 0.3), 1.7);
  line("M64 38.4Q68.5 37 73 39.2", mix(hc, "#000", 0.3), 1.7);
  line("M60.3 49.5L59.2 54.3L61.3 54.8", skInk, 1, 0.6);
  line("M56.6 59Q60 61.2 63.4 59", "#9a4e48", 1.5);
  out += `<ellipse cx="49" cy="53.5" rx="3.6" ry="1.8" fill="#ff8a9e" opacity=".22"/><ellipse cx="71" cy="53.5" rx="3.6" ry="1.8" fill="#ff8a9e" opacity=".22"/>`;
  // 前がみ
  const front = [
    "M41 42C39 24 50 17 61 17C72 17 81 24 79 42C77 36 74 33 71 32L69 38L65 31L60 37L56 30L52 37L49 32C45 34 42 37 41 42Z",
    "M40 46C38 24 49 16 60 16S82 24 80 46C75 42 71 36 69 30C64 37 52 42 40 46Z",
    "M41 44C39 24 50 17 60 17S81 24 79 44C72 42 66 37 63 30C59 38 50 42 41 44Z",
    "M41 44C39 24 50 17 60 17S81 24 79 44C74 40 70 34 68 28C63 37 52 42 41 44Z",
  ][look.hair] ?? "";
  part(front, hc);
  if (look.hair === 1) {
    part("M40 40C38 52 39 62 42 68L46 66C44 58 44 48 45 40Z", hc);
    part("M80 40C82 52 81 62 78 68L74 66C76 58 76 48 75 40Z", hc);
  }
  line("M48 24.5Q60 18.5 72 24.5", "#ffffff", 2, 0.3);
  if (look.hair === 2) {
    part(ell(42, 43, 2.8, 2.8), gold, { w: 1 });
    part(ell(78, 43, 2.8, 2.8), gold, { w: 1 });
  }
  if (look.hair === 3) part(ell(75, 31, 2.8, 2.8), gold, { w: 1 });
  out += "</g>";
  return `<defs>${defs}</defs>${out}`;
}
