import { GAME } from "../config/game";

const MIN = 60_000;

/**
 * やりすぎ防止。答えた時こく（ミリ秒、古い順）から、続けて練習した時間を出す。
 * 間が「休けい」の長さ以上あいたら、そこで一区切り。
 * 続けた時間が上限をこえていたら、休けいが終わる時こくを返す。休まなくてよい時は null。
 */
export function restUntil(times: number[], now: number): number | null {
  const { playMin, breakMin } = GAME.rest;
  const last = times.at(-1);
  // 端末の時計がもどされた時は、止めない
  if (last === undefined || now < last || now - last >= breakMin * MIN) return null;
  let first = last;
  for (let i = times.length - 2; i >= 0 && first - times[i] < breakMin * MIN; i--) first = times[i];
  return last - first >= playMin * MIN ? last + breakMin * MIN : null;
}

/** お休みの わけ：break＝続けた休けい、night＝夜の お休みタイム、day＝1日の時間を使いきった */
export type RestWhy = "break" | "night" | "day";
export type Rest = { until: number; why: RestWhy };

/** 夜の お休みタイムなら、朝（6時）の時こくを返す */
export function nightUntil(now: Date): number | null {
  const { nightFrom, nightTo } = GAME.rest;
  const h = now.getHours();
  if (h < nightFrom && h >= nightTo) return null;
  const d = new Date(now);
  if (h >= nightFrom) d.setDate(d.getDate() + 1);
  d.setHours(nightTo, 0, 0, 0);
  return d.getTime();
}

/** きょう（0時から）練習した時間（ミリ秒）。答えと答えの間は、長くても3分までを数える。1問目は1分 */
export function playedToday(times: number[], now: Date): number {
  const start = new Date(now);
  start.setHours(0, 0, 0, 0);
  const xs = times.filter((t) => t >= start.getTime() && t <= now.getTime());
  if (!xs.length) return 0;
  let ms = MIN;
  for (let i = 1; i < xs.length; i++) ms += Math.min(xs[i] - xs[i - 1], GAME.rest.gapMaxMin * MIN);
  return ms;
}

/** いま お休みかどうか。夜 → 1日の時間 → 続けた休けい の順に見る */
export function restOf(times: number[], now: Date): Rest | null {
  const night = nightUntil(now);
  if (night) return { until: night, why: "night" };
  if (playedToday(times, now) >= GAME.rest.dayMaxMin * MIN) {
    const d = new Date(now);
    d.setDate(d.getDate() + 1);
    d.setHours(GAME.rest.nightTo, 0, 0, 0);
    return { until: d.getTime(), why: "day" };
  }
  const b = restUntil(times, now.getTime());
  return b ? { until: b, why: "break" } : null;
}
