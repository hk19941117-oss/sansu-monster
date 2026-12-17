import type { Question } from "../types";

export const key = (q: Question) => `${q.unit}:${q.a}:${q.b}:${q.blank ?? ""}:${q.conv ?? ""}`;

export function shuffle<T>(xs: T[], rng: () => number): T[] {
  const r = [...xs];
  for (let i = r.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [r[i], r[j]] = [r[j], r[i]];
  }
  return r;
}

/** 全部を1周してから次の周に入る。同じ問題は続けて出さない */
export function rounds(all: Question[], count: number, rng: () => number): Question[] {
  if (all.length === 0) throw new Error("出題できる問題がありません");
  const out: Question[] = [];
  while (out.length < count) {
    const round = shuffle(all, rng);
    const last = out.at(-1);
    if (last && round.length > 1 && key(round[0]) === key(last)) round.push(round.shift()!);
    out.push(...round);
  }
  return out.slice(0, count);
}

export const range = (from: number, to: number) => Array.from({ length: to - from + 1 }, (_, i) => from + i);
