/**
 * ギルドの依頼（お題）。毎日3つと、毎週1つ。
 * お題は「学び方」の行動：自分の力で正解する・まちがえたあと自分で考えなおす・ヒントを生かす・いろいろな単元にちょうせんする など。
 * 進み具合は、その日（その週）の解答の記録から決まる。もらったかどうか だけを保存する。
 */
import type { Outcome, UnitId } from "./types";

export type QRec = { day: string; unit: UnitId; outcome: Outcome; again?: boolean; selfSolvedLater?: boolean };
export type Quest = { id: string; name: string; target: number; count: (xs: QRec[]) => number; mirai?: boolean };

const FUTURE = new Set<UnitId>(["kake2", "waru10", "shokake", "showari", "bunsu", "oki", "menseki", "jikan", "shotashi", "mirai"]);
const self = (xs: QRec[]) => xs.filter((a) => a.outcome === "first" && !a.again).length;
const back = (xs: QRec[]) => xs.filter((a) => a.outcome === "retry" && !a.again).length;
const hint = (xs: QRec[]) => xs.filter((a) => a.outcome === "hint").length;
const units = (xs: QRec[]) => new Set(xs.map((a) => a.unit)).size;

/** いつも出る1つ目 */
const DAILY_FIRST: Quest = { id: "self", name: "{自分|じぶん}の{力|ちから}で 10{問|もん} {正解|せいかい}する", target: 10, count: self };
const DAILY_POOL: Quest[] = [
  { id: "back", name: "まちがえたあと、{自分|じぶん}で{考|かんが}えなおして {正解|せいかい}する（2{回|かい}）", target: 2, count: back },
  { id: "hint", name: "ヒントを{使|つか}って {正解|せいかい}する（2{回|かい}）", target: 2, count: hint },
  { id: "units", name: "2つの{単元|たんげん}に ちょうせんする", target: 2, count: units },
  { id: "later", name: "{前|まえ}に まちがえた{問題|もんだい}を、{自分|じぶん}の{力|ちから}で {正解|せいかい}する", target: 1, count: (xs) => xs.filter((a) => a.selfSolvedLater).length },
  { id: "explain", name: "{解説|かいせつ}を{読|よ}んで、もう{一度|いちど}{出|で}た{問題|もんだい}に {正解|せいかい}する", target: 1, count: (xs) => xs.filter((a) => a.again && a.outcome !== "explained").length },
  { id: "future", name: "{未来|みらい}の{大陸|たいりく}の{問題|もんだい}に 3{問|もん} {正解|せいかい}する", target: 3, count: (xs) => xs.filter((a) => FUTURE.has(a.unit) && (a.outcome === "first" || a.outcome === "retry")).length, mirai: true },
];
const WEEKLY: Quest[] = [
  { id: "days3", name: "{今週|こんしゅう} 3{日|にち} ちょうせんする", target: 3, count: (xs) => new Set(xs.map((a) => a.day)).size },
  { id: "self60", name: "{今週|こんしゅう} {自分|じぶん}の{力|ちから}で 60{問|もん} {正解|せいかい}する", target: 60, count: self },
  { id: "back8", name: "{今週|こんしゅう} まちがえたあと、{自分|じぶん}で{考|かんが}えなおして {正解|せいかい}する（8{回|かい}）", target: 8, count: back },
  { id: "units5", name: "{今週|こんしゅう} 5つの{単元|たんげん}に ちょうせんする", target: 5, count: units },
];

export const GOLD = { daily: 10, allDaily: 10, weekly: 50 };

/** 日づけの文字（2026-12-24）から、くり返し同じ数を作る */
function hash(s: string): number {
  let h = 2166136261;
  for (const ch of s) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  return h >>> 0;
}

/** その日の依頼（3つ）。未来の大陸が開いていない時は、未来の依頼は出さない */
export function dailyQuests(day: string, mirai: boolean): Quest[] {
  const pool = DAILY_POOL.filter((q) => mirai || !q.mirai);
  const h = hash(day);
  const a = h % pool.length;
  let b = (h >>> 8) % (pool.length - 1);
  if (b >= a) b++;
  return [DAILY_FIRST, pool[a], pool[b]];
}

/** 週の はじめ（月曜日）の日づけ。day は "YYYY-MM-DD" */
export function weekOf(day: string): string {
  const [y, m, d] = day.split("-").map(Number);
  const t = new Date(Date.UTC(y, m - 1, d));
  t.setUTCDate(t.getUTCDate() - ((t.getUTCDay() + 6) % 7));
  return t.toISOString().slice(0, 10);
}
export const weeklyQuest = (week: string): Quest => WEEKLY[hash(`w${week}`) % WEEKLY.length];

export type QuestState = { key: string; quest: Quest; got: number; done: boolean; claimed: boolean; gold: number };
export function questBoard(day: string, recs: QRec[], claimed: string[], mirai: boolean): { daily: QuestState[]; allKey: string; allDone: boolean; allClaimed: boolean; weekly: QuestState } {
  const today = recs.filter((a) => a.day === day);
  const week = weekOf(day);
  const thisWeek = recs.filter((a) => weekOf(a.day) === week);
  const state = (key: string, q: Quest, xs: QRec[], gold: number): QuestState => {
    const got = Math.min(q.target, q.count(xs));
    return { key, quest: q, got, done: got >= q.target, claimed: claimed.includes(key), gold };
  };
  const daily = dailyQuests(day, mirai).map((q) => state(`${day}|${q.id}`, q, today, GOLD.daily));
  const wq = weeklyQuest(week);
  return {
    daily,
    allKey: `${day}|all`,
    allDone: daily.every((q) => q.done),
    allClaimed: claimed.includes(`${day}|all`),
    weekly: state(`W${week}|${wq.id}`, wq, thisWeek, GOLD.weekly),
  };
}
/** 毎週の依頼を たっせいした回数（そうびの材料） */
export const weekliesOf = (claimed: string[]) => claimed.filter((k) => k.startsWith("W")).length;
