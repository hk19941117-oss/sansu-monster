import { factsOf, type Rec as EvoRec } from "./evolve";
import { UNITS } from "./units";

/** 学び方のグラフ（横棒6本）。合計点や順位は出さない */
export type TrendKey = "seikaku" | "sura" | "kokufuku" | "keizoku" | "tayou" | "hint";
export type TrendBar = {
  key: TrendKey;
  label: string;
  /** 0〜1。量が足りない時は null（棒を描かない） */
  value: number | null;
  num: number;
  den: number;
  /** 「50問のうち41問」のように、元の数を添える */
  text: string;
  /** 押すと見える、実際の問題と日付 */
  examples: { day: string; text: string }[];
};
export type Rec = EvoRec & { elapsedMs: number | null; skill: string };

const NEED = { seikaku: 20, sura: 10, kokufuku: 3, keizoku: 2, tayou: 20, hint: 5 };
const daysBetween = (a: string, b: string) => Math.round((Date.parse(`${b}T12:00:00`) - Date.parse(`${a}T12:00:00`)) / 86400000) + 1;
const full = (r: Rec) => UNITS[r.unit].full(r.question);

export function trendOf(recs: Rec[], today: string): TrendBar[] {
  const all = [...recs].sort((a, b) => (a.at < b.at ? -1 : 1));
  const xs = all.filter((a) => !a.again);
  const f = factsOf(all);
  const ex = (ys: Rec[]) => ys.slice(-5).reverse().map((a) => ({ day: a.day, text: full(a) }));
  const item = (a: Rec) => UNITS[a.unit].itemOf(a.question);

  // すらすら：時間を計る問題で、3回以上解いた問題のうち、正解のまま時間が短くなったもの
  const timed = new Map<string, Rec[]>();
  for (const a of xs) if (a.elapsedMs !== null && a.outcome === "first") timed.set(item(a), [...(timed.get(item(a)) ?? []), a]);
  const seen = [...timed.values()].filter((ys) => ys.length >= 3);
  const faster = seen.filter((ys) => ys.at(-1)!.elapsedMs! < ys[0].elapsedMs! * 0.85);

  // できるようになった：まちがえた日より後の日に、自分の力で解けた問題
  const missed = new Map<string, Rec>();
  for (const a of xs) if (a.outcome !== "first" && !missed.has(item(a))) missed.set(item(a), a);
  const later = all.filter((a) => a.selfSolvedLater);

  const days = [...new Set(all.map((a) => a.day))].sort();
  const span = days.length ? daysBetween(days[0], today) : 0;
  const kinds = f.kinds.filter((k) => k.n >= 5);
  const hinted = all.filter((a) => a.hintSteps > 0);

  const bar = (key: TrendKey, label: string, num: number, den: number, enough: boolean, text: string, examples: TrendBar["examples"]): TrendBar => ({
    key, label, num, den, text, examples, value: enough && den > 0 ? Math.min(1, num / den) : null,
  });
  return [
    bar("seikaku", "自分の力で{正|せい}かい", f.firstRight, f.questions, f.questions >= NEED.seikaku, `${f.questions}{問|もん}のうち${f.firstRight}{問|もん}`, ex(xs.filter((a) => a.outcome === "first"))),
    bar("sura", "すらすらとけた", faster.length, seen.length, seen.length >= NEED.sura, `${seen.length}{問|もん}のうち${faster.length}{問|もん}`, faster.slice(-5).map((ys) => ({ day: ys.at(-1)!.day, text: full(ys.at(-1)!) }))),
    bar("kokufuku", "できるようになった", f.laterSolvedItems, f.missedItems, missed.size >= NEED.kokufuku, `まちがえた${f.missedItems}{問|もん}のうち${f.laterSolvedItems}{問|もん}`, ex(later)),
    bar("keizoku", "取り組んだ日", days.length, span, span >= NEED.keizoku, `${span}日のうち${days.length}日`, days.slice(-5).reverse().map((d) => ({ day: d, text: `${all.filter((a) => a.day === d).length}{問|もん}` }))),
    bar("tayou", "いろいろな{問題|もんだい}", Math.min(kinds.length, 6), 6, f.questions >= NEED.tayou, `${kinds.length}しゅるい`, kinds.slice(0, 5).map((k) => ({ day: "", text: `${UNITS[k.unit].name}（${["", "やさしい", "ふつう", "むずかしい"][k.level]}）${k.n}{問|もん}` }))),
    bar("hint", "ヒントを{生|い}かした", f.hintSolved, f.hintUsed, f.hintUsed >= NEED.hint, `ヒントを見た${f.hintUsed}{問|もん}のうち${f.hintSolved}{問|もん}`, ex(hinted.filter((a) => a.outcome === "hint"))),
  ];
}

/** 前の育成と比べて「上がった」と伝えてよいか。偶然のぶれより大きい時だけ */
export const clearlyUp = (now: TrendBar, before: TrendBar | undefined) =>
  !!before && now.value !== null && before.value !== null && now.den >= 50 && before.den >= 50 && (now.value - before.value) * 100 >= 16;
