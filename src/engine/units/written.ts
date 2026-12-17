import type { Column, Hint, PracticeSetting, Question, UnitId, UnitModule } from "../types";
import { key } from "./pick";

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

const int = (rng: () => number, from: number, to: number) => from + Math.floor(rng() * (to - from + 1));

function make(unit: UnitId, op: Op, name: string, levels: UnitModule["levels"]): UnitModule {
  const calc = (a: number, b: number) => (op === "＋" ? a + b : a - b);
  /** その難しさに合う問題だけを通す */
  const fits = (a: number, b: number, level: number, four: boolean) => {
    const r = calc(a, b);
    const n = carries(a, b, op);
    if (r < 1 || r > 9999 || (!four && op === "＋" && level < 3 && r > 999)) return false;
    return level === 1 ? n === 0 : level === 2 ? n === 1 : n >= 2;
  };
  const generate = (s: PracticeSetting, rng: () => number): Question[] => {
    const out: Question[] = [];
    const used = new Set<string>();
    while (out.length < s.count) {
      const four = s.level === 3 && rng() < 0.35;
      // ひき算のむずかしい問題では、十の位が0の数も出やすくする
      let a = four ? int(rng, 1000, 9999) : int(rng, 100, 999);
      if (op === "−" && s.level === 3 && rng() < 0.35) a -= Math.floor((a % 100) / 10) * 10;
      const b = four && rng() < 0.5 ? int(rng, 1000, 9999) : int(rng, 100, 999);
      const q: Question = { unit, a, b };
      if (!fits(a, b, s.level, four) || used.has(key(q))) continue;
      used.add(key(q));
      out.push(q);
    }
    return out;
  };
  const hints = ({ a, b }: Question): Hint[] => {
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
    xpKind: "written",
    levels,
    dans: false,
    timed: () => false,
    // 筆算は、くり上がり・くり下がりの回数とけた数でまとめる
    skillOf: ({ a, b }) => `${unit}:${String(a).length}d${String(b).length}d:c${Math.min(carries(a, b, op), 3)}`,
    itemOf: ({ a, b }) => `${unit}:${a}:${b}`,
    parts: ({ a, b }) => [`${a}${op}${b}＝`, ""],
    full: ({ a, b }) => `${a}${op}${b}＝${calc(a, b)}`,
    answer: ({ a, b }) => ({ kind: "int", value: calc(a, b) }),
    generate,
    hints,
    explain: ({ a, b }) => {
      // いちばん上の位が0になった時は、書かない
      const st = steps(a, b, op).filter((s, i, all) => s.digit > 0 || i < all.length - 1 || s.carry);
      return { text: `${st.map((s, i) => `${PLACES[i]} ${s.expr}`).join("、")}。だから、${a}${op}${b}＝${calc(a, b)}だよ。`, facts: [], column: { a, b, op, done: 9 } };
    },
  };
}

export const tashizan = make("tashizan", "＋", "たし算", ["くり上がりなし", "くり上がり1回", "くり上がり2回いじょう"]);
export const hikizan = make("hikizan", "−", "ひき算", ["くり下がりなし", "くり下がり1回", "くり下がり2回いじょう"]);
