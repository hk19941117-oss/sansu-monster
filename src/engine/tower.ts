import { GAME } from "../config/game";
import type { Level, Question, UnitId } from "./types";
import { UNITS } from "./units";

/**
 * 無限タワー。1問正解で1階のぼる。上の階ほど、まざる練習が増え、むずかしく、制限時間が短くなる。
 * まちがい・時間切れは、HPが減って次の問題へ。HPがなくなったら終わり。
 */
const TIERS: { from: number; units: UnitId[]; level: Level }[] = [
  { from: 1, units: ["kuku"], level: 1 },
  { from: 11, units: ["kuku", "gyaku"], level: 2 },
  { from: 21, units: ["kuku", "gyaku", "warizan", "nanju"], level: 2 },
  { from: 31, units: ["kuku", "warizan", "amari", "nanju", "tashizan", "hikizan"], level: 2 },
  { from: 41, units: ["kuku", "gyaku", "warizan", "amari", "nanju", "tashizan", "hikizan", "tani", "tokei"], level: 3 },
];
export const tierOf = (floor: number) => [...TIERS].reverse().find((t) => floor >= t.from)!;

/** その階の問題を1つ作る */
export function towerQuestion(floor: number, rng: () => number): Question {
  const t = tierOf(floor);
  const unit = t.units[Math.floor(rng() * t.units.length)];
  // 九九：はじめは2〜5の段、次に6〜9の段、上は九九ぜんぶ
  const setting =
    unit === "kuku"
      ? floor <= 5
        ? { unit, level: 2 as Level, dans: [2, 3, 4, 5], count: 1 }
        : floor <= 10
          ? { unit, level: 2 as Level, dans: [6, 7, 8, 9], count: 1 }
          : { unit, level: 3 as Level, dans: [], count: 1 }
      : { unit, level: t.level, dans: [], count: 1 };
  return UNITS[unit].generate(setting, rng)[0];
}
export const towerQuestions = (rng: () => number, n: number = GAME.tower.length) => Array.from({ length: n }, (_, i) => towerQuestion(i + 1, rng));

/** その階の制限時間（ミリ秒）。練習ごとの倍率もかける */
export const towerLimitMs = (floor: number, unit: UnitId) => {
  const { startSec, perFloorSec, minSec } = GAME.tower;
  return Math.max(minSec, startSec - (floor - 1) * perFloorSec) * (GAME.time.pace[unit] ?? 1) * 1000;
};
