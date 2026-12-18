import { GAME } from "../config/game";
import type { ElementId } from "../monsters/elements";
import type { Level, PracticeSetting, UnitId } from "./types";

/** 冒険のダンジョン。練習ごとに1つ。5階がボス */
export type Dungeon = { id: string; unit: UnitId; name: string; element: ElementId | null; boss: string };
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
];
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

/** 冒険の進み具合。1つのダンジョンにつき1行 */
export type Run = { id: string; floor: number; hp: number | null; medal: boolean; clears: number; clearedAt: string | null; best: number; last: string | null };
export const newRun = (id: string): Run => ({ id, floor: 1, hp: null, medal: false, clears: 0, clearedAt: null, best: 0, last: null });

/** そのダンジョンに入れるか。1つ目と、前のボスをたおしたあと。一度入ったところは、ずっと入れる */
export function isOpen(runs: Record<string, Run>, i: number): boolean {
  const d = DUNGEONS[i];
  const r = runs[d.id];
  return i === 0 || !!runs[DUNGEONS[i - 1].id]?.medal || !!r?.medal || (r?.floor ?? 1) > 1;
}

export type FloorResult = { kind: "next" | "medal" | "fail" | "stay"; floor: number; hp: number | null; healed: number };

/**
 * 1つの階が終わった時に、進み具合を決める。
 * 勝ち：次の階へ（HPは少し回復して持ちこし）。ボスに勝つとメダル、1階にもどる。
 * HPが0：1階からやり直し。どちらでもない（とちゅうで終わった）：同じ階のまま。
 */
export function afterFloor(run: Run, floor: number, end: "win" | "rest" | null, hpLeft: number, myMax: number): { run: Run; result: FloorResult } {
  if (end === "win" && floor >= FLOORS)
    return { run: { ...run, floor: 1, hp: null, medal: true, clears: run.clears + 1, best: FLOORS }, result: { kind: "medal", floor, hp: null, healed: 0 } };
  if (end === "win") {
    const hp = Math.min(myMax, hpLeft + GAME.adventure.heal);
    return { run: { ...run, floor: floor + 1, hp, best: Math.max(run.best, floor) }, result: { kind: "next", floor, hp, healed: hp - hpLeft } };
  }
  if (end === "rest") return { run: { ...run, floor: 1, hp: null }, result: { kind: "fail", floor, hp: null, healed: 0 } };
  return { run: { ...run, hp: hpLeft }, result: { kind: "stay", floor, hp: hpLeft, healed: 0 } };
}
