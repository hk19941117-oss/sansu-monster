import type { Fact, Hint, PracticeSetting, Question, UnitModule } from "../types";

/** 段の選択肢。SPECIAL は「0と10のかけ算」 */
export const SPECIAL = 0;
export const DANS = [1, 2, 3, 4, 5, 6, 7, 8, 9];

const q = (a: number, b: number): Question => ({ unit: "kuku", a, b });
const mul = (a: number, b: number): Fact => ({ a, op: "×", b, result: a * b });
const add = (a: number, b: number): Fact => ({ a, op: "+", b, result: a + b });

export function pool(dan: number): Question[] {
  if (dan !== SPECIAL) return DANS.map((b) => q(dan, b));
  return [...DANS.flatMap((n) => [q(n, 0), q(0, n), q(n, 10), q(10, n)]), q(0, 0), q(10, 10), q(0, 10), q(10, 0)];
}

function shuffle<T>(xs: T[], rng: () => number): T[] {
  const r = [...xs];
  for (let i = r.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [r[i], r[j]] = [r[j], r[i]];
  }
  return r;
}
const same = (x?: Question, y?: Question) => !!x && !!y && x.a === y.a && x.b === y.b;

/** 選んだ範囲を1周してから次の周に入る。同じ問題は続けて出さない */
function generate(s: PracticeSetting, rng: () => number): Question[] {
  const dans = s.level === 3 ? DANS : s.level === 1 ? s.dans.slice(0, 1) : s.dans;
  const all = dans.flatMap(pool);
  if (all.length === 0) throw new Error("段が選ばれていません");
  const out: Question[] = [];
  while (out.length < s.count) {
    const round = shuffle(all, rng);
    if (same(round[0], out.at(-1))) round.push(round.shift()!);
    out.push(...round);
  }
  return out.slice(0, s.count);
}

/** かける数の分け方。5のまとまりを優先する */
function split(b: number): [number, number] {
  if (b > 5) return [5, b - 5];
  return [Math.ceil(b / 2), Math.floor(b / 2)];
}

function hints({ a, b }: Question): Hint[] {
  if (a === 0 || b === 0) {
    const n = a === 0 ? b : a;
    const first =
      a === 0 && b === 0
        ? "0が0こ分。何もないね。"
        : b === 0
          ? `${n}×0は、「${n}が0こ分」といういみだよ。`
          : `0×${n}は、「0が${n}こ分」といういみだよ。`;
    return [
      { text: first, facts: [] },
      { text: "入れものの中に、ボールは{全部|ぜんぶ}で何こあるかな？", facts: [] },
      { text: "0をかけても、0にかけても、答えはいつも同じ数になるよ。", facts: [] },
    ];
  }
  if (a === 10 || b === 10) {
    const n = a === 10 ? b : a;
    const start: Hint =
      n === 10
        ? { text: "10×9は90だね。そこに10をもう1つたすと、どうなるかな？", facts: [mul(10, 9)] }
        : b === 10
          ? { text: `${n}×9は${n * 9}だね。そこに${n}をもう1つたすと、どうなるかな？`, facts: [mul(n, 9)] }
          : { text: `10×${n}は、${n}×10と同じ答えだよ。`, facts: [] };
    return [
      start,
      { text: `10のまとまりが${n}こあるよ。`, facts: [], dots: { rows: 10, groups: [n] } },
      { text: `10が${n}こで、いくつになるかな？`, facts: [] },
    ];
  }
  if (b === 1) {
    return [
      { text: `${a}×1は、「${a}が1つ分」といういみだよ。`, facts: [] },
      { text: "図で見てみよう。たてに1{列|れつ}だけだね。", facts: [], dots: { rows: a, groups: [1] } },
      { text: "1をかけると、答えはもとの数と同じになるよ。", facts: [] },
    ];
  }
  const [x, y] = split(b);
  return [
    {
      text: `${a}×${b - 1}は${a * (b - 1)}だね。そこに${a}をもう1つたすと、どうなるかな？`,
      facts: [mul(a, b - 1)],
    },
    {
      text: `${a}×${x}と${a}×${y}に分けて、考えてみよう。`,
      facts: [],
      dots: { rows: a, groups: [x, y] },
    },
    {
      text: `${a}×${x}＝${a * x}、${a}×${y}＝${a * y}だから、${a * x}＋${a * y}を計算してみよう。`,
      facts: [mul(a, x), mul(a, y)],
    },
  ];
}

function explain({ a, b }: Question): Hint {
  const main = `${a}×${b}＝${a * b}`;
  const swap = a !== b ? `${b}×${a}でも、同じ答えになるよ。` : "";
  if (a === 0 || b === 0) return { text: `${main}。0をかけても、0にかけても、答えは0だよ。`, facts: [mul(a, b)] };
  if (a === 10 || b === 10) {
    const n = a === 10 ? b : a;
    return { text: `${main}。10が${n}こで${a * b}だね。${swap}`, facts: [mul(a, b)], dots: { rows: 10, groups: [n] } };
  }
  if (b === 1)
    return { text: `${main}。${a}が1つ分だから、${a}だね。${swap}`, facts: [mul(a, 1)], dots: { rows: a, groups: [1] } };
  const [x, y] = split(b);
  return {
    text: `${a}×${x}＝${a * x}と、${a}×${y}＝${a * y}を合わせて、${a * x}＋${a * y}＝${a * b}。だから、${main}だよ。${swap}`,
    facts: [mul(a, x), mul(a, y), add(a * x, a * y), mul(a, b)],
    dots: { rows: a, groups: [x, y] },
  };
}

export const kuku: UnitModule = {
  id: "kuku",
  grade: 3,
  name: "九九",
  xpKind: "fact",
  timed: true,
  skillOf: ({ a, b }) => `kuku:${a}x${b}`,
  text: ({ a, b }) => `${a}×${b}`,
  answer: ({ a, b }) => ({ kind: "int", value: a * b }),
  generate,
  hints,
  explain,
};
