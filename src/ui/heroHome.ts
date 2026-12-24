/**
 * ホームで見せる主人公（昔ながらの RPG のさし絵ふう）。
 * ・こげ茶の太い線 ＋ ぬりはベタぬり、かげは くっきり1だん（セル画ふう）
 * ・3頭身半くらい。大きな手ぶくろ・がっしりしたブーツ・せなかの剣・マント
 * ・特定のゲームのキャラクターではなく、オリジナルのぼうけんしゃ
 * かみがた・かみの色・はだの色・ふくの色は、きせかえ（HeroLook）をそのまま使う。
 */
import { CLOTHES, genderOf, HAIR_COLORS, SKINS, type HeroLook } from "./heroSvg";
import type { HelmLook, ShieldLook, WeaponLook } from "../engine/gear";
import { helmSvg, shieldSvg, weaponSvg } from "./heroGear";

/** つけている そうびの見た目（なしなら、きのけん だけ） */
export type HeroGear = { weapon?: WeaponLook; shield?: ShieldLook | null; helm?: HelmLook | null };
const WOOD: WeaponLook = { blade: "#d9b27a", guard: "#8a5a36", grip: "#6a4226", shape: "straight" };

/** あしを長くしたぶん（すらっと見せる） */
const LEG = 18;
export const HERO_HOME_VIEW = `0 0 140 ${200 + LEG}`;
export const HERO_HOME_RATIO = (200 + LEG) / 140;

const hex = (c: string) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
const mix = (c: string, to: string, t: number) => {
  const a = hex(c), b = hex(to);
  return "#" + a.map((v, i) => Math.round(v + (b[i] - v) * t).toString(16).padStart(2, "0")).join("");
};
const INK = "#2b1d1a";
const shade = (c: string) => mix(c, "#2a1a40", 0.3);
const light = (c: string) => mix(c, "#ffffff", 0.35);
/** x を左右反転（体の右と左を同じ形で かくため） */
const flip = (d: string) =>
  d
    .replace(/(-?\d+(?:\.\d+)?)[ ,](-?\d+(?:\.\d+)?)/g, (_, x, y) => `${+(140 - +x).toFixed(2)} ${y}`)
    .replace(/H(-?\d+(?:\.\d+)?)/g, (_, x) => `H${+(140 - +x).toFixed(2)}`);

/** y を下にずらす（ブーツ・マントのすそを、長くした あしに合わせる） */
const down = (d: string, dy = LEG) =>
  d
    .replace(/(-?\d+(?:\.\d+)?)[ ,](-?\d+(?:\.\d+)?)/g, (_, x, y) => `${x} ${+(+y + dy).toFixed(2)}`)
    .replace(/V(-?\d+(?:\.\d+)?)/g, (_, y) => `V${+(+y + dy).toFixed(2)}`);

export function heroHomeSvg(look: HeroLook, uid: string, gear: HeroGear = {}): string {
  const girl = genderOf(look) === "girl";
  // 体のはば：男の子は かたはば を少し広く、女の子は ほっそり
  const sx = girl ? 0.8 : 0.88;
  const SLIM = `<g transform="translate(70 0) scale(${sx} 1) translate(-70 0)">`;
  // 頭は少しだけ小さく（体とのバランスで シュッと見せる）
  const HEAD = `<g transform="translate(70 77) scale(.94) translate(-70 -77)">`;
  const hc = HAIR_COLORS[look.hairColor] ?? HAIR_COLORS[0];
  const sk = SKINS[look.skin] ?? SKINS[0];
  const cl = CLOTHES[look.clothes] ?? CLOTHES[1];
  const cape = mix(cl, "#1c1430", 0.45), pants = "#454f72", leather = "#8a5a36", glove = "#b07a48", steel = "#c4ccdc", gold = "#f2c14a";
  let defs = "", out = "", n = 0;
  /** ベタぬりの形。sh をわたすと、その形の中だけに くっきりした かげを入れる */
  const part = (d: string, c: string, sh?: string, w = 2) => {
    if (sh) {
      const id = `${uid}c${n++}`;
      defs += `<clipPath id="${id}"><path d="${d}"/></clipPath>`;
      out += `<path d="${d}" fill="${c}"/><path d="${sh}" fill="${shade(c)}" clip-path="url(#${id})"/><path d="${d}" fill="none" stroke="${INK}" stroke-width="${w}" stroke-linejoin="round"/>`;
    } else out += `<path d="${d}" fill="${c}" stroke="${INK}" stroke-width="${w}" stroke-linejoin="round"/>`;
  };
  const line = (d: string, w = 1.6, c = INK) => (out += `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`);
  const both = (d: string, c: string, sh?: string, w?: number) => {
    part(d, c, sh, w);
    part(flip(d), c, sh ? flip(sh) : undefined, w);
  };

  out += `<ellipse cx="70" cy="${192 + LEG}" rx="34" ry="6" fill="#000" opacity=".3"/>`;
  out += SLIM;
  // マント（うしろ）
  part(`M50 82C41 112 36 ${150 + LEG} 31 ${182 + LEG}C50 ${190 + LEG} 90 ${190 + LEG} 109 ${182 + LEG}C104 ${150 + LEG} 99 112 90 82Z`, cape, `M74 82H92C99 112 105 ${150 + LEG} 112 ${184 + LEG}L80 ${190 + LEG}C80 ${150 + LEG} 78 112 74 82Z`);
  out += "</g>" + HEAD;
  // かみ（うしろ）
  const hs = (d: string) => part(d, hc, "M76 0H160V120H86C92 90 90 40 76 0Z");
  if (look.hair === 1) hs("M45 52C43 28 56 17 70 17S97 28 95 52L97 78C91 82 86 80 84 76H56C54 80 49 82 43 78Z");
  if (look.hair === 2) {
    part("M47 44C34 48 28 66 30 88C31 96 38 98 40 90C40 76 44 62 50 54Z", hc, "M40 60C36 72 36 84 40 96L48 96V60Z");
    part(flip("M47 44C34 48 28 66 30 88C31 96 38 98 40 90C40 76 44 62 50 54Z"), hc, flip("M30 50V100H44C40 84 40 70 44 56Z"));
  }
  if (look.hair === 3) part("M86 28C104 26 112 50 107 80C105 90 97 90 98 82C101 64 98 46 84 40Z", hc, "M100 30C108 46 108 70 104 92H120V30Z");
  if (look.hair === 1 || look.hair === 2 || look.hair === 3) hs("M46 50C44 28 56 18 70 18S96 28 94 50V62H46Z");
  out += "</g>";
  // あし・ブーツ（長く、ほっそり）
  out += `<g transform="translate(70 0) scale(${girl ? 0.86 : 0.92} 1) translate(-70 0)">`;
  part(`M57 124H69V${166 + LEG}H58Z`, girl ? "#3a3550" : pants, `M64 124H70V${170 + LEG}H64Z`);
  part(`M71 124H83L82 ${166 + LEG}H71Z`, girl ? "#3a3550" : pants, `M77 124H86V${170 + LEG}H77Z`);
  both(down("M53 158H70V184C70 189 66 191 60 191H48C44 191 43 187 46 184L53 179Z"), leather, down("M62 158H72V192H62Z"));
  both(down(girl ? "M52 146H70.5V156H52Z" : "M51 153H71V163H51Z", girl ? 4 : LEG), light(leather), down("M64 146H74V166H64Z", girl ? 4 : LEG));
  if (girl) both(down("M53 156H70V158H53Z", 4), leather);
  out += "</g>" + SLIM;
  // うで（そで）と 大きな手ぶくろ
  both("M47 85C38 91 33 102 32 114H44C45 106 48 98 53 92Z", cl, "M38 104H46V116H36Z");
  // チュニック
  if (girl) {
    // 女の子：こしが きゅっとした、すその広がる ワンピースふうの チュニック
    part("M50 84C56 80 62 79 70 79S84 80 90 84L91 100C90 106 89 110 89 114L101 142C88 148 52 148 39 142L51 114C51 110 50 106 49 100Z", cl, "M76 78L92 82L92 108L104 144C96 147 88 148 82 148L82 108Z");
    line("M40 138C54 143 86 143 100 138", 1.3, light(cl));
  } else {
    part("M50 84C56 80 62 79 70 79S84 80 90 84L92 108L95 130C86 134 54 134 45 130L48 108Z", cl, "M76 78L92 82L94 108L97 132C92 134 86 135 80 135L82 108Z");
    line("M46 126C56 130 84 130 94 126", 1.3, light(cl));
  }
  // くび・えり
  part("M64 70H76V83H64Z", sk, "M60 66H80V77C76 79 66 79 60 77Z", 1.8);
  part("M60 81C63 87 77 87 80 81L77 79C74 82 66 82 63 79Z", "#f4efe2", undefined, 1.6);
  // ベルト
  part(girl ? "M50 109H90L90.5 115H49.5Z" : "M46 110H94L95 118H45Z", leather, "M45 114H96V120H45Z");
  if (girl) out += `<path d="M70 106L75 112L70 118L65 112Z" fill="${gold}" stroke="${INK}" stroke-width="1.5" stroke-linejoin="round"/>`;
  else {
    part("M63 107H77V121H63Z", gold, "M70 107H79V122H70Z", 1.8);
    out += `<rect x="66.5" y="110.5" width="7" height="7" rx="1" fill="${leather}" stroke="${INK}" stroke-width="1.2"/>`;
  }
  // かたあて
  both("M38 92C37 82 44 77 54 79C58 83 57 90 52 94C47 96 41 96 38 92Z", steel, "M36 90C42 93 48 93 56 88V100H36Z", 1.8);
  // けん（右手に 下向きに持つ）
  out += weaponSvg(gear.weapon ?? WOOD);
  // 手ぶくろ（大きめ）
  both("M28 112H45V118C46 127 42 132 36.5 132C30.5 132 27 128 27 121Z", glove, "M38 111H47V134H38Z", 1.8);
  both("M28 112H45V117.5H28Z", light(glove), undefined, 1.6);
  // たて（左手）
  if (gear.shield) out += shieldSvg(gear.shield);
  out += "</g>" + HEAD;
  // みみ・かお
  both("M50 52C45 50 43 55 45 59C46 62 49 63 51 61Z", sk, undefined, 1.8);
  part(girl ? "M49.5 50C49.5 33 58 26 70 26S90.5 33 90.5 50C90.5 64 82 75 70 76C58 75 49.5 64 49.5 50Z" : "M49 50C49 33 58 26 70 26S91 33 91 50C91 63 85 72 77 75.5C73 77.4 67 77.4 63 75.5C55 72 49 63 49 50Z", sk, "M60 36H96V80H74C84 68 88 52 80 36Z", 2);
  // め：白め・たてに長い黒め・ひかり、太めの まぶた。男の子は まゆが太く まっすぐ、女の子は まつげと やさしい まゆ
  for (const x of [61, 79]) {
    const px = x + (x < 70 ? 0.7 : -0.7);
    out += `<ellipse cx="${x}" cy="54.5" rx="${girl ? 4.6 : 4.2}" ry="${girl ? 5.8 : 5.2}" fill="#fff"/>`;
    out += `<ellipse cx="${px}" cy="55.4" rx="${girl ? 3.2 : 2.8}" ry="${girl ? 4.5 : 4}" fill="#1d1414"/><circle cx="${px - 0.9}" cy="53.2" r="1.4" fill="#fff"/>`;
    line(`M${x - 4.9} 52.2Q${x} 47.2 ${x + 4.9} 52.2`, girl ? 2.4 : 2.2);
    if (girl) {
      const o = x < 70 ? -1 : 1;
      line(`M${x + o * 4.6} 51.2L${x + o * 7} 49.4M${x + o * 3.4} 49.2L${x + o * 5} 46.8`, 1.6);
    }
  }
  if (girl) {
    line("M56.5 45.4Q60.5 43.4 65 45", 1.6, mix(hc, INK, 0.4));
    line("M75 45Q79.5 43.4 83.5 45.4", 1.6, mix(hc, INK, 0.4));
    line("M70.2 59.6L69.6 61.6", 1.2, mix(sk, INK, 0.5));
    out += `<path d="M66 67.4Q70 71.4 74 67.4Q70 68.6 66 67.4Z" fill="#c9545e" stroke="${INK}" stroke-width="1.4" stroke-linejoin="round"/>`;
    out += `<ellipse cx="56" cy="64" rx="4" ry="2.2" fill="#ff8a9a" opacity=".45"/><ellipse cx="84" cy="64" rx="4" ry="2.2" fill="#ff8a9a" opacity=".45"/>`;
  } else {
    line("M55 45.4L65.5 46.6", 3, mix(hc, INK, 0.4));
    line("M74.5 46.6L85 45.4", 3, mix(hc, INK, 0.4));
    line("M70.4 57.5L68.8 62.2L71.4 62.4", 1.4, mix(sk, INK, 0.55));
    out += `<path d="M64.6 67.4Q70 72.4 75.4 67.4Q70 69 64.6 67.4Z" fill="#b5474a" stroke="${INK}" stroke-width="1.5" stroke-linejoin="round"/>`;
    out += `<ellipse cx="56" cy="64" rx="3.4" ry="1.8" fill="#ff8a8a" opacity=".25"/><ellipse cx="84" cy="64" rx="3.4" ry="1.8" fill="#ff8a8a" opacity=".25"/>`;
  }
  // 前がみ（ふさを くっきり。上に ひかりの帯）
  const front = [
    "M46 50C42 44 42 36 46 30L40 26L50 24C52 16 60 12 68 13L66 6L76 12C84 10 92 14 94 22L102 20L96 30C99 36 98 44 94 50C92 44 89 40 86 38L84 46L79 37L74 45L71 36L65 45L62 37L57 45L55 38C51 41 48 45 46 50Z",
    "M47 50C45 32 56 23 70 23S95 32 93 50C89 46 85 41 83 36C80 42 75 45 69 44C65 48 57 50 47 50Z",
    "M47 48C45 30 56 22 70 22S95 30 93 48C88 46 82 42 79 36L76 43L71 36L66 43C61 46 54 48 47 48Z",
    "M47 48C45 30 56 22 70 22S95 30 93 48C89 44 85 38 83 32C78 40 70 44 62 44C57 46 52 47 47 48Z",
    // ツンツン：大きなとげが上と横に
    "M46 50C41 44 40 36 43 30L32 28L45 22C46 12 56 6 64 8L64 -2L74 7C80 2 90 4 94 10L104 6L98 18C104 22 106 30 104 38L110 40L98 46C96 44 93 41 90 39L88 47L83 38L77 46L73 37L66 46L62 38L56 46L54 40C50 43 48 46 46 50Z",
    // さらさら：よこ分けで、前がみが ななめに 流れる
    "M47 50C44 32 54 22 70 22S96 31 93 50C91 45 88 41 84 39C76 40 64 38 56 31C55 38 52 45 47 50Z",
  ][look.hair] ?? "";
  part(front, hc, "M78 0H120V60H92C94 40 88 22 78 0Z");
  out += `<path d="${look.hair === 0 || look.hair === 4 ? "M54 22C60 17 68 16 74 17L72 21C66 21 60 22 56 25Z" : "M54 28C60 24 68 23 76 24L74 28C68 27 61 28 56 31Z"}" fill="${light(hc)}" opacity=".85"/>`;
  if (look.hair === 1) {
    part("M47 44C44 56 45 66 48 72L53 70C51 62 51 52 52 44Z", hc);
    part(flip("M47 44C44 56 45 66 48 72L53 70C51 62 51 52 52 44Z"), hc, "M80 40H100V80H80Z");
  }
  if (look.hair === 2) {
    out += `<circle cx="48" cy="46" r="3.4" fill="#ff6b8a" stroke="${INK}" stroke-width="1.5"/><circle cx="92" cy="46" r="3.4" fill="#ff6b8a" stroke="${INK}" stroke-width="1.5"/>`;
  }
  if (look.hair === 3) out += `<circle cx="88" cy="32" r="3.4" fill="#ff6b8a" stroke="${INK}" stroke-width="1.5"/>`;
  if (look.hair === 5) line("M58 31C66 36 76 38 86 38", 1.3, mix(hc, INK, 0.4));
  // かぶと
  if (gear.helm) out += helmSvg(gear.helm);
  out += "</g>";
  return `<defs>${defs}</defs>${out}`;
}
