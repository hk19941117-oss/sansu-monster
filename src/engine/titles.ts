/**
 * 称号（しょうごう）。やりこむと もらえる名前。ホームの名前の下に1つつけられる。
 * 判定に使うのは、しゅぎょうの数・冒険の進み具合・タワー・仲間・なかよし度・といた数と日数だけ（どれも記録にある）。
 */
import { DUNGEONS, isHome, type Run } from "./adventure";
import { GAME } from "../config/game";
import { statOf, TRAIN, wazaOf, type Train } from "./train";
import type { UnitId } from "./types";

export type TitleCtx = { train: Train | undefined; runs: Record<string, Run>; friends: number; bond: number; bondMax: number; questions: number; days: number; sets?: string[]; legend?: boolean; weeklies?: number; quests?: number; chapter1?: number };
export type Title = { id: string; name: string; how: string; got: (c: TitleCtx) => boolean };

const medals = (c: TitleCtx, f: (id: string) => boolean) => DUNGEONS.filter((d) => f(d.id) && c.runs[d.id]?.medal).length;
const home = DUNGEONS.filter(isHome).map((d) => d.id);
const mirai = DUNGEONS.filter((d) => d.land === "mirai").map((d) => d.id);
const wazas = (c: TitleCtx) => (Object.keys(TRAIN) as UnitId[]).filter((u) => wazaOf(c.train, u).level > 0).length;
const total = (c: TitleCtx) => Object.values(c.train ?? {}).reduce((n, x) => n + (x ?? 0), 0);

/** 単元ごとの名人（わざがいちばん上のレベルになったら） */
const MASTER: [UnitId, string][] = [
  ["kuku", "九九の{王|おう}"],
  ["gyaku", "{逆|ぎゃく}九九の{達人|たつじん}"],
  ["warizan", "わり算マスター"],
  ["amari", "あまりの{名人|めいじん}"],
  ["nanju", "ゼロの{魔術師|まじゅつし}"],
  ["tashizan", "たし算マスター"],
  ["hikizan", "ひき算マスター"],
  ["tani", "{単位|たんい}の{博士|はかせ}"],
  ["tokei", "時の{番人|ばんにん}"],
  ["kake2", "かけ算の{勇者|ゆうしゃ}"],
  ["waru10", "わり算の{勇者|ゆうしゃ}"],
  ["shokake", "小数の{魔法使|まほうつか}い"],
  ["showari", "小数の{賢者|けんじゃ}"],
  ["bunsu", "分数の{名人|めいじん}"],
  ["oki", "{大|おお}きな数の{王|おう}"],
  ["menseki", "{面積|めんせき}の{建築家|けんちくか}"],
  ["jikan", "時をあやつる{者|もの}"],
  ["shotashi", "小数点の{守|まも}り{手|て}"],
];

/** ずかんの ぞくせいコンプリート */
const EL_TITLE: [string, string][] = [
  ["honoo", "{炎|ほのお}の{収集家|しゅうしゅうか}"],
  ["mizu", "水の{収集家|しゅうしゅうか}"],
  ["kusa", "草の{収集家|しゅうしゅうか}"],
  ["denki", "でんきの{収集家|しゅうしゅうか}"],
  ["tetsu", "てつの{収集家|しゅうしゅうか}"],
  ["kaze", "{風|かぜ}の{収集家|しゅうしゅうか}"],
  ["koori", "{氷|こおり}の{収集家|しゅうしゅうか}"],
  ["tsuchi", "{土|つち}の{収集家|しゅうしゅうか}"],
  ["kami", "{紙|かみ}の{収集家|しゅうしゅうか}"],
];

export const TITLES: Title[] = [
  { id: "first", name: "はじめの{一歩|いっぽ}", how: "1{問|もん}といた", got: (c) => c.questions >= 1 },
  { id: "train50", name: "しゅぎょうの はじまり", how: "しゅぎょうで50{問|もん}{正解|せいかい}", got: (c) => total(c) >= 50 },
  { id: "train500", name: "しゅぎょうの{鬼|おに}", how: "しゅぎょうで500{問|もん}{正解|せいかい}", got: (c) => total(c) >= 500 },
  { id: "stat5", name: "しゅぎょうの{達人|たつじん}", how: "こうげき・まもり・たいりょくが {全部|ぜんぶ}Lv5", got: (c) => (["atk", "def", "hp"] as const).every((s) => statOf(c.train, s).level >= 5) },
  { id: "statMax", name: "{最強|さいきょう}の しゅぎょう{者|しゃ}", how: `こうげき・まもり・たいりょくが {全部|ぜんぶ}Lv${GAME.train.max}`, got: (c) => (["atk", "def", "hp"] as const).every((s) => statOf(c.train, s).level >= GAME.train.max) },
  { id: "waza3", name: "わざ{使|つか}い", how: "わざを3つ おぼえた", got: (c) => wazas(c) >= 3 },
  { id: "waza10", name: "わざの{王|おう}", how: "わざを10こ おぼえた", got: (c) => wazas(c) >= 10 },
  ...MASTER.map(([u, name]): Title => ({ id: `m-${u}`, name, how: `わざ「${TRAIN[u].waza}」が いちばん上のLv`, got: (c) => wazaOf(c.train, u).next === null })),
  { id: "medal1", name: "ダンジョンの{勇者|ゆうしゃ}", how: "はじめてボスをたおした", got: (c) => medals(c, () => true) >= 1 },
  { id: "home10", name: "はじまりの{大陸|たいりく}の{覇者|はしゃ}", how: "はじまりの{大陸|たいりく}のメダルを10こ", got: (c) => medals(c, (id) => home.includes(id)) >= home.length },
  { id: "hajime", name: "はじまりの{勇者|ゆうしゃ}", how: "{第|だい}1{章|しょう}で メダルを とった", got: (c) => (c.chapter1 ?? 0) >= 1 },
  { id: "hajime10", name: "{第|だい}1{章|しょう}の {英雄|えいゆう}", how: "{第|だい}1{章|しょう}で メダルを 10こ", got: (c) => (c.chapter1 ?? 0) >= 10 },
  { id: "ura", name: "まぼろしを こえし{者|もの}", how: "まぼろしの{迷宮|めいきゅう}のボスをたおした", got: (c) => !!c.runs.ura?.medal },
  { id: "mirai1", name: "{未来|みらい}の{旅人|たびびと}", how: "{未来|みらい}の{大陸|たいりく}で メダルを1こ", got: (c) => medals(c, (id) => mirai.includes(id)) >= 1 },
  { id: "miraiAll", name: "{未来|みらい}の{王|おう}", how: "{未来|みらい}の{大陸|たいりく}のメダルを{全部|ぜんぶ}", got: (c) => medals(c, (id) => mirai.includes(id)) >= mirai.length },
  { id: "true1", name: "{真|しん}の{勇者|ゆうしゃ}", how: "ボスの{真|しん}の{姿|すがた}を たおした", got: (c) => Object.values(c.runs).some((r) => r.trueMedal) },
  { id: "true10", name: "{伝説|でんせつ}の{勇者|ゆうしゃ}", how: "{真|しん}のメダルを10こ", got: (c) => Object.values(c.runs).filter((r) => r.trueMedal).length >= 10 },
  { id: "tower20", name: "タワーの{番人|ばんにん}", how: "{無限|むげん}タワー20{階|かい}", got: (c) => (c.runs.tower?.best ?? 0) >= 20 },
  { id: "tower50", name: "{天空|てんくう}の{覇者|はしゃ}", how: "{無限|むげん}タワー50{階|かい}", got: (c) => (c.runs.tower?.best ?? 0) >= 50 },
  { id: "friend10", name: "モンスターの{友|とも}", how: "{仲間|なかま}が10{体|たい}", got: (c) => c.friends >= 10 },
  { id: "friend30", name: "モンスター{博士|はかせ}", how: "{仲間|なかま}が30{体|たい}", got: (c) => c.friends >= 30 },
  { id: "bond", name: "なかよしの きずな", how: "なかよし{度|ど}が いちばん上", got: (c) => c.bond >= c.bondMax },
  { id: "days20", name: "コツコツ{名人|めいじん}", how: "20日 といた", got: (c) => c.days >= 20 },
  ...EL_TITLE.map(([el, name]): Title => ({ id: `z-${el}`, name, how: "ずかんの ぞくせいを 1つ コンプリート", got: (c) => !!c.sets?.includes(`el-${el}`) })),
  { id: "z-all", name: "{伝説|でんせつ}の モンスター{博士|はかせ}", how: "ずかんを ぜんぶ コンプリート", got: (c) => !!c.sets?.includes("seen-all") },
  { id: "legend", name: "3つの{学|まな}びを もつ{者|もの}", how: "モンスターが {伝説|でんせつ}の すがたになった", got: (c) => !!c.legend },
  { id: "quest10", name: "ギルドの{新人|しんじん}", how: "ギルドの{依頼|いらい}を 10こ たっせい", got: (c) => (c.quests ?? 0) >= 10 },
  { id: "quest100", name: "ギルドの エース", how: "ギルドの{依頼|いらい}を 100こ たっせい", got: (c) => (c.quests ?? 0) >= 100 },
  { id: "weekly4", name: "{毎週|まいしゅう}の{勇者|ゆうしゃ}", how: "{毎週|まいしゅう}の{大|だい}{依頼|いらい}を 4回 たっせい", got: (c) => (c.weeklies ?? 0) >= 4 },
];

export const titleOf = (id: string | null | undefined) => TITLES.find((t) => t.id === id) ?? null;
