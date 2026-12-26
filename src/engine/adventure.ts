import { GAME } from "../config/game";
import type { ElementId } from "../monsters/elements";
import type { Level, PracticeSetting, UnitId } from "./types";

/** 冒険のダンジョン。練習ごとに1つ。5階がボス */
/** land "mirai" は未来の大陸（これから習う問題）。はじまりの大陸の10のメダルがそろうと、わたれる */
/** seed：迷路の形を決める番号。あとからならび順を変えても、迷路が変わらないように持っておく */
export type Dungeon = { id: string; unit: UnitId; name: string; element: ElementId | null; boss: string; land?: "mirai"; grade?: string; seed?: number };
export const DUNGEONS: Dungeon[] = [
  { id: "kuku", unit: "kuku", name: "九九の{塔|とう}", element: "honoo", boss: "rantanta" },
  { id: "gyaku", unit: "gyaku", name: "{逆|ぎゃく}九九の{洞|どう}くつ", element: "denki", boss: "uturun" },
  { id: "warizan", unit: "warizan", name: "わり算の森", element: "kusa", boss: "asagaon" },
  { id: "amari", unit: "amari", name: "あまりの{谷|たに}", element: "kaze", boss: "puuwan" },
  { id: "nanju", unit: "nanju", name: "何十・何百の山", element: "tsuchi", boss: "rengan" },
  { id: "tashizan", unit: "tashizan", name: "たし算の川", element: "mizu", boss: "bakettsu" },
  { id: "hikizan", unit: "hikizan", name: "ひき算の{雪山|ゆきやま}", element: "koori", boss: "hiezou" },
  { id: "tani", unit: "tani", name: "{単位|たんい}の{工場|こうじょう}", element: "tetsu", boss: "gearon" },
  { id: "tokei", unit: "tokei", name: "時こくの{図書館|としょかん}", element: "kami", boss: "jishooru" },
  { id: "mix", unit: "mix", name: "まぜこぜの{城|しろ}", element: null, boss: "goturou" },
  // 10のダンジョンのメダルがそろうと出てくる、うらのダンジョン。はじめから強さ★5
  { id: "ura", unit: "mix", name: "まぼろしの{迷宮|めいきゅう}", element: null, boss: "randosero" },
  // 未来の大陸。うしろに足していく（迷路の形は、ならび順で決まる）
  { id: "m-kake2", seed: 11, unit: "kake2", name: "かけ算の{火山|かざん}", element: "honoo", boss: "juwachuuka", land: "mirai", grade: "3年" },
  { id: "m-shotashi", seed: 20, unit: "shotashi", name: "小数の{浜辺|はまべ}", element: "mizu", boss: "awabukuron", land: "mirai", grade: "3年" },
  { id: "m-bunsu", seed: 12, unit: "bunsu", name: "分数の{花園|はなぞの}", element: "kusa", boss: "tsumikyassuru", land: "mirai", grade: "3年・6年" },
  { id: "m-oki", seed: 13, unit: "oki", name: "大きな数の{砂漠|さばく}", element: "tsuchi", boss: "dorodangoorudo", land: "mirai", grade: "3年・4年" },
  { id: "m-jikan", seed: 14, unit: "jikan", name: "時の{神殿|しんでん}", element: "denki", boss: "tokeitou", land: "mirai", grade: "3年〜6年" },
  { id: "m-waru10", seed: 15, unit: "waru10", name: "わり算の{湖|みずうみ}", element: "mizu", boss: "ootakin", land: "mirai", grade: "4年" },
  { id: "m-menseki", seed: 16, unit: "menseki", name: "{面積|めんせき}の{都|みやこ}", element: "tetsu", boss: "makijakun", land: "mirai", grade: "4年" },
  { id: "m-shokake", seed: 17, unit: "shokake", name: "小数の{空|そら}", element: "kaze", boss: "kikyuun", land: "mirai", grade: "4年・5年" },
  { id: "m-showari", seed: 18, unit: "showari", name: "小数の{氷河|ひょうが}", element: "koori", boss: "hyougan", land: "mirai", grade: "4年・5年" },
  { id: "m-mirai", seed: 19, unit: "mirai", name: "{未来|みらい}の{王城|おうじょう}", element: null, boss: "randoseroodo", land: "mirai", grade: "3年〜6年" },
];
/** はじまりの大陸（3年の問題）の10のダンジョン */
export const isHome = (d: Dungeon) => !d.land && d.id !== "ura";
export const FLOORS = 5;
export const dungeonOf = (id: string) => DUNGEONS.find((d) => d.id === id) ?? DUNGEONS[0];

/** 階ごとのむずかしさと問題の数。上の階ほどむずかしく、5階はボス */
export function floorSetting(d: Dungeon, floor: number): PracticeSetting {
  const level = GAME.adventure.levels[floor - 1] as Level;
  const count = floor === FLOORS ? GAME.adventure.bossCount : GAME.adventure.floorCount;
  const base = { mode: "adventure" as const, dungeon: d.id, floor, count };
  if (d.unit !== "kuku") return { ...base, unit: d.unit, level, dans: [] };
  // 九九：はじめは2〜5の段、次に6〜9の段、ボスは九九ぜんぶ
  return level === 3 ? { ...base, unit: "kuku", level: 3, dans: [] } : { ...base, unit: "kuku", level: 2, dans: level === 1 ? [2, 3, 4, 5] : [6, 7, 8, 9] };
}

/* ===== 洞くつ（RPG風の迷路） ===== */

/**
 * マップの1マス。壁・ゆか・入口・たからばこ（やくそう）・かぎのたからばこ・いずみ・とびら・ボス。
 * 迷路はダンジョンごとに決まった形で、いつも同じ（子供が覚えて進めるように）。
 */
export type Tile = "wall" | "floor" | "start" | "chest" | "key" | "spring" | "door" | "boss";
export type Cave = { w: number; h: number; tiles: Tile[]; start: number };
const CW = 8; // 部屋の数（横）
const CH = 7; // 部屋の数（たて）

function rngOf(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const caves = new Map<string, Cave>();
/** ダンジョンの迷路を作る。同じダンジョンなら、いつも同じ迷路になる */
export function caveOf(d: Dungeon): Cave {
  const hit = caves.get(d.id);
  if (hit) return hit;
  // 道のり（入口→かぎ→ボス）がどのダンジョンでも同じくらいになるまで、作り直す
  const n = d.seed ?? DUNGEONS.indexOf(d);
  let cave = build(n * 7919 + 101);
  for (let k = 1; k < 200 && !(cave.route >= 30 && cave.route <= 40 && cave.keyToBoss >= 10); k++) cave = build(n * 7919 + 101 + k * 31);
  const out = { w: cave.w, h: cave.h, tiles: cave.tiles, start: cave.start };
  caves.set(d.id, out);
  return out;
}

function build(seed: number): Cave & { route: number; keyToBoss: number } {
  const rnd = rngOf(seed);
  const w = CW * 2 + 1;
  const h = CH * 2 + 1;
  const tiles: Tile[] = Array(w * h).fill("wall");
  const at = (cx: number, cy: number) => (cy * 2 + 1) * w + cx * 2 + 1;
  const cells = CW * CH;
  const links: number[][] = Array.from({ length: cells }, () => []);
  // 穴ほりで、どこへでも行ける迷路にする
  const seen = new Set([0]);
  const stack = [0];
  tiles[at(0, 0)] = "floor";
  const around = (c: number) => {
    const x = c % CW;
    const y = Math.floor(c / CW);
    return [x > 0 ? c - 1 : -1, x < CW - 1 ? c + 1 : -1, y > 0 ? c - CW : -1, y < CH - 1 ? c + CW : -1].filter((n) => n >= 0);
  };
  const open = (a: number, b: number) => {
    const [ax, ay, bx, by] = [a % CW, Math.floor(a / CW), b % CW, Math.floor(b / CW)];
    tiles[at(bx, by)] = "floor";
    tiles[(ay + by + 1) * w + ax + bx + 1] = "floor";
    links[a].push(b);
    links[b].push(a);
  };
  while (stack.length) {
    const c = stack[stack.length - 1];
    const next = around(c).filter((n) => !seen.has(n));
    if (!next.length) {
      stack.pop();
      continue;
    }
    const n = next[Math.floor(rnd() * next.length)];
    open(c, n);
    seen.add(n);
    stack.push(n);
  }
  // 入口からの遠さ
  const far = (from: number) => {
    const dist = Array(cells).fill(-1);
    dist[from] = 0;
    const q = [from];
    while (q.length) {
      const c = q.shift()!;
      for (const n of links[c]) if (dist[n] < 0) ((dist[n] = dist[c] + 1), q.push(n));
    }
    return dist as number[];
  };
  const dist = far(0);
  const ends = [...Array(cells).keys()].filter((c) => c !== 0 && links[c].length === 1).sort((a, b) => dist[b] - dist[a]);
  // いちばん遠い行き止まりがボスのへや。手前にとびら。かぎは、入口からもボスからも遠い行き止まり
  const boss = ends[0];
  const fromBoss = far(boss);
  const keyCell = ends.slice(1).sort((a, b) => dist[b] + fromBoss[b] - (dist[a] + fromBoss[a]))[0];
  // ボスのへや以外に、少し近道を作る（歩くのが長くなりすぎないように）
  for (let k = 0, tries = 0; k < 3 && tries < 200; tries++) {
    const c = Math.floor(rnd() * cells);
    const ns = around(c).filter((n) => !links[c].includes(n));
    if (!ns.length || c === boss || c === keyCell) continue;
    const n = ns[Math.floor(rnd() * ns.length)];
    if (n === boss || n === keyCell) continue;
    open(c, n);
    k++;
  }
  const [bx, by, px, py] = [boss % CW, Math.floor(boss / CW), links[boss][0] % CW, Math.floor(links[boss][0] / CW)];
  tiles[at(bx, by)] = "boss";
  tiles[(by + py + 1) * w + bx + px + 1] = "door";
  tiles[at(keyCell % CW, Math.floor(keyCell / CW))] = "key";
  // のこりの行き止まりに、たからばこ2つといずみ1つ
  const rest = ends.filter((c) => c !== boss && c !== keyCell && links[c].length === 1);
  const mid = rest.slice().sort((a, b) => Math.abs(dist[a] - dist[boss] / 2) - Math.abs(dist[b] - dist[boss] / 2));
  const spring = mid[0];
  if (spring !== undefined) tiles[at(spring % CW, Math.floor(spring / CW))] = "spring";
  // 行き止まりが足りない時は、入口から遠い場所に置く
  const others = [...Array(cells).keys()].filter((c) => c !== 0 && c !== boss && c !== keyCell && c !== spring && !rest.includes(c)).sort((a, b) => dist[b] - dist[a]);
  for (const c of [...rest.filter((c) => c !== spring), ...others].slice(0, 2)) tiles[at(c % CW, Math.floor(c / CW))] = "chest";
  const start = at(0, 0);
  tiles[start] = "start";
  // 近道を作ったあとの道のり（部屋の数）
  const after = far(0);
  const afterBoss = far(boss);
  return { w, h, tiles, start, route: after[keyCell] + afterBoss[keyCell], keyToBoss: afterBoss[keyCell] };
}

/** 冒険の進み具合。1つのダンジョンにつき1行 */
export type Run = {
  id: string;
  /** 前の作り（階・すごろく）の名残り。今は使わない */
  floor: number;
  pos?: number;
  /** 洞くつの中の場所（マスの番号）。null は入口 */
  at?: number | null;
  /** まだ終わっていないバトル */
  fight?: "enemy" | "boss" | null;
  key?: boolean;
  door?: boolean;
  /** あけたたからばこ（マスの番号） */
  opened?: number[];
  /** 次にモンスターと出会うまでの歩数 */
  next?: number;
  /** この冒険で勝ったバトルの数（むずかしさを決める） */
  wins?: number;
  hp: number | null;
  /** 冒険の手持ちが うけた ダメージ（手持ちの id ごと）。ないものは 満タン */
  teamDmg?: Record<string, number>;
  medal: boolean;
  clears: number;
  clearedAt: string | null;
  best: number;
  last: string | null;
  /** ボスの真の姿をたおしたか（真のメダル）と、たおした回数・さいごに数えたバトル */
  trueMedal?: boolean;
  trueClears?: number;
  lastTrue?: string | null;
};
export const newRun = (id: string): Run => ({ id, floor: 1, at: null, fight: null, key: false, door: false, opened: [], next: 0, wins: 0, hp: null, medal: false, clears: 0, clearedAt: null, best: 0, last: null });

/** 前の作りの記録も読めるように、足りないところをうめる。場所は入口から */
export function placeOf(run: Run, d: Dungeon): { at: number; fight: "enemy" | "boss" | null; key: boolean; door: boolean; opened: number[]; wins: number } {
  const cave = caveOf(d);
  const fresh = run.at === undefined;
  return { at: run.at ?? cave.start, fight: fresh ? null : (run.fight ?? null), key: !!run.key, door: !!run.door, opened: run.opened ?? [], wins: run.wins ?? 0 };
}

/** うらのダンジョン（まぼろしの迷宮）か */
export const isUra = (d: Dungeon) => d.id === "ura";

/** ダンジョンの強さ（★の数−1）。ボスをたおすたびに1つ上がる。うらのダンジョンは、はじめからいちばん強い */
export const rankOf = (d: Dungeon, run: Run | undefined) => (isUra(d) ? GAME.rank.max : Math.min(GAME.rank.max, run?.clears ?? 0));

/**
 * 相手の レベル（第2章：みんな ある程度 レベルが 上がっているので 強め）。
 * はじまりの大陸は 1つ目が Lv4、次から 3ずつ上がる。未来の大陸は Lv34から。まぼろしの迷宮は Lv40。
 * 洞くつの中では、勝つほど 少し強い相手が出る（+2まで）。ボスは +3、真の姿は +15。強さ★1つで +5
 */
export const LEVEL = { start: 4, step: 3, mirai: 34, ura: 40, boss: 3, wins: 2, true: 15, rank: 5 };
export function baseLevelOf(d: Dungeon): number {
  if (isUra(d)) return LEVEL.ura;
  const home = DUNGEONS.filter((x) => !x.land && !isUra(x));
  const i = home.indexOf(d);
  if (i >= 0) return LEVEL.start + LEVEL.step * i;
  const fut = DUNGEONS.filter((x) => x.land === "mirai");
  return LEVEL.mirai + LEVEL.step * Math.max(0, fut.indexOf(d));
}
/** マップに出す「おすすめ レベル」（ボスと同じくらい） */
export const recommendOf = (d: Dungeon, run: Run | undefined) => baseLevelOf(d) + LEVEL.boss + (isUra(d) ? 0 : LEVEL.rank * rankOf(d, run));
export function foeLevelOf(d: Dungeon, run: Run | undefined, boss: boolean, trueBoss = false): number {
  if (trueBoss) return baseLevelOf(d) + LEVEL.true;
  const rank = isUra(d) ? 0 : LEVEL.rank * rankOf(d, run);
  return baseLevelOf(d) + rank + (boss ? LEVEL.boss : Math.min(LEVEL.wins, Math.floor((run?.wins ?? 0) / 2)));
}
/** 手持ちの HPを 回復する（heal を わたさないと 満タン） */
export const healTeam = (dmg: Record<string, number> | undefined, heal?: number): Record<string, number> =>
  heal === undefined ? {} : Object.fromEntries(Object.entries(dmg ?? {}).map(([k, v]) => [k, Math.max(0, v - heal)] as const).filter(([, v]) => v > 0));

/** そのダンジョンに入れるか。1つ目と、前のボスをたおしたあと。一度入ったところは、ずっと入れる。うらは、ほかの10のメダルがそろったら */
export function isOpen(runs: Record<string, Run>, i: number): boolean {
  const d = DUNGEONS[i];
  const r = runs[d.id];
  const homeDone = DUNGEONS.filter(isHome).every((x) => runs[x.id]?.medal);
  if (isUra(d)) return homeDone;
  // 未来の大陸の1つ目は、はじまりの大陸の10のメダルがそろったら。あとは、前のボスをたおしたら
  const firstMirai = DUNGEONS.findIndex((x) => x.land === "mirai");
  if (i === firstMirai) return homeDone || !!r?.medal || !!r?.last;
  return i === 0 || !!runs[DUNGEONS[i - 1].id]?.medal || !!r?.medal || !!r?.last;
}

/** 次に出会うまでの歩数（8〜14歩） */
export const encounterSteps = (rng: () => number) => 8 + Math.floor(rng() * 7);

export type Dir = "up" | "down" | "left" | "right";
export type StepEvent = "move" | "wall" | "chest" | "key" | "spring" | "locked" | "unlock" | "boss" | "encounter" | "busy";
/** 1歩すすむ。壁・とびら・ボスでは止まる。ゆかを歩くと、ときどきモンスターに出会う */
export function step(run: Run, d: Dungeon, dir: Dir, myMax: number, rng: () => number): { run: Run; event: StepEvent; heal: number } {
  const cave = caveOf(d);
  const p = placeOf(run, d);
  const base = { ...run, at: p.at, key: p.key, door: p.door, opened: p.opened, wins: p.wins, fight: p.fight };
  if (p.fight) return { run: base, event: "busy", heal: 0 };
  const [dx, dy] = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] }[dir];
  const x = (p.at % cave.w) + dx;
  const y = Math.floor(p.at / cave.w) + dy;
  const to = y * cave.w + x;
  const tile = x < 0 || y < 0 || x >= cave.w || y >= cave.h ? "wall" : cave.tiles[to];
  const hp = run.hp ?? myMax;
  if (tile === "wall") return { run: base, event: "wall", heal: 0 };
  if (tile === "door" && !p.door) {
    if (!p.key) return { run: base, event: "locked", heal: 0 };
    return { run: { ...base, door: true }, event: "unlock", heal: 0 };
  }
  if (tile === "boss") return { run: { ...base, fight: "boss" }, event: "boss", heal: 0 };
  const moved = { ...base, at: to };
  if ((tile === "chest" || tile === "key") && !p.opened.includes(to)) {
    const opened = [...p.opened, to];
    if (tile === "key") return { run: { ...moved, opened, key: true }, event: "key", heal: 0 };
    const next = Math.min(myMax, hp + GAME.adventure.heal);
    return { run: { ...moved, opened, hp: next, teamDmg: healTeam(run.teamDmg, GAME.adventure.heal) }, event: "chest", heal: next - hp };
  }
  if (tile === "spring") return { run: { ...moved, hp: myMax, teamDmg: {} }, event: "spring", heal: myMax - hp };
  if (tile === "start") return { run: moved, event: "move", heal: 0 };
  // ゆか：歩数を数え、0になったら出会う
  const left = (run.next ?? 0) > 0 ? run.next! - 1 : encounterSteps(rng) - 1;
  if (left <= 0) return { run: { ...moved, fight: "enemy", next: encounterSteps(rng) }, event: "encounter", heal: 0 };
  return { run: { ...moved, next: left }, event: "move", heal: 0 };
}

/**
 * バトルのむずかしさ。勝ったバトルが多いほどむずかしく（4回目から同じ）。ボスはいちばんむずかしい。
 * ★2からは、はじめから「ふつう」、★3からは、ふつうのバトルも「むずかしい」
 */
export function fightSetting(d: Dungeon, run: Run): PracticeSetting {
  const p = placeOf(run, d);
  const rank = rankOf(d, run);
  if (p.fight === "boss") return floorSetting(d, FLOORS);
  const floor = Math.min(FLOORS - 1, p.wins + 1);
  if (rank >= 2) return { ...floorSetting(d, FLOORS), count: GAME.adventure.floorCount, floor };
  return floorSetting(d, rank >= 1 ? Math.max(3, floor) : floor);
}

export type FloorResult = { kind: "next" | "medal" | "fail" | "stay" | "true" | "truefail"; floor: number; hp: number | null; healed: number };

/** ボスの真の姿：メダルを取ったダンジョンで、いちばん強い★のボスと、多めの問題でたたかう */
export function trueSetting(d: Dungeon): PracticeSetting {
  return { ...floorSetting(d, FLOORS), count: GAME.adventure.trueCount };
}

/**
 * バトルが終わった時に、進み具合を決める。
 * 勝ち：その場所にもどり、HPは持ちこし。ボスに勝つとメダル、入口からやり直し（かぎ・たからばこももとどおり）。
 * HPが0：入口にもどる（見つけたかぎ・あけたたからばこはそのまま）。どちらでもない（とちゅうで終わった）：バトルが残る。
 */
export function afterFloor(run: Run, boss: boolean, end: "win" | "rest" | null, hpLeft: number, floor = 0, teamDmg?: Record<string, number>): { run: Run; result: FloorResult } {
  const r = afterFloor0(run, boss, end, hpLeft, floor);
  // 手持ちの ダメージ：勝った時・とちゅうは 持ちこし、入口に もどったら 満タン
  if (teamDmg && r.run.hp !== null) r.run = { ...r.run, teamDmg };
  else if (r.run.hp === null) r.run = { ...r.run, teamDmg: {} };
  return r;
}
function afterFloor0(run: Run, boss: boolean, end: "win" | "rest" | null, hpLeft: number, floor = 0): { run: Run; result: FloorResult } {
  if (end === "win" && boss) return { run: { ...newRun(run.id), medal: true, clears: run.clears + 1, clearedAt: run.clearedAt, best: run.best, last: run.last }, result: { kind: "medal", floor, hp: null, healed: 0 } };
  if (end === "win") return { run: { ...run, fight: null, hp: hpLeft, wins: (run.wins ?? 0) + 1 }, result: { kind: "next", floor, hp: hpLeft, healed: 0 } };
  if (end === "rest") return { run: { ...run, at: null, fight: null, hp: null }, result: { kind: "fail", floor, hp: null, healed: 0 } };
  return { run: { ...run, hp: hpLeft }, result: { kind: "stay", floor, hp: hpLeft, healed: 0 } };
}
