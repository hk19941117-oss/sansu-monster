import type { Branch, Facts, Judgement } from "../engine/evolve";
import { UNITS } from "../engine/units";
import { plain } from "../ui/bits";

/** 学び方の、児童向けの言い方。どれが上ということはない */
export const WAYS: Record<Branch, { name: string; how: string; try: string }> = {
  sera: { name: "たしかめる学び方", how: "1{問|もん}ずつ、{}たしかめながら、{}ていねいにとく", try: "1{問|もん}ずつ、{}たしかめながら{}といてみる" },
  garu: { name: "もどる学び方", how: "まちがえたら、{}自分から{}もう一度考える", try: "まちがえた時に、{}自分から{}もう一度考えてみる" },
  ruka: { name: "ためす学び方", how: "いろいろな{練習|れんしゅう}や{}ヒントを使って、{}ためしてみる", try: "いろいろな{練習|れんしゅう}をしたり、{}ヒントを使ったりしてみる" },
};

/** その学び方の姿になった理由。数はすべて判定に使った記録から取る */
export function reasonOf(b: Branch, f: Facts, j: Judgement): string[] {
  const w = j.rules;
  if (b === "sera") {
    const rate = f.questions ? f.firstRight / f.questions : 0;
    const r1 = f.firstHalf.n ? f.firstHalf.right / f.firstHalf.n : 0;
    const r2 = f.secondHalf.n ? f.secondHalf.right / f.secondHalf.n : 0;
    const byRate = ((rate - w.sera.rate0) / (1 - w.sera.rate0)) * w.sera.rateTop;
    const byGain = (((r2 - r1) * 100 - w.sera.gain0) / (w.sera.gain100 - w.sera.gain0)) * 100;
    return byGain > byRate
      ? [`はじめの${f.firstHalf.n}{問|もん}では、さいしょから正かいしたのが${f.firstHalf.right}{問|もん}。あとの${f.secondHalf.n}{問|もん}では${f.secondHalf.right}{問|もん}にふえたよ。`]
      : [`${f.questions}{問|もん}のうち${f.firstRight}{問|もん}を、さいしょから自分の力で正かいしたよ。`];
  }
  if (b === "garu") {
    const xs = [`まちがえた${f.misses}{問|もん}のうち${f.backAfterMiss}{問|もん}で、自分からもう一度考えたり、ヒントを見たりしたよ。`];
    if (f.laterSolvedItems > 0) xs.push(`まちがえた{問題|もんだい}のうち${f.laterSolvedItems}{問|もん}は、{次|つぎ}の日より後に、自分の力でとけたよ。`);
    return xs;
  }
  const kinds = f.kinds.filter((k) => k.n >= w.ruka.each);
  const names = [...new Set(kinds.map((k) => plain(UNITS[k.unit].name)))];
  const xs = [`${names.slice(0, 4).join("、")}${names.length > 4 ? "など" : ""}、${kinds.length}しゅるいの{練習|れんしゅう}に${w.ruka.each}{問|もん}ずつ{以上|いじょう}取り組んだよ。`];
  if (f.hintUsed >= w.ruka.minHints) xs.push(`ヒントを見た${f.hintUsed}{問|もん}のうち${f.hintSolved}{問|もん}で、正かいまでたどりついたよ。`);
  return xs;
}

/** ほかの学び方を、必ず1つ伝える。点が2番目のものを選ぶ */
export function otherOf(b: Branch, j: Judgement): Branch {
  const rest = (["sera", "garu", "ruka"] as Branch[]).filter((x) => x !== b);
  return rest.sort((x, y) => (j.scores[y] ?? -1) - (j.scores[x] ?? -1))[0];
}
