/**
 * しゅぎょう（練習）で出す、3年の単元の「くわしい解説」。
 * 未来の大陸と同じく「前に習ったこと → 考え方 → たしかめ → この先」の順に書く。
 * 「この先」では、未来の大陸のどの問題で、同じ考え方を使うかを伝える（今の学習が、どこにつながるか）。
 * 図（点・筆算・時計）は、もとの解説のものをそのまま使う。
 */
import type { Hint, Question, Tape, UnitId, UnitModule } from "../types";
import { docWith } from "./explain";
import { amari } from "./amari";
import { gyaku } from "./gyaku";
import { kuku } from "./kuku";
import { nanju } from "./nanju";
import { tani, CONVS } from "./tani";
import { tokei } from "./tokei";
import { warizan } from "./warizan";
import { hikizan, tashizan } from "./written";

const TITLE = "{前|まえ}に{習|なら}ったこと";
/** もとの解説の文を、「。」ごとの手順に分ける（図はもとのまま） */
const stepsOf = (u: UnitModule, q: Question) =>
  u
    .explain(q)
    .text.split(/\n|。/)
    .map((s) => s.trim())
    .filter((s) => s && !s.includes("でも、同じ答え"))
    .map((s) => `${s}。`);
/** もとの解説の図を そのまま使う。fig を わたすと、図を足す・かえる */
const keep = (u: UnitModule, q: Question, h: Hint, fig: Partial<Hint> = {}): Hint => {
  const old = u.explain(q);
  return { ...old, text: h.text, facts: old.facts, ...fig };
};

function kukuD(q: Question): Hint {
  const { a, b } = q;
  const zero = a === 0 || b === 0;
  return keep(
    kuku,
    q,
    docWith(TITLE, {
      recall: zero ? [`・${a}×${b}は「${a}が ${b}つ分」（2年 かけ算）。0こ分や、0が いくつ分でも、何もないので 0。`] : [`・${a}×${b}は「${a}が ${b}つ分」（2年 かけ算）。`, `・${a}の{段|だん}は、かける数が 1ふえると、答えが ${a}ずつ ふえる。`],
      steps: zero ? [`${a}×${b}は、${a === 0 ? `0が ${b}つ分` : `${a}が 0こ分`}。`, `何も ないので、答えは 0。`] : stepsOf(kuku, q),
      check: [a !== b ? `入れかえて ${b}×${a}＝${a * b}（かけ算のきまり：入れかえても 答えは 同じ）。` : `${a}×${b - 1 >= 0 ? b - 1 : 0}に ${a}を たしても ${a * b}。`],
      next: zero
        ? [`0の かけ算は、4年・5年の 大きな数や 小数の 計算でも 同じように 使うよ。`]
        : a >= 1 && a <= 9
          ? [`未来の大陸の「小数の かけ算」では 0.${a}×${b}、「大きな数」では ${a}0万×${b}が 出てくる。`, `どちらも「0.1」や「10万」を まとまりにすれば、この ${a}×${b}が そのまま 使えるよ。`]
          : [`10の かけ算は、「何十・何百の かけ算」や 未来の大陸の「大きな数」で、まとまりを 数える時に 使うよ。`],
    }),
  );
}

function gyakuD(q: Question): Hint {
  const [k, x] = q.blank === "front" ? [q.b, q.a] : [q.a, q.b];
  const c = k * x;
  return keep(
    gyaku,
    q,
    docWith(TITLE, {
      recall: [`・${k}の{段|だん}は、${k}が 1つ分、2つ分、3つ分…（九九）。`, ...(q.blank === "front" ? [`・□×${k}と ${k}×□は、同じ 答え（かけ算のきまり）。`] : [])],
      steps: [
        ...(q.blank === "front" ? [`□×${k}は、入れかえて ${k}×□と 考える。`] : []),
        `${k}の{段|だん}で、答えが ${c}に なるところを さがす。`,
        ...(x > 1 ? [`${k}×${x - 1}＝${k * (x - 1)}。あと ${k}で ${c}。`] : []),
        `${k}×${x}＝${c}。だから □は ${x}。`,
      ],
      check: [`${q.blank === "front" ? `${x}×${k}` : `${k}×${x}`}＝${c}。□に ${x}を 入れると、式が 正しくなるね。`],
      next: [`この「□を さがす」は、3年の わり算 ${c}÷${k} と 同じ。`, `未来の大陸の「面積」では、{面積|めんせき}が ${c}cm²で たてが ${k}cmの 時、よこを ${k}×□＝${c}で さがすよ。`],
    }),
  );
}

function warizanD(q: Question): Hint {
  const { a, b } = q;
  const x = a / b;
  return keep(
    warizan,
    q,
    docWith(TITLE, {
      recall: [`・${a}÷${b}は、${a}こを ${b}つに 同じ数ずつ 分けた 1つ分（わり算）。`, `・わり算の 答えは、${b}×□＝${a}の □（九九の{逆|ぎゃく}）。`],
      steps: [`${b}×□＝${a}の □を さがす。`, ...stepsOf(warizan, q)],
      check: [`${b}×${x}＝${a}。かけ算で もとに もどるね。`],
      next: [
        `未来の大陸の「何十の わり算」では ${a}0÷${b}を、10の まとまりが ${a}こ と見て ${a}÷${b}で とく。`,
        ...(a % 10 && a < 100 ? [`「小数の わり算」の ${(a / 10).toFixed(1)}÷${b}も、0.1が ${a}こ と見れば、この わり算が そのまま 使えるよ。`] : []),
      ],
    }),
  );
}

function amariD(q: Question): Hint {
  const { a, b } = q;
  const x = Math.floor(a / b);
  const r = a % b;
  return keep(
    amari,
    q,
    docWith(TITLE, {
      recall: [`・わり算は、同じ数ずつ 分けること。`, `・分けきれずに のこった 数が あまり。あまりは、わる数の ${b}より 小さい。`],
      steps: [`${b}の{段|だん}で ${a}を こえない 答え：${b}×${x}＝${b * x}（${b}×${x + 1}＝${b * (x + 1)}は こえる）。`, `あまりは ${a}−${b * x}＝${r}。だから ${x}あまり${r}。`],
      check: [`${b}×${x}＋${r}＝${a}。あまりの ${r}は、${b}より 小さいね。`],
      next: [`4年では、もっと 大きい 数の わり算でも あまりを 出す。いつも「あまりが わる数より 小さいか」を たしかめるよ。`],
    }),
  );
}

function nanjuD(q: Question): Hint {
  const { a, b } = q;
  const ua = a % 100 === 0 ? 100 : a % 10 === 0 ? 10 : 1;
  const ub = b % 10 === 0 ? 10 : 1;
  const [x, y] = [a / ua, b / ub];
  const ans = a * b;
  return keep(
    nanju,
    q,
    docWith(TITLE, {
      recall: [`・${ua > 1 ? `${a}は ${ua}が ${x}こ` : `${b}は 10が ${y}こ`}（大きい数）。`, `・${x}×${y}＝${x * y}（九九）。`],
      steps: [
        ua > 1 && ub > 1 ? `${a}は ${ua}が ${x}こ、${b}は 10が ${y}こ。` : ua > 1 ? `${a}は、${ua}の まとまりが ${x}こ。` : `${b}は、10の まとまりが ${y}こ。`,
        `まとまりの 数で 九九：${x}×${y}＝${x * y}。`,
        ua > 1 && ub > 1 ? `${ua}×10＝${ua * 10}の まとまりが ${x * y}こ で、${ans}。` : `${ua > 1 ? ua : 10}が ${x * y}こ で、${ans}。`,
      ],
      check: [`入れかえて ${b}×${a}と 考えても ${ans}。`],
      next: [`未来の大陸の「大きな数」では ${x}0万×${y}、「小数の かけ算」では 0.${x}×${y}が 出てくる。`, `まとまりを 10万や 0.1に かえるだけで、同じ しくみで とけるよ。`],
    }),
    // まとまり（10・100）を 丸1つで あらわした図。数が多すぎる時は 出さない
    x * y <= 45 ? { dots: { rows: Math.min(x, y), groups: [Math.max(x, y)], label: String(ua > 1 && ub > 1 ? ua * 10 : ua > 1 ? ua : 10), plain: true, note: `${ua > 1 && ub > 1 ? ua * 10 : ua > 1 ? ua : 10}が ${x * y}こ` } } : {},
  );
}

function writtenD(u: UnitModule, op: "＋" | "−") {
  return (q: Question): Hint => {
    const { a, b } = q;
    const ans = op === "＋" ? a + b : a - b;
    return keep(
      u,
      q,
      docWith(TITLE, {
        recall: op === "＋" ? [`・{筆算|ひっさん}は、一の{位|くらい}どうし、十の{位|くらい}どうしを そろえて たす（2年）。`, `・10こ あつまると、上の{位|くらい}に 1 くり上がる。`] : [`・{筆算|ひっさん}は、一の{位|くらい}どうし、十の{位|くらい}どうしを そろえて ひく（2年）。`, `・ひけない 時は、上の{位|くらい}から 1（＝10）を くり下げる。`],
        steps: stepsOf(u, q),
        check: [op === "＋" ? `${ans}−${b}＝${a}（たし算は、ひき算で たしかめられる）。` : `${ans}＋${b}＝${a}（ひき算は、たし算で たしかめられる）。`],
        next: [`未来の大陸の「小数の たし算・ひき算」も、{位|くらい}を そろえて 同じように 計算する。`, `0.1が 10こで 1の{位|くらい}に くり上がる。整数と 同じ しくみだよ。`],
      }),
      { column: { a, b, op, done: 9 } },
    );
  };
}

/** 単位の テープ図：1${big}（＝${rate}${small}）が n こと、のこり */
function tapeOf(n: number, big: string, small: string, rate: number, rest: number): Partial<Hint> {
  if (n < 1 || n > 8) return {};
  const tape: Tape = { cell: `1${big}`, n, ...(rest ? { rest: `${rest}${small}` } : {}), total: `${n * rate + rest}${small}`, sub: `1${big}＝${rate}${small}` };
  return { tape };
}

function taniD(q: Question): Hint {
  const { big, small, rate } = CONVS[q.conv!];
  const back = q.blank === "front";
  const ans = back ? q.a : q.a * rate + q.b;
  const total = q.a * rate + q.b;
  return keep(
    tani,
    q,
    docWith(TITLE, {
      recall: [`・1${big}＝${rate}${small}（${CONVS[q.conv!].topic === 4 ? "時こくと時間" : "長さ・重さ・かさ"}）。`],
      steps: back
        ? [`1${big}は ${rate}${small}。`, `${q.a * rate}${small}の中に、${rate}${small}が いくつ 入るか 考える。`, `${rate}×${q.a}＝${q.a * rate}。だから ${q.a}${big}。`]
        : [`1${big}は ${rate}${small}。${q.a}${big}は その ${q.a}こ分。`, `${rate}×${q.a}＝${q.a * rate}${small}。`, ...(q.b ? [`のこりの ${q.b}${small}を あわせて、${q.a * rate}＋${q.b}＝${total}${small}。`] : [`だから ${ans}${small}。`])],
      check: back ? [`${q.a}${big}＝${q.a * rate}${small}。もとの 数に もどるね。`] : [q.b ? `${total}${small}は、${rate}${small}が ${q.a}こと ${q.b}${small}。${q.a}${big}${q.b}${small}に もどるね。` : `${total}${small}は、${rate}${small}が ${q.a}こ。${q.a}${big}に もどるね。`],
      next: [`未来の大陸の「面積」では 1m²＝10000cm²、「時間と{秒|びょう}」では 0.5時間＝30分 のように、同じ「1${big}は ${small}の いくつ分か」で 考えるよ。`],
    }),
    tapeOf(q.a, big, small, rate, back ? 0 : q.b),
  );
}

function tokeiD(q: Question): Hint {
  const before = q.blank === "front";
  const endT = before ? q.a - q.b : q.a + q.b;
  const [h0, m0, h1, m1] = [Math.floor(q.a / 60), q.a % 60, Math.floor(endT / 60), endT % 60];
  const say = (h: number, m: number) => `${h}時${m ? `${m}分` : ""}`;
  const cross = h0 !== h1;
  const need = before ? m0 : 60 - m0;
  return keep(
    tokei,
    q,
    docWith(TITLE, {
      recall: [`・1時間＝60分。長い はりが 1まわりすると 1時間（2年 時こくと時間）。`],
      steps: cross
        ? [
            `${say(h0, m0)}から、${before ? `${h0}時まで もどるのに ${need}分` : `${h0 + 1}時まで あと ${need}分`}。`,
            `${q.b}分を、${need}分と ${q.b - need}分に 分ける。`,
            `${need}分 ${before ? "もどると" : "たつと"} ちょうど ${before ? h0 : h0 + 1}時。そこから ${q.b - need}分 ${before ? "もどる" : "すすむ"}。`,
            `だから ${say(h1, m1)}。`,
          ]
        : [`${h0}時の ままで、分だけが かわる。`, `${m0}${before ? "−" : "＋"}${q.b}＝${m1}。`, `だから ${say(h1, m1)}。`],
      check: [`${say(h1, m1)}から ${q.b}分 ${before ? "すすめる" : "もどす"}と、${say(h0, m0)}。もとの 時こくに もどるね。`],
      next: [`未来の大陸の「時間と{秒|びょう}」では、1分＝60{秒|びょう}や、0.5時間＝30分 のように、60を いくつに 分けるかで 考えるよ。`],
    }),
  );
}

export const DETAIL3: Partial<Record<UnitId, (q: Question) => Hint>> = {
  kuku: kukuD,
  gyaku: gyakuD,
  warizan: warizanD,
  amari: amariD,
  nanju: nanjuD,
  tashizan: writtenD(tashizan, "＋"),
  hikizan: writtenD(hikizan, "−"),
  tani: taniD,
  tokei: tokeiD,
};
