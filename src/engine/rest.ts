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
