import type { PracticeSetting, Question, UnitId, UnitModule } from "../types";
import { range, shuffle } from "./pick";

/** ほかの練習をまぜて出す。1問ずつの中身は、元の単元がそのまま受け持つ */
export function makeMix(units: UnitModule[], id: "mix" | "mirai" = "mix", name = "まぜこぜ", grade = 3): UnitModule {
  const by = (q: Question) => units.find((u) => u.id === q.unit)!;
  const settingOf = (id: UnitId, s: PracticeSetting): PracticeSetting =>
    id === "kuku" ? { ...s, unit: id, level: s.level === 1 ? 2 : 3, dans: s.level === 1 ? [2, 3, 4, 5] : [] } : { ...s, unit: id, dans: [] };
  return {
    id,
    grade,
    name,
    xpKind: "fact",
    levels: ["どれも{}やさしい", "どれも{}ふつう", "どれも{}むずかしい"],
    dans: false,
    topics: units.map((u) => u.name),
    timed: (q) => by(q).timed(q),
    skillOf: (q) => by(q).skillOf(q),
    itemOf: (q) => by(q).itemOf(q),
    parts: (q) => by(q).parts(q),
    full: (q) => by(q).full(q),
    answer: (q) => by(q).answer(q),
    hints: (q) => by(q).hints(q),
    explain: (q) => by(q).explain(q),
    bridge: (q) => by(q).bridge?.(q) ?? null,
    detail: (q) => (by(q).detail ?? by(q).explain)(q),
    generate: (s, rng) => {
      const use = s.dans.length ? s.dans.map((n) => units[n - 1]).filter(Boolean) : units;
      const stock = new Map(use.map((u) => [u.id, u.generate(settingOf(u.id, s), rng)]));
      const out: Question[] = [];
      // 選んだ練習を1回ずつ出してから、次の回に入る
      while (out.length < s.count) {
        const round = shuffle(use, rng);
        if (round.length > 1 && round[0].id === out.at(-1)?.unit) round.push(round.shift()!);
        for (const u of round) out.push(stock.get(u.id)!.shift()!);
      }
      return range(0, s.count - 1).map((i) => out[i]);
    },
  };
}
