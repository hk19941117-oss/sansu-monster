// 経験値・成長の目安値。プログラムを変えずに、ここだけで調整する。
export const GAME = {
  xp: {
    // [正解までたどり着いた, 正解と解説を確認した]
    fact: [10, 5],
    division: [15, 8],
    written: [20, 10],
  },
  /** 同じ問題で経験値が入る回数（1日） */
  sameSkillPerDay: 3,
  /** これより短い時間の誤答が続いた時は、考えるように声をかける */
  rushMs: 800,
  rushCount: 3,
  /** 卵がかえるまでの経験値 */
  hatchXp: 50,
  /** 次のレベルに必要な経験値 */
  needForNext: (level: number) => 50 + 5 * (level - 1),
  /** 成長期への進化：レベル。日数の条件はなし（1日でもよい） */
  growthLevel: 10,
  growthDays: 1,
  /** 伝説のすがた：成長期のあと、レベル20で、ほかの2つの学び方の点が どちらも40点以上 */
  legend: { level: 20, score: 40 },
  /** 学び方の点の出し方（提案書 5章）。0〜100点 */
  ways: {
    /** 精密：初回自力正答率 60%で0点、100%で上限の80点。前半から後半への伸び 5ポイントで0点、25ポイントで100点 */
    sera: { rate0: 0.6, rateTop: 80, gain0: 5, gain100: 25 },
    /** 克服：自分からもどった誤答の割合を7割、後日に自力正解できた割合を3割。誤答がこれより少ない時は計算しない */
    garu: { back: 0.7, later: 0.3, minMiss: 3 },
    /** 探究：5問以上解いた「単元×むずかしさ」の数（1つで0点、6つで満点）を6割、ヒントの後に正解できた割合を4割。ヒントが5回未満なら割合は外す */
    ruka: { each: 5, kinds0: 1, kinds100: 6, kinds: 0.6, hints: 0.4, minHints: 5 },
    /** 1位と2位の差がこれ未満なら、児童が2つから選ぶ */
    close: 5,
    /** どれもこれ未満なら、児童が3つから選ぶ */
    low: 40,
  },
  /**
   * 冒険のバトル（ターン制・手持ち3体）。turns：同じレベルで たおすのに いる正解の数。atkStep：レベル1つで こうげきが ふえる わりあい。
   * foeHit：相手の こうげき（同じレベルの モンスターの さいだいHPの わりあい）。レベルの差で gapMin〜gapMax 倍に かわる（相手のレベル÷こちらのレベル）。miss：まちがえた時の 相手の こうげきの倍率。angry：ボスが おこった時。
   * strong・weak：相性の倍率。count：用意しておく問題の数（たおせなければ、相手は にげる）
   * turnSec：1ターンの時間（秒）。この時間に 正解した数だけ こうげきでき、ターンの おわりに 相手が 1回 こうげきしてくる。単元の pace を かける
   * （turns・bossTurns は、同じレベルで たおすのに いる 正解の数）
   */
  team: { turns: 10, bossTurns: 30, trueTurns: 40, atkStep: 0.1, foeHit: 1 / 10, gapMin: 0.5, gapMax: 3, miss: 2, angry: 1.5, strong: 1.5, weak: 0.7, count: 24, bossCount: 48, trueCount: 60, size: 3, turnSec: 10, mixPace: 1.3, combo: 0.1, gauge: 12 },
  battle: {
    /** 1回のダメージ */
    hit: 10,
    baseHp: 50,
    hpPerLevel: 5,
    /** 解説を見た問題を、何問あとにもう一度出すか */
    againAfter: 3,
  },
  /** 1問の制限時間（秒）。むずかしさ（1〜3）ごとの長さに、練習ごとの倍率をかける。時間切れはHPが減って次の問題へ */
  time: {
    base: { 1: 15, 2: 10, 3: 8 } as Record<number, number>,
    pace: { kuku: 1, gyaku: 1, nanju: 1.2, tashizan: 1.3, hikizan: 1.3, warizan: 1.3, amari: 1.6, tani: 1.6, tokei: 1.8, mix: 1, kake2: 1.8, waru10: 1.5, shokake: 1.6, showari: 1.6, bunsu: 1.5, oki: 1.5, menseki: 1.6, jikan: 1.8, shotashi: 1.6, mirai: 1.6 } as Record<string, number>,
  },
  /** 冒険：1〜5階のむずかしさ、問題の数、次の階へ進む時に回復するHP、ボスにまぜる苦手な問題の数 */
  adventure: { levels: [1, 1, 2, 2, 3], floorCount: 5, bossCount: 15, heal: 20, bossWeak: 5, trueCount: 20 },
  /** 無限タワー：はじめの制限時間（秒）、1階ごとに短くする秒、いちばん短い秒、用意しておく問題の数 */
  /** バトルに勝った時、相手が仲間になりたがる確率（まだ仲間でない時だけ）。ボスは少し高い */
  friend: { chance: 0.12, boss: 0.34, evolveXp: 300 },
  /** きょうのたまごが かえるのに いる、その日の正解の数 */
  dailyEgg: 10,
  /** ボスをたおしたあとの強さ（★）。rank は 0 から。2周目からは、制限時間が短く、受けるダメージが大きい */
  rank: { max: 4, timeStep: 0.1, minTime: 0.6, powerStep: 0.5, maxPower: 2 },
  tower: { startSec: 12, perFloorSec: 0.2, minSec: 4, length: 400 },
  /**
   * しゅぎょう（練習モード）のごほうび。per：力が1つ上がるのに いる正解の数。max：力のいちばん上のレベル。
   * waza：わざをおぼえる・強くなる正解の数。wazaPower：わざのダメージの倍率。
   * atkStep：こうげき1つで、あたえるダメージが何倍ふえるか。defStep：まもり1つで、受けるダメージが何倍へるか。hpStep：たいりょく1つでふえるHP。
   * gauge：わざゲージが満タンになる正解の数（自分で ボタンを おして、次の正解で わざが出る）。basic：まだ おぼえていない単元で出る「ひっさつ たいあたり」の倍率
   */
  train: { per: 25, max: 10, waza: [20, 60, 120], wazaPower: [3, 4, 5], atkStep: 0.05, defStep: 0.04, hpStep: 3, gauge: 6, basic: 2 },
  /** 苦手克服で、1回に出す問題の数（多くても） */
  weakMax: 10,
  /** 仲良し度：答えている時間だけを数える。1日の上限（分）と、レベルごとに必要な合計（分） */
  bond: { perDayMin: 20, oldPerQuestionSec: 8, levels: [0, 10, 30, 60, 100, 150, 210, 280, 360, 450] },
  /** やりすぎ防止：続けてこの分数練習したら、この分数休む */
  /** やりすぎ防止：続けて20分で5分休む。夜9時〜朝6時は お休みタイム。1日 2時間まで（答えと答えの間は3分までを数える） */
  rest: { playMin: 20, breakMin: 5, nightFrom: 21, nightTo: 6, dayMaxMin: 120, gapMaxMin: 3 },
  questionCounts: [5, 10, 20, 30, 50],
  /** 新年の あいさつ：1月1日から 何日まで 出すか、お年玉の ゴールド */
  newYear: {
    days: 7,
    gold: 100,
    /** 先生からの メッセージ（年ごと。ない年は 出さない） */
    teacher: {
      2027: { text: "3{年生|ねんせい}も {残|のこ}り3ヶ{月|げつ}！{楽|たの}しく {笑|わら}って 4{年生|ねんせい}を {迎|むか}えましょう！", from: "3{年生|ねんせい}{担任|たんにん}{一同|いちどう}より" },
    } as Record<number, { text: string; from: string }>,
  },
} as const;
