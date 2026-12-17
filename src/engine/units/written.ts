import type { Column, Hint, PracticeSetting, Question, UnitId, UnitModule } from "../types";
import { key, range, rounds } from "./pick";

type Op = Column["op"];
const PLACES = ["一の{位|くらい}", "十の{位|くらい}", "百の{位|くらい}", "千の{位|くらい}"];
const digits = (n: number) => [...String(n)].reverse().map(Number);

/** 一の位から順に、その位の計算・答え・言葉での説明を作る */
export function steps(a: number, b: number, op: Op) {
  const x = digits(a);
  const y: (number | undefined)[] = digits(b);
  const out: { expr: string; digit: number; carry: boolean; text: string }[] = [];
  let carry = false;
  for (let i = 0; i < Math.max(x.length, y.length); i++) {
    const p: number = x[i] ?? 0;
    const r = y[i];
    const place = PLACES[i];
    const up = PLACES[i + 1];
    if (op === "＋") {
      const sum: number = p + (r ?? 0) + (carry ? 1 : 0);
      const terms = [...(x[i] === undefined ? [] : [p]), ...(r === undefined ? [] : [r]), ...(carry ? [1] : [])];
      const expr = terms.length > 1 ? `${terms.join("＋")}＝${sum}` : `${sum}`;
      const next = sum >= 10;
      const how = carry && terms.length > 1 ? `くり上げた1もたして、${expr}。` : `${expr}。`;
      out.push({ expr, digit: sum % 10, carry: next, text: `${place}は、${how}${next && up ? `${sum % 10}を書いて、${up}に1くり上げるよ。` : ""}` });
      carry = next;
    } else {
      const s = r ?? 0;
      const top: number = p - (carry ? 1 : 0);
      const borrow = top < s;
      const from = borrow ? top + 10 : top;
      const expr = r === undefined ? `${from}` : `${from}−${s}＝${from - s}`;
      let how = "";
      if (top < 0) how = `0からは1くり下げられないね。${up}からくり下げて、9になるよ。`;
      else if (carry) how = `1くり下げたから${top}。`;
      if (borrow && top >= 0) how += x[i + 1] === 0 ? `${top}から${s}はひけないね。${up}が0だから、その上の{位|くらい}からじゅんにくり下げるよ。` : `${top}から${s}はひけないね。${up}から1くり下げるよ。`;
      out.push({ expr, digit: from - s, carry: borrow, text: r === undefined && how ? `${place}は、${how}` : `${place}は、${how}${expr}。` });
      carry = borrow;
    }
  }
  return out;
}
export const carries = (a: number, b: number, op: Op) => steps(a, b, op).filter((s) => s.carry).length;

const ones = (n: number) => n % 10;
const tens = (n: number) => n - (n % 10);

/** 暗算の考え方を、3つの段階に分ける。[ヒント1, ヒント2, ヒント3, 解説] */
export function mental(a: number, b: number, op: Op): [string, string, string, string] {
  const r = op === "＋" ? a + b : a - b;
  const end = `だから、${a}${op}${b}＝${r}だよ。`;
  if (b >= 10) {
    const [bt, bo] = [tens(b), ones(b)];
    const mid = op === "＋" ? a + bt : a - bt;
    if (bo === 0) return [`${b}は、10が${b / 10}こだね。`, `十の{位|くらい}だけを見て考えよう。`, `一の{位|くらい}は、${ones(a)}のままだよ。`, `一の{位|くらい}は${ones(a)}のまま。${end}`];
    return [
      `${b}を、${bt}と${bo}に分けて考えよう。`,
      `${a}${op}${bt}＝${mid}だね。`,
      op === "＋" ? `${mid}に、のこりの${bo}をたすと、いくつかな？` : `${mid}から、のこりの${bo}をひくと、いくつかな？`,
      `${a}${op}${bt}＝${mid}、${mid}${op}${bo}＝${r}。${end}`,
    ];
  }
  if (op === "＋") {
    // 10や何十に近いほうをもとにして考える
    const [x, y] = a < 10 && b > a ? [b, a] : [a, b];
    const need = 10 - ones(x);
    if (ones(x) + y > 10)
      return [
        `${x}は、あと${need}で${x + need}になるね。`,
        `${y}を、${need}と${y - need}に分けて考えよう。`,
        `${x}＋${need}＝${x + need}。のこりの${y - need}をたすと、いくつかな？`,
        `${x}＋${need}＝${x + need}、${x + need}＋${y - need}＝${r}。${end}`,
      ];
    if (x < 10) return [`${x}から、1つずつ数えてみよう。`, `${y}＋${x}でも、同じ答えだよ。`, `${x}のつぎの数から、${y}こ数えるよ。`, end];
    if (ones(x) + y === 10) return [`${x}は、あといくつで${x + need}になるかな？`, `一の{位|くらい}を見よう。${ones(x)}＋${y}＝10だね。`, `ちょうど、何十になるよ。`, `${ones(x)}＋${y}＝10。${end}`];
    return [
      `${x}を、${tens(x)}と${ones(x)}に分けて考えよう。`,
      `${ones(x)}＋${y}＝${ones(x) + y}だね。`,
      `${tens(x)}と${ones(x) + y}を合わせると、いくつかな？`,
      `${ones(x)}＋${y}＝${ones(x) + y}、${tens(x)}と${ones(x) + y}を合わせるよ。${end}`,
    ];
  }
  if (a < 20 && ones(a) < b)
    return [
      `${a}を、10と${a - 10}に分けて考えよう。`,
      `10−${b}＝${10 - b}だね。`,
      `${10 - b}と、のこりの${a - 10}を合わせると、いくつかな？`,
      `10−${b}＝${10 - b}、${10 - b}＋${a - 10}＝${r}。${end}`,
    ];
  const part = ones(a) < b ? ones(a) + 10 : ones(a);
  const rest = a - part;
  if (rest === 0) return [`${b}にいくつをたすと、${a}になるかな？`, `${a}から、1つずつへらして数えてみよう。`, `${a}の前の数から、${b}こ数えるよ。`, end];
  return [
    `${a}を、${rest}と${part}に分けて考えよう。`,
    `${part}−${b}＝${part - b}だね。`,
    `${rest}と${part - b}を合わせると、いくつかな？`,
    `${part}−${b}＝${part - b}、${rest}と${part - b}を合わせるよ。${end}`,
  ];
}

const int = (rng: () => number, from: number, to: number) => from + Math.floor(rng() * (to - from + 1));

function make(unit: UnitId, op: Op, name: string, levels: UnitModule["levels"]): UnitModule {
  const calc = (a: number, b: number) => (op === "＋" ? a + b : a - b);
  /** 10をこえるたし算と、その逆のひき算。どちらも36問 */
  const basic = range(2, 9).flatMap((x) => range(2, 9).filter((y) => x + y > 10).map((y): Question => (op === "＋" ? { unit, a: x, b: y } : { unit, a: x + y, b: y })));
  const generate = (s: PracticeSetting, rng: () => number): Question[] => {
    if (s.level === 1) return rounds(basic, s.count, rng);
    const out: Question[] = [];
    const used = new Set<string>();
    while (out.length < s.count) {
      const a = int(rng, 12, 99);
      const b = s.level === 2 ? int(rng, 2, 9) : int(rng, 11, 89);
      const q: Question = { unit, a, b };
      const r = calc(a, b);
      const [x, y] = [ones(a), ones(b)];
      if (x === 0 || y === 0 || r < (s.level === 2 ? 10 : 2) || r > 99 || x === y || used.has(key(q))) continue;
      // くり上がり・くり下がりのある問題を、10問に7問ほどにする
      const hard = op === "＋" ? x + y >= 10 : x < y;
      if (hard !== rng() < 0.7) continue;
      used.add(key(q));
      out.push(q);
    }
    return out;
  };
  const hints = ({ a, b }: Question): Hint[] => {
    // 3けたは、以前の版の記録にだけある
    if (a < 100 && b < 100) return mental(a, b, op).slice(0, 3).map((text) => ({ text, facts: [] }));
    const st = steps(a, b, op);
    const column = (done: number): Column => ({ a, b, op, done });
    return [
      { text: "一の{位|くらい}からじゅんに計算しよう。ノートに{筆算|ひっさん}を書いてもいいよ。", facts: [], column: column(0) },
      { text: st[0].text, facts: [], column: column(1) },
      { text: st[1].text, facts: [], column: column(2) },
    ];
  };
  return {
    id: unit,
    grade: 3,
    name,
    xpKind: "fact",
    levels,
    dans: false,
    timed: ({ a, b }) => a < 100 && b < 100,
    // 基本の問題は1問ずつ、ほかは、くり上がり・くり下がりの回数とけた数でまとめる
    skillOf: ({ a, b }) => a < 20 && b < 10 ? `${unit}:${a}:${b}` : `${unit}:${String(a).length}d${String(b).length}d:c${Math.min(carries(a, b, op), 3)}`,
    itemOf: ({ a, b }) => `${unit}:${a}:${b}`,
    parts: ({ a, b }) => [`${a}${op}${b}＝`, ""],
    full: ({ a, b }) => `${a}${op}${b}＝${calc(a, b)}`,
    answer: ({ a, b }) => ({ kind: "int", value: calc(a, b) }),
    generate,
    hints,
    explain: ({ a, b }) => {
      if (a < 100 && b < 100) return { text: mental(a, b, op)[3], facts: [] };
      // いちばん上の位が0になった時は、書かない
      const st = steps(a, b, op).filter((s, i, all) => s.digit > 0 || i < all.length - 1 || s.carry);
      return { text: `${st.map((s, i) => `${PLACES[i]} ${s.expr}`).join("、")}。だから、${a}${op}${b}＝${calc(a, b)}だよ。`, facts: [], column: { a, b, op, done: 9 } };
    },
  };
}

export const tashizan = make("tashizan", "＋", "たし算", ["8＋7など", "36＋7など", "34＋48など"]);
export const hikizan = make("hikizan", "−", "ひき算", ["15−8など", "42−5など", "52−17など"]);
