// 左半分だけを描き、左右対称にして使う。1文字が1マス、「.」は透明。
export type Sprite = { half: string[]; colors: Record<string, string> };
const g = (s: string) => s.trim().split("\n").map((r) => r.trim());

const egg = g(`
......KK
.....KBB
....KBBB
...KBBBB
..KBBBAB
..KBBAAA
.KBBBAAA
.KABBBAB
KAAABBBB
KBAABBBB
KBBBBBAB
KDBBBAAA
.KDBBBAB
.KDDBBBB
..KDDDDD
...KKKKK`);
const base = { W: "#ffffff", P: "#ff9aa0" };

export const SPRITES: Record<string, Sprite> = {
  hidamo_egg: { half: egg, colors: { K: "#3a1d2b", B: "#ffe9c4", A: "#e4573d", D: "#f2b98a" } },
  shizumo_egg: { half: egg, colors: { K: "#1c2c4a", B: "#e3f6ff", A: "#4aa3e0", D: "#a9d8ef" } },
  mebumo_egg: { half: egg, colors: { K: "#2c3320", B: "#f6f1d8", A: "#5fb04c", D: "#cfd8a2" } },
  hidamo_baby: {
    colors: { ...base, K: "#3a1d2b", E: "#2b1d2e", A: "#e4573d", B: "#ffe2b0", C: "#ff9d2e", Y: "#ffd94a" },
    half: g(`
.......C
......CY
..K..KCY
.KAKKAAC
.KAAAAAA
KAAEWAAA
KAAEEAAA
KAAEEAAA
KAPAAAAK
.KAAAABB
..KAABBB
.KAKABBB
.KAKABBB
..KKAABB
..KAAKKK
..KKK...`),
  },
  shizumo_baby: {
    colors: { ...base, K: "#1c2c4a", E: "#1c2033", A: "#4aa3e0", B: "#e3f6ff", L: "#8fdcf0" },
    half: g(`
........
.......K
......KL
....KKAA
...KAAAA
..KAEWAA
..KAEEAA
.KKAEEAA
KLKPAAAK
KLLKABBB
.KKAABBB
..KAABBB
...KAABB
....KKKK
...KLLK.
...KKK..`),
  },
  mebumo_baby: {
    colors: { ...base, K: "#34301f", E: "#2a2418", A: "#c9a06a", B: "#fff3d6", G: "#5fb04c" },
    half: g(`
.KK.....
KGGK....
KGGGK.KK
.KGGKAAA
..KKAAAA
..KAEWAA
.KAAEEAA
.KAAEEAA
.KAPAAAK
..KAABBB
.KAAABBB
.KAKABBB
.KKKAABB
..KAAAAA
..KAAKKK
..KKK...`),
  },
};
