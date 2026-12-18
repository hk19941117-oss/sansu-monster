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

/* ===== すごろく ===== */

/** マスの種類。スタート・バトル・かいふく（HP＋20）・いずみ（HPぜんぶ）・ジャンプ（2マスすすむ）・ボス */
export type Square = "start" | "battle" | "heal" | "spring" | "jump" | "boss";
export const SQUARES = 24;
export const GOAL = SQUARES - 1;
const CODE: Record<string, Square> = { S: "start", B: "battle", H: "heal", I: "spring", J: "jump", X: "boss" };
/** 盤の形。ダンジョンごとに3つの中から決まり、いつも同じ（子供が覚えられるように） */
const BOARDS = ["SBBHBJBBBHBBJBBIBBBHBBJX", "SBHBBJBBBHBBBJBIBBHBBBBX", "SBBJBBHBBBIBBJBBHBBBJBBX"];
export function boardOf(d: Dungeon): Square[] {
  return [...BOARDS[DUNGEONS.indexOf(d) % BOARDS.length]].map((c) => CODE[c]);
}

/** マスの場所から、問題のむずかしさを決める。後ろのマスほどむずかしい */
export function squareSetting(d: Dungeon, pos: number): PracticeSetting {
  const floor = pos >= GOAL ? FLOORS : pos < 6 ? 1 : pos < 12 ? 2 : pos < 18 ? 3 : 4;
  return { ...floorSetting(d, floor), floor: pos };
}

/** 冒険の進み具合。1つのダンジョンにつき1行。pos：今いるマス、fight：そのマスのバトルがまだ */
export type Run = { id: string; floor: number; pos?: number; fight?: boolean; hp: number | null; medal: boolean; clears: number; clearedAt: string | null; best: number; last: string | null };
export const newRun = (id: string): Run => ({ id, floor: 1, pos: 0, fight: false, hp: null, medal: false, clears: 0, clearedAt: null, best: 0, last: null });
/** 前の作り（5階まで）の記録も、すごろくのマスに読みかえる */
export function placeOf(run: Run): { pos: number; fight: boolean } {
  if (run.pos !== undefined) return { pos: run.pos, fight: !!run.fight };
  const pos = [0, 0, 6, 12, 18, GOAL][run.floor] ?? 0;
  return { pos, fight: pos > 0 };
}

/** そのダンジョンに入れるか。1つ目と、前のボスをたおしたあと。一度入ったところは、ずっと入れる */
export function isOpen(runs: Record<string, Run>, i: number): boolean {
  const d = DUNGEONS[i];
  const r = runs[d.id];
  return i === 0 || !!runs[DUNGEONS[i - 1].id]?.medal || !!r?.medal || (r ? placeOf(r).pos > 0 : false);
}

export type MoveEvent = { kind: "heal" | "spring"; hp: number; amount: number } | { kind: "jump"; to: number } | { kind: "battle" | "boss"; at: number };
/** サイコロの目だけ進む。ボスのマスでは、目が余っても止まる。止まったマスのできごとも決める */
export function move(run: Run, d: Dungeon, roll: number, myMax: number): { run: Run; path: number[]; events: MoveEvent[] } {
  const board = boardOf(d);
  let { pos } = placeOf(run);
  let hp = run.hp ?? myMax;
  const path: number[] = [];
  const events: MoveEvent[] = [];
  const go = (n: number) => {
    for (let k = 0; k < n && pos < GOAL; k++) path.push(++pos);
  };
  go(roll);
  let fight = false;
  for (;;) {
    const sq = board[pos];
    if (sq === "jump") {
      const from = pos;
      go(2);
      events.push({ kind: "jump", to: pos });
      if (pos === from) break;
      continue;
    }
    if (sq === "heal" || sq === "spring") {
      const next = sq === "heal" ? Math.min(myMax, hp + GAME.adventure.heal) : myMax;
      events.push({ kind: sq, hp: next, amount: next - hp });
      hp = next;
    }
    if (sq === "battle" || sq === "boss") {
      fight = true;
      events.push({ kind: sq, at: pos });
    }
    break;
  }
  return { run: { ...run, pos, fight, hp }, path, events };
}

export type FloorResult = { kind: "next" | "medal" | "fail" | "stay"; floor: number; hp: number | null; healed: number };

/**
 * マスのバトルが終わった時に、進み具合を決める。floor はマスの番号。
 * 勝ち：そのマスに残り、HPは持ちこし。ボスに勝つとメダル、スタートにもどる。
 * HPが0：スタートからやり直し。どちらでもない（とちゅうで終わった）：同じマスのバトルが残る。
 */
export function afterFloor(run: Run, floor: number, end: "win" | "rest" | null, hpLeft: number, myMax: number): { run: Run; result: FloorResult } {
  void myMax;
  if (end === "win" && floor >= GOAL)
    return { run: { ...run, floor: 1, pos: 0, fight: false, hp: null, medal: true, clears: run.clears + 1, best: GOAL }, result: { kind: "medal", floor, hp: null, healed: 0 } };
  if (end === "win") return { run: { ...run, pos: floor, fight: false, hp: hpLeft, best: Math.max(run.best, floor) }, result: { kind: "next", floor, hp: hpLeft, healed: 0 } };
  if (end === "rest") return { run: { ...run, floor: 1, pos: 0, fight: false, hp: null }, result: { kind: "fail", floor, hp: null, healed: 0 } };
  return { run: { ...run, pos: floor, fight: true, hp: hpLeft }, result: { kind: "stay", floor, hp: hpLeft, healed: 0 } };
}
