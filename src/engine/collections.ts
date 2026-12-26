/**
 * ずかんの コンプリート。出会ったモンスターを、ぞくせいごと・進化の つながりごとに集める。
 * 集めきると、称号や そうびが もらえる（どれも「出会った」の記録から決まる）。
 */
import { ENEMIES, ENEMY_IDS, NEXT, type EnemyId } from "../monsters/catalog";
import { ELEMENTS, type ElementId } from "../monsters/elements";

export type ZukanSet = { id: string; name: string; members: EnemyId[]; reward: string };

/** 進化の つながり（いちばん はじめの すがたから、さいごまで） */
export const LINES: EnemyId[][] = (() => {
  const targets = new Set(Object.values(NEXT));
  return ENEMY_IDS.filter((id) => NEXT[id] && !targets.has(id)).map((id) => {
    const line: EnemyId[] = [id];
    while (NEXT[line.at(-1)!] && line.length < 6) line.push(NEXT[line.at(-1)!]);
    return line;
  });
})();

const EL_IDS = Object.keys(ELEMENTS) as ElementId[];
export const SETS: ZukanSet[] = [
  ...EL_IDS.map((el): ZukanSet => ({
    id: `el-${el}`,
    name: `${ELEMENTS[el].name}ぞくせい`,
    members: ENEMY_IDS.filter((id) => ENEMIES[id].element === el),
    reward: el === "kusa" ? "そうび「はなのかんむり」と しょうごう" : "しょうごう",
  })),
  { id: "seen-all", name: "ぜんぶの モンスター", members: ENEMY_IDS, reward: "そうび「おうかん」と しょうごう" },
];

export type SetProgress = { set: ZukanSet; got: number; done: boolean };
export function setsOf(seen: Set<string>): SetProgress[] {
  return SETS.map((set) => {
    const got = set.members.filter((m) => seen.has(m)).length;
    return { set, got, done: got >= set.members.length };
  });
}
/** 進化の つながりを、はじめから さいごまで ぜんぶ 出会った数 */
export const linesDone = (seen: Set<string>) => LINES.filter((l) => l.every((m) => seen.has(m))).length;
export const doneSets = (seen: Set<string>) => setsOf(seen).filter((p) => p.done).map((p) => p.set.id);
/** 12月に ふえた 90体（それより前に コンプリートしていた子の 記録を のこすため） */
const ADDED = new Set(["sorobanba", "mushimeganen", "hakarin", "uwabakki", "chikyuugin", "enogun", "kenhamon", "sutoppun", "taburetta", "shokkanta", "himawarin", "kamihikoki", "kesshourin", "tetsuboun", "dorirun", "sorobanou", "oomeganen", "hakarikingu", "uwabakingu", "aasudoomu", "nijienogun", "kenhamoon", "sutoppumasutaa", "gigataburetta", "shokkanou", "oohimawarion", "jettohikoki", "kesshoukuiin", "takatetsuboun", "dorirumasutaa", "kezurin", "suberidain", "shingoukii", "chinrenji", "posuton", "sankakun", "onigirin", "tobibakon", "tanpopon", "yotsuban", "mikankooru", "sukeetii", "hanabin", "nawatobii", "mizudeppon", "kezurioo", "rongusuberidain", "shingoukingu", "chinrenjioo", "posutomasutaa", "sankakukingu", "oomusubi", "takatobibakon", "watagepopon", "itsutsuban", "mikankooruoo", "sukeetokuiin", "oohanabin", "oonawatobii", "mizudeppondaa", "tsuriinon", "kadomatsun", "purezenta", "nengajoo", "kagamimocchi", "jubakon", "hagoitan", "nittobon", "sorin", "odenbu", "nikumanma", "kashitsukii", "iruminen", "moufun", "josetsun", "megatsuriinon", "kadomatsuoo", "purezentawaa", "nengataba", "ookagamimocchi", "godanjuubako", "hagoitaoo", "bonbonnitto", "oozorin", "oodenbu", "janbomanma", "kashitsukingu", "iruminentaun", "fukafukamoufun", "josetsuoo"]);
/** ふえる前の モンスターだけで コンプリートしていた セット */
export const doneSetsBefore = (seen: Set<string>) => SETS.filter((set) => set.members.filter((m) => !ADDED.has(m)).every((m) => seen.has(m))).map((set) => set.id);
