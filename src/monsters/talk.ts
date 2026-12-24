import type { Stage } from "../engine/progress";
import type { SpeciesId } from "./catalog";

/** メニュー画面で、モンスターがしゃべる言葉。ここを書きかえれば、言葉だけ変えられる */
export const TALK = {
  // その時のようすに合う、最初の一言
  open: ["つづきを、{}いっしょにやろう！", "{待|ま}ってたよ！{}つづきをやろう！"],
  start: ["がんばろう！", "今日も、{}いっしょにやろう！", "何から{}はじめる？"],
  played: ["いい{調子|ちょうし}！", "さっきは、{}がんばったね！", "{次|つぎ}は、{}何をやってみる？"],
  // さわると出てくる言葉
  always: [
    "ヒントを見るのも、{}いい作せんだよ！",
    "まちがえても、{}だいじょうぶ！",
    "ゆっくり{}考えていいよ。",
    "5{問|もん}だけでも、{}いいよ！",
    "自分に合う{}むずかしさを、{}えらんでみて！",
  ],
  rest: "ちょっと休むのも、{}だいじだよ。",
  /** 仲良し度で増える言葉。[必要なレベル, 言葉] */
  bond: [
    [2, "いっしょにいると、{}たのしいな！"],
    [3, "きみの{}考えるところ、{}見てるよ！"],
    [4, "きみといると、{}元気が出るよ！"],
    [5, "なでてくれて、{}ありがとう！"],
    [6, "きみは、ぼくの{}だいじな{}なかまだよ！"],
    [8, "ずっと、{}いっしょに{}がんばろうね！"],
    [10, "きみと出会えて、{}よかった！"],
  ] as [number, string][],
  own: { hidamo: "もえてきた！", shizumo: "おちついて{}いこう。", mebumo: "ぐんぐん{}のびるよ！" } satisfies Record<SpeciesId, string>,
  egg: ["がんばろう！", "早く{}会いたいな！", "中で{}{待|ま}ってるよ！"],
  eggPlayed: ["いい{調子|ちょうし}！", "もうすぐ{}会えるよ！"],
  ready: ["出るよ、{}出るよ！"],
  grow: ["からだが、{}むずむずする…！", "なんだか、{}力がわいてきた！"],
  // やりすぎ防止の休けい中
  sleep: ["ふぁ〜あ…{}おやすみなさい。", "また{}あした{}あそぼうね。", "むにゃむにゃ…"],
  resting: ["たくさん{}考えたね。{}ひと{休|やす}みしよう！", "{遠|とお}くを見て、{}目を{休|やす}めよう。", "ぐーっと、{}{体|からだ}をのばそう！", "お水を{}のんでこよう！"],
  eggResting: ["ひと{休|やす}みしよう！", "ぼくも、{}ちょっと{休|やす}むね。"],
};

const shuffle = (xs: string[], rng: () => number) => xs.map((x) => [rng(), x] as const).sort((a, b) => a[0] - b[0]).map(([, x]) => x);

/** しゃべる順。1つ目は今のようすに合う言葉、2つ目からは、さわるたびに順に出す */
export function linesOf(p: { species: SpeciesId; stage: Stage; ready: boolean; open: boolean; playedToday: boolean; resting?: boolean; sleep?: boolean; grow?: boolean; bond?: number }, rng: () => number = Math.random): string[] {
  if (p.ready) return TALK.ready;
  if (p.grow) return TALK.grow;
  if (p.sleep && p.stage !== "egg") return TALK.sleep;
  if (p.resting) return p.stage === "egg" ? TALK.eggResting : TALK.resting;
  const now = p.open ? TALK.open : p.stage === "egg" ? (p.playedToday ? TALK.eggPlayed : TALK.egg) : p.playedToday ? TALK.played : TALK.start;
  const [first, ...others] = shuffle(now, rng);
  if (p.stage === "egg") return [first, ...others];
  return [first, ...shuffle([...others, ...TALK.always, ...TALK.bond.filter(([lv]) => (p.bond ?? 1) >= lv).map(([, t]) => t), TALK.own[p.species], ...(p.playedToday ? [TALK.rest] : [])], rng)];
}
