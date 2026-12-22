/**
 * 未来の大陸：これから習う問題。どれも、3年で習った考え方（九九・何十のかけ算・わり算・単位・時こく）を使って解ける問題だけにする。
 * 体積・速さのように、新しい考え方がいるものは入れない。小数は、答えが小数第一位までになるものだけ。
 */
import type { Hint, PracticeSetting, Question, UnitModule } from "../types";
import { range, rounds } from "./pick";

const t = (...xs: string[]): Hint[] => xs.map((text) => ({ text, facts: [] }));
export const dec = (n: number) => `${Math.floor(n / 10)}.${n % 10}`; // 0.1 が n こ
const pair = (n: number) => ({ kind: "pair" as const, value: Math.floor(n / 10), second: n % 10 });
const DEC_PARTS = (head: string) => [head, ".", ""];

/* ===== 2けた×1けた（3年の後半）：分けて、何十のかけ算と九九 ===== */
const carryKind = ({ a, b }: Question) => ((a % 10) * b >= 10 ? 1 : 0) + (Math.floor(a / 10) * b >= 10 ? 2 : 0);
export const kake2: UnitModule = {
  id: "kake2",
  grade: 3,
  name: "2けた×1けた",
  xpKind: "fact",
  levels: ["23×3など", "くり上がり1回", "答えが3けた"],
  dans: false,
  timed: () => true,
  slot: 2.7,
  maxLength: [3],
  skillOf: (q) => `kake2:${carryKind(q)}`,
  itemOf: ({ a, b }) => `kake2:${a}x${b}`,
  parts: ({ a, b }) => [`${a}×${b}＝`, ""],
  full: ({ a, b }) => `${a}×${b}＝${a * b}`,
  answer: ({ a, b }) => ({ kind: "int", value: a * b }),
  generate: (s: PracticeSetting, rng) => {
    const all = range(11, 99)
      .filter((a) => a % 10 !== 0)
      .flatMap((a) => range(2, 9).map((b): Question => ({ unit: "kake2", a, b })))
      .filter((q) => (s.level === 1 ? carryKind(q) === 0 : s.level === 2 ? carryKind(q) === 1 : carryKind(q) >= 2 && q.a * q.b < 500));
    return rounds(all, s.count, rng);
  },
  hints: ({ a, b }) => {
    const [x, y] = [a - (a % 10), a % 10];
    return t(`${a}を、${x}と${y}に分けて考えよう。`, `${x}×${b}＝${x * b}（何十のかけ算）、${y}×${b}＝${y * b}（九九）だね。`, `${x * b}と${y * b}をあわせると、いくつかな？`);
  },
  explain: ({ a, b }) => {
    const [x, y] = [a - (a % 10), a % 10];
    return { text: `${x}×${b}＝${x * b}、${y}×${b}＝${y * b}。\nあわせて、${x * b}＋${y * b}＝${a * b}だよ。`, facts: [] };
  },
};

/* ===== 何十・何百のわり算（4年）：10や100のまとまりで、九九の逆 ===== */
// conv：まとまり（"10" か "100"）。100÷2 のような数も、10のまとまりで考えられるように持っておく
export const zerosOf = (q: Question) => Number(q.conv ?? 10);
export const waru10: UnitModule = {
  id: "waru10",
  grade: 4,
  name: "何十・何百の{}わり算",
  xpKind: "division",
  levels: ["60÷3など", "240÷6など", "600÷3など"],
  dans: false,
  timed: () => true,
  slot: 2.7,
  maxLength: [3],
  skillOf: (q) => `waru10:${zerosOf(q)}:${q.a / zerosOf(q) >= 10 ? 2 : 1}`,
  itemOf: ({ a, b }) => `waru10:${a}d${b}`,
  parts: ({ a, b }) => [`${a}÷${b}＝`, ""],
  full: ({ a, b }) => `${a}÷${b}＝${a / b}`,
  answer: ({ a, b }) => ({ kind: "int", value: a / b }),
  generate: (s, rng) => {
    const all = range(2, 9).flatMap((b) =>
      range(1, 9)
        .filter((x) => (s.level === 1 ? b * x <= 9 : b * x >= 10))
        .map((x): Question => ({ unit: "waru10", a: b * x * (s.level === 3 ? 100 : 10), b, conv: s.level === 3 ? "100" : "10" })),
    );
    return rounds(all, s.count, rng);
  },
  hints: (q) => {
    const { a, b } = q;
    const u = zerosOf(q);
    const n = a / u;
    return t(`${a}は、${u}が${n}こだね。`, `${n}÷${b}＝${n / b}（九九の{逆|ぎゃく}）だね。`, `${u}が${n / b}こで、いくつかな？`);
  },
  explain: (q) => {
    const { a, b } = q;
    const u = zerosOf(q);
    const n = a / u;
    return { text: `${a}は${u}が${n}こ。${n}÷${b}＝${n / b}だから、${u}が${n / b}こで${a / b}だよ。`, facts: [] };
  },
};

/* ===== 小数のかけ算（4年・5年）：0.1 が何こ分かで、九九 ===== */
// a：かけられる数を10倍した数（0.3 → 3、1.2 → 12）、b：整数。blank "front" は 整数×小数（5年）
export const shokake: UnitModule = {
  id: "shokake",
  grade: 4,
  name: "小数の{}かけ算",
  xpKind: "fact",
  levels: ["0.3×4など（4年）", "1.2×3など（4年）", "4×0.3など（5年）"],
  dans: false,
  timed: () => true,
  slot: 1.35,
  maxLength: [2, 1],
  skillOf: (q) => `shokake:${q.blank === "front" ? "int" : q.a >= 10 ? "big" : "small"}`,
  itemOf: (q) => `shokake:${q.a}x${q.b}:${q.blank ?? ""}`,
  parts: (q) => DEC_PARTS(q.blank === "front" ? `${q.b}×${dec(q.a)}＝` : `${dec(q.a)}×${q.b}＝`),
  full: (q) => (q.blank === "front" ? `${q.b}×${dec(q.a)}＝${dec(q.a * q.b)}` : `${dec(q.a)}×${q.b}＝${dec(q.a * q.b)}`),
  answer: (q) => pair(q.a * q.b),
  generate: (s, rng) => {
    const ok = (a: number, b: number) => (a * b) % 10 !== 0;
    const small = range(1, 9).flatMap((a) => range(2, 9).filter((b) => ok(a, b)).map((b): Question => ({ unit: "shokake", a, b })));
    const big = range(11, 34)
      .filter((a) => a % 10 !== 0)
      .flatMap((a) => range(2, 4).filter((b) => ok(a, b) && a * b < 100).map((b): Question => ({ unit: "shokake", a, b })));
    return rounds(s.level === 1 ? small : s.level === 2 ? big : small.map((q) => ({ ...q, blank: "front" as const })), s.count, rng);
  },
  hints: (q) => {
    const { a, b } = q;
    return t(`${dec(a)}は、0.1が${a}こだね。`, `${a}×${b}＝${a * b}。0.1が${a * b}こ分になるよ。`, `0.1が${a * b}こで、いくつかな？（10こで1だよ）`);
  },
  explain: (q) => {
    const { a, b } = q;
    return { text: `${dec(a)}は0.1が${a}こ。${a}×${b}＝${a * b}だから、0.1が${a * b}こで${dec(a * b)}だよ。`, facts: [] };
  },
};

/* ===== 小数のわり算（4年・5年）：0.1 が何こ分かで、わり算 ===== */
// a：わられる数を10倍した数。blank "front" は 小数÷小数（5年、b も10倍した数）
export const showari: UnitModule = {
  id: "showari",
  grade: 4,
  name: "小数の{}わり算",
  xpKind: "division",
  levels: ["1.2÷3など（4年）", "3.6÷3など（4年）", "1.2÷0.3など（5年）"],
  dans: false,
  timed: () => true,
  slot: 1.35,
  maxLength: [2, 1],
  skillOf: (q) => `showari:${q.blank === "front" ? "dd" : q.a / q.b >= 10 ? "big" : "small"}`,
  itemOf: (q) => `showari:${q.a}d${q.b}:${q.blank ?? ""}`,
  parts: (q) => (q.blank === "front" ? [`${dec(q.a)}÷${dec(q.b)}＝`, ""] : DEC_PARTS(`${dec(q.a)}÷${q.b}＝`)),
  full: (q) => (q.blank === "front" ? `${dec(q.a)}÷${dec(q.b)}＝${q.a / q.b}` : `${dec(q.a)}÷${q.b}＝${dec(q.a / q.b)}`),
  answer: (q) => (q.blank === "front" ? { kind: "int", value: q.a / q.b } : pair(q.a / q.b)),
  generate: (s, rng) => {
    // わられる数は、2.0 のような ちょうどの数にしない（整数÷整数で小数になるのは、べつの考え方なので）
    const ok = (a: number) => a % 10 !== 0;
    const small = range(2, 9).flatMap((b) => range(1, 9).filter((x) => ok(b * x)).map((x): Question => ({ unit: "showari", a: b * x, b })));
    const big = range(2, 4).flatMap((b) => range(11, 24).filter((x) => x % 10 !== 0 && b * x < 100 && ok(b * x)).map((x): Question => ({ unit: "showari", a: b * x, b })));
    const dd = range(2, 9).flatMap((b) => range(2, 9).filter((x) => ok(b * x)).map((x): Question => ({ unit: "showari", a: b * x, b, blank: "front" })));
    return rounds(s.level === 1 ? small : s.level === 2 ? big : dd, s.count, rng);
  },
  hints: (q) => {
    const { a, b } = q;
    if (q.blank === "front") return t(`${dec(a)}は0.1が${a}こ、${dec(b)}は0.1が${b}こだね。`, `0.1が${a}こを、0.1が${b}こずつ分けると、いくつ分かな？`, `${a}÷${b}と同じだね。`);
    return t(`${dec(a)}は、0.1が${a}こだね。`, `${a}÷${b}＝${a / b}。0.1が${a / b}こ分になるよ。`, `0.1が${a / b}こで、いくつかな？`);
  },
  explain: (q) => {
    const { a, b } = q;
    if (q.blank === "front") return { text: `0.1が${a}こを、0.1が${b}こずつ分けるので、${a}÷${b}＝${a / b}。答えは${a / b}だよ。`, facts: [] };
    return { text: `${dec(a)}は0.1が${a}こ。${a}÷${b}＝${a / b}だから、0.1が${a / b}こで${dec(a / b)}だよ。`, facts: [] };
  },
};

/* ===== 小数のたし算・ひき算（3年）：0.1 が何こ分かで、たし算・ひき算（筆算は小数点をそろえる） ===== */
// a・b：0.1 が何こ分か（2.4 → 24）。blank "back" はひき算。整数（50 など）は「5」と書く
export const sd = (n: number) => (n % 10 === 0 ? `${n / 10}` : dec(n));
export const sub = (q: Question) => q.blank === "back";
export const sAns = (q: Question) => (sub(q) ? q.a - q.b : q.a + q.b);
export const shotashi: UnitModule = {
  id: "shotashi",
  grade: 3,
  name: "小数の{}たし算・ひき算",
  xpKind: "written",
  levels: ["0.3＋0.4など", "2.4＋1.8など", "5−1.3など"],
  dans: false,
  timed: () => true,
  slot: 1.35,
  maxLength: [2, 1],
  skillOf: (q) => `shotashi:${sub(q) ? "sub" : "add"}:${q.a >= 10 || q.b >= 10 ? "big" : "small"}`,
  itemOf: (q) => `shotashi:${q.a}${sub(q) ? "-" : "+"}${q.b}`,
  parts: (q) => DEC_PARTS(`${sd(q.a)}${sub(q) ? "−" : "＋"}${sd(q.b)}＝`),
  full: (q) => `${sd(q.a)}${sub(q) ? "−" : "＋"}${sd(q.b)}＝${dec(sAns(q))}`,
  answer: (q) => pair(sAns(q)),
  generate: (s, rng) => {
    const ok = (n: number) => n > 0 && n % 10 !== 0;
    const small = range(1, 9).flatMap((a) => range(1, 9).flatMap((b): Question[] => [...(ok(a + b) ? [{ unit: "shotashi" as const, a, b }] : []), ...(a > b ? [{ unit: "shotashi" as const, a, b, blank: "back" as const }] : [])]));
    const add = range(11, 79)
      .filter((a) => a % 10 !== 0)
      .flatMap((b) => range(11, 49).filter((c) => c % 10 !== 0 && ok(b + c) && b + c < 100).map((c): Question => ({ unit: "shotashi", a: b, b: c })));
    const minus = range(2, 9)
      .flatMap((x) => [x * 10, ...range(x * 10 + 1, x * 10 + 9)])
      .flatMap((a) => range(11, 49).filter((b) => b % 10 !== 0 && a > b && ok(a - b)).map((b): Question => ({ unit: "shotashi", a, b, blank: "back" })));
    return rounds(s.level === 1 ? small : s.level === 2 ? add : minus, s.count, rng);
  },
  hints: (q) => {
    const op = sub(q) ? "−" : "＋";
    return t(`${sd(q.a)}は0.1が${q.a}こ、${sd(q.b)}は0.1が${q.b}こだね。`, `${q.a}${op}${q.b}＝${sAns(q)}。0.1が${sAns(q)}こ分だね。筆算なら、小数点をそろえて書こう。`, `0.1が${sAns(q)}こで、いくつかな？（10こで1だよ）`);
  },
  explain: (q) => ({ text: `0.1が${q.a}こ${sub(q) ? "から" : "と"}${q.b}こ${sub(q) ? "をひいて" : "をあわせて"}、0.1が${sAns(q)}こ。
だから、${dec(sAns(q))}だよ。`, facts: [] }),
};

/* ===== 分数（3年・6年）：分母が同じなら、分子のたし算・ひき算・かけ算・わり算 ===== */
// a：分子、b：分母、conv：ほかの分子（たし算・ひき算）か、かける数・わる数。blank "back" はひき算、conv の頭 "x" はかけ算、"d" はわり算
export const fracOp = (q: Question) => (q.conv?.[0] === "x" ? "×" : q.conv?.[0] === "d" ? "÷" : q.blank === "back" ? "−" : "＋");
export const fracN = (q: Question) => Number(q.conv!.replace(/^[xd]/, ""));
export const fracAns = (q: Question) => {
  const n = fracN(q);
  return { "＋": q.a + n, "−": q.a - n, "×": q.a * n, "÷": q.a / n }[fracOp(q)];
};
export const fr = (b: number, a: number) => `${b}分の${a}`;
export const bunsu: UnitModule = {
  id: "bunsu",
  grade: 3,
  name: "分数",
  xpKind: "fact",
  levels: ["たし算（3年）", "ひき算（3年）", "かけ算・わり算（6年）"],
  dans: false,
  timed: () => true,
  slot: 1.35,
  maxLength: [2],
  skillOf: (q) => `bunsu:${fracOp(q)}`,
  itemOf: (q) => `bunsu:${q.b}:${q.a}${fracOp(q)}${fracN(q)}`,
  parts: (q) => {
    const op = fracOp(q);
    const right = op === "×" || op === "÷" ? `${fracN(q)}` : fr(q.b, fracN(q));
    return [`${fr(q.b, q.a)}${op}${right}＝${q.b}分の`, ""];
  },
  full: (q) => {
    const op = fracOp(q);
    const right = op === "×" || op === "÷" ? `${fracN(q)}` : fr(q.b, fracN(q));
    return `${fr(q.b, q.a)}${op}${right}＝${fr(q.b, fracAns(q))}`;
  },
  answer: (q) => ({ kind: "int", value: fracAns(q) }),
  generate: (s, rng) => {
    const dens = range(3, 10);
    if (s.level === 1) return rounds(dens.flatMap((b) => range(1, b - 2).flatMap((a) => range(1, b - 1 - a).map((n): Question => ({ unit: "bunsu", a, b, conv: `${n}` })))), s.count, rng);
    if (s.level === 2) return rounds(dens.flatMap((b) => range(2, b - 1).flatMap((a) => range(1, a - 1).map((n): Question => ({ unit: "bunsu", a, b, conv: `${n}`, blank: "back" })))), s.count, rng);
    // 6年：約分しなくてよいように、分母は11・13・17・19（素数）。答えは分母より小さく
    const primes = [11, 13, 17, 19];
    const times = primes.flatMap((b) => range(1, 6).flatMap((a) => range(2, 9).filter((n) => a * n < b).map((n): Question => ({ unit: "bunsu", a, b, conv: `x${n}` }))));
    const divs = primes.flatMap((b) => range(2, b - 1).flatMap((a) => range(2, 9).filter((n) => a % n === 0 && a / n >= 1).map((n): Question => ({ unit: "bunsu", a, b, conv: `d${n}` }))));
    return rounds([...times, ...divs], s.count, rng);
  },
  hints: (q) => {
    const op = fracOp(q);
    const n = fracN(q);
    const unit1 = `${q.b}分の1`;
    if (op === "＋") return t(`${fr(q.b, q.a)}は${unit1}が${q.a}こ、${fr(q.b, n)}は${unit1}が${n}こだね。`, `${q.a}＋${n}＝${q.a + n}。${unit1}が${q.a + n}こ分だね。`, `${unit1}が${q.a + n}こで、${q.b}分のいくつかな？`);
    if (op === "−") return t(`${fr(q.b, q.a)}は${unit1}が${q.a}こ、${fr(q.b, n)}は${unit1}が${n}こだね。`, `${q.a}−${n}＝${q.a - n}。${unit1}が${q.a - n}こ分だね。`, `${unit1}が${q.a - n}こで、${q.b}分のいくつかな？`);
    if (op === "×") return t(`${fr(q.b, q.a)}は、${unit1}が${q.a}こだね。`, `それが${n}つ分だから、${q.a}×${n}＝${q.a * n}こ分だね。`, `${unit1}が${q.a * n}こで、${q.b}分のいくつかな？`);
    return t(`${fr(q.b, q.a)}は、${unit1}が${q.a}こだね。`, `それを${n}つに分けるから、${q.a}÷${n}＝${q.a / n}こずつだね。`, `${unit1}が${q.a / n}こで、${q.b}分のいくつかな？`);
  },
  explain: (q) => {
    const op = fracOp(q);
    const n = fracN(q);
    const calc = `${q.a}${op === "＋" ? "＋" : op === "−" ? "−" : op}${n}＝${fracAns(q)}`;
    return { text: `分母はそのまま。分子だけ計算して、${calc}。\n答えは${fr(q.b, fracAns(q))}だよ。`, facts: [] };
  },
};

/* ===== 大きな数（3年・4年）：万や億を1つのまとまりにして、たし算・ひき算・九九 ===== */
// a・b：何万（何億）の数。conv：記号（+ − × ÷）と、まとまり（万・億）
const OKI_UNITS = ["万", "億"];
export const okiOp = (q: Question) => q.conv![0] as "+" | "-" | "x" | "/";
export const okiU = (q: Question) => q.conv!.slice(1);
export const okiSign = { "+": "＋", "-": "−", x: "×", "/": "÷" } as const;
export const okiAns = (q: Question) => ({ "+": q.a + q.b, "-": q.a - q.b, x: q.a * q.b, "/": q.a / q.b })[okiOp(q)];
export const okiLeft = (q: Question) => (okiOp(q) === "x" || okiOp(q) === "/" ? `${q.a}${okiU(q)}${okiSign[okiOp(q)]}${q.b}` : `${q.a}${okiU(q)}${okiSign[okiOp(q)]}${q.b}${okiU(q)}`);
export const oki: UnitModule = {
  id: "oki",
  grade: 3,
  name: "大きな数",
  xpKind: "fact",
  levels: ["3万＋4万など（3年）", "40万×3など（3年）", "億の計算（4年）"],
  dans: false,
  timed: () => true,
  slot: 2.2,
  maxLength: [4],
  skillOf: (q) => `oki:${okiU(q)}:${okiOp(q)}`,
  itemOf: (q) => `oki:${q.a}${q.conv}${q.b}`,
  parts: (q) => [`${okiLeft(q)}＝`, okiU(q)],
  full: (q) => `${okiLeft(q)}＝${okiAns(q)}${okiU(q)}`,
  answer: (q) => ({ kind: "int", value: okiAns(q) }),
  generate: (s, rng) => {
    const one = range(1, 9);
    if (s.level === 1)
      return rounds(
        [...one.flatMap((a) => one.filter((b) => a + b <= 18).map((b): Question => ({ unit: "oki", a, b, conv: "+万" }))), ...one.flatMap((a) => one.filter((b) => b < a).map((b): Question => ({ unit: "oki", a, b, conv: "-万" })))],
        s.count,
        rng,
      );
    if (s.level === 2)
      return rounds([...one.flatMap((a) => range(2, 9).map((b): Question => ({ unit: "oki", a: a * 10, b, conv: "x万" }))), ...range(2, 9).flatMap((b) => one.map((x): Question => ({ unit: "oki", a: b * x * 10, b, conv: "/万" })))], s.count, rng);
    return rounds(
      [
        ...one.flatMap((a) => one.filter((b) => a + b <= 18).map((b): Question => ({ unit: "oki", a: a * 100, b: b * 100, conv: "+億" }))),
        ...one.flatMap((a) => range(2, 9).map((b): Question => ({ unit: "oki", a: a * 100, b, conv: "x億" }))),
        ...range(2, 9).flatMap((b) => one.map((x): Question => ({ unit: "oki", a: b * x * 100, b, conv: "/億" }))),
      ],
      s.count,
      rng,
    );
  },
  hints: (q) => {
    const u = okiU(q);
    const op = okiOp(q);
    if (op === "+" || op === "-") return t(`1${u}を1つのまとまりと考えよう。`, `${q.a}${okiSign[op]}${q.b}を計算すればいいね。`, `${u}のまとまりが いくつかな？`);
    const z = q.a % 100 === 0 ? 100 : 10;
    const n = op === "x" ? (q.a / z) * q.b : q.a / z / q.b;
    return t(`${q.a}${u}は、${z}${u}が${q.a / z}こだね。`, `${q.a / z}${okiSign[op]}${q.b}＝${n}（九九）だね。`, `${z}${u}が${n}こで、いくつかな？`);
  },
  explain: (q) => ({ text: `${OKI_UNITS.includes(okiU(q)) ? `1${okiU(q)}を1つのまとまりにすると、` : ""}${q.a}${okiSign[okiOp(q)]}${q.b}＝${okiAns(q)}。\n答えは${okiAns(q)}${okiU(q)}だよ。`, facts: [] }),
};

/* ===== 面積（4年）：たて×よこ（九九）・面積÷たて（九九の逆）・単位 ===== */
// a・b：たて・よこ（cm）。conv "back" はよこをもとめる。conv "m2" など は単位の問題（a が数）
export const AREA: Record<string, { big: string; small: string; rate: number }> = {
  m2: { big: "m²", small: "cm²", rate: 10000 },
  a: { big: "a", small: "m²", rate: 100 },
  ha: { big: "ha", small: "a", rate: 100 },
};
export const menseki: UnitModule = {
  id: "menseki",
  grade: 4,
  name: "{面積|めんせき}",
  xpKind: "fact",
  levels: ["たて×よこ", "よこの長さ", "面積の単位"],
  dans: false,
  timed: () => true,
  slot: 2.7,
  maxLength: [6],
  skillOf: (q) => `menseki:${q.conv ?? "area"}`,
  itemOf: (q) => `menseki:${q.a}:${q.b}:${q.conv ?? ""}`,
  lead: (q) =>
    q.conv === "back"
      ? `{面積|めんせき}が${q.a * q.b}cm²で、たてが${q.a}cmの{長方形|ちょうほうけい}。よこは？`
      : AREA[q.conv ?? ""]
        ? ""
        : q.a === q.b
          ? `1つの{辺|へん}が${q.a}cmの{正方形|せいほうけい}の{面積|めんせき}は？`
          : `たて${q.a}cm、よこ${q.b}cmの{長方形|ちょうほうけい}の{面積|めんせき}は？`,
  parts: (q) => (q.conv === "back" ? ["よこ＝", "cm"] : AREA[q.conv ?? ""] ? [`${q.a}${AREA[q.conv!].big}＝`, AREA[q.conv!].small] : ["{面積|めんせき}＝", "cm²"]),
  full: (q) => (q.conv === "back" ? `よこ＝${q.a * q.b}÷${q.a}＝${q.b}cm` : AREA[q.conv ?? ""] ? `${q.a}${AREA[q.conv!].big}＝${q.a * AREA[q.conv!].rate}${AREA[q.conv!].small}` : `${q.a}×${q.b}＝${q.a * q.b}cm²`),
  answer: (q) => ({ kind: "int", value: q.conv === "back" ? q.b : AREA[q.conv ?? ""] ? q.a * AREA[q.conv!].rate : q.a * q.b }),
  generate: (s, rng) => {
    const sides = range(2, 9);
    if (s.level === 1) return rounds(sides.flatMap((a) => sides.filter((b) => b >= a).map((b): Question => ({ unit: "menseki", a, b }))), s.count, rng);
    if (s.level === 2) return rounds(sides.flatMap((a) => sides.filter((b) => b !== a).map((b): Question => ({ unit: "menseki", a, b, conv: "back" }))), s.count, rng);
    return rounds(Object.keys(AREA).flatMap((conv) => range(1, 9).map((a): Question => ({ unit: "menseki", a, b: 0, conv }))), s.count, rng);
  },
  hints: (q) => {
    if (q.conv === "back") return t(`{長方形|ちょうほうけい}の{面積|めんせき}は、たて×よこ だね。`, `${q.a}×□＝${q.a * q.b}の□をさがそう（九九の{逆|ぎゃく}）。`, `${q.a * q.b}÷${q.a}を考えよう。`);
    const ar = AREA[q.conv ?? ""];
    if (ar) return t(`1${ar.big}＝${ar.rate}${ar.small}だよ。`, `${q.a}${ar.big}は、1${ar.big}の${q.a}こ分だね。`, `${ar.rate}×${q.a}を考えよう。`);
    return t(`1cm²の正方形が、いくつならぶかを考えよう。`, `たてに${q.a}こ、よこに${q.b}こ。面積は、たて×よこ だね。`, `${q.a}×${q.b}（九九）を計算しよう。`);
  },
  explain: (q) => {
    if (q.conv === "back") return { text: `${q.a}×□＝${q.a * q.b}だから、□＝${q.a * q.b}÷${q.a}＝${q.b}。よこは${q.b}cmだよ。`, facts: [] };
    const ar = AREA[q.conv ?? ""];
    if (ar) return { text: `1${ar.big}＝${ar.rate}${ar.small}だから、${q.a}${ar.big}＝${q.a * ar.rate}${ar.small}だよ。`, facts: [] };
    return { text: `1cm²が、たて${q.a}こ×よこ${q.b}こならぶので、${q.a}×${q.b}＝${q.a * q.b}cm²だよ。`, facts: [] };
  },
};

/* ===== 時間（3年・5年・6年）：1分＝60秒、1時間＝60分を、小数や分数で ===== */
// a・b と conv で問題を決める。"ms"：a分b秒→秒（3年）。"dh"：0.a時間→分（5年、a は10倍）。"dm"：0.a分→秒。"fh"：b分のa時間→分（6年）。"fm"：b分のa分→秒
export const JIKAN: Record<string, { big: string; small: string; text: (q: Question) => string; ans: (q: Question) => number }> = {
  ms: { big: "分", small: "{秒|びょう}", text: (q) => `${q.a}分${q.b ? `${q.b}{秒|びょう}` : ""}`, ans: (q) => q.a * 60 + q.b },
  dh: { big: "時間", small: "分", text: (q) => `${dec(q.a)}時間`, ans: (q) => q.a * 6 },
  dm: { big: "分", small: "{秒|びょう}", text: (q) => `${dec(q.a)}分`, ans: (q) => q.a * 6 },
  fh: { big: "時間", small: "分", text: (q) => `${q.b}分の${q.a}時間`, ans: (q) => (60 / q.b) * q.a },
  fm: { big: "分", small: "{秒|びょう}", text: (q) => `${q.b}分の${q.a}分`, ans: (q) => (60 / q.b) * q.a },
};
export const jikan: UnitModule = {
  id: "jikan",
  grade: 3,
  name: "時間と{}{秒|びょう}",
  xpKind: "fact",
  levels: ["1分20秒＝□秒（3年）", "0.5時間＝□分（5年）", "4分の1時間＝□分（6年）"],
  dans: false,
  timed: () => true,
  slot: 2.2,
  maxLength: [3],
  skillOf: (q) => `jikan:${q.conv}`,
  itemOf: (q) => `jikan:${q.conv}:${q.a}:${q.b}`,
  parts: (q) => [`${JIKAN[q.conv!].text(q)}＝`, JIKAN[q.conv!].small],
  full: (q) => `${JIKAN[q.conv!].text(q)}＝${JIKAN[q.conv!].ans(q)}${JIKAN[q.conv!].small}`,
  answer: (q) => ({ kind: "int", value: JIKAN[q.conv!].ans(q) }),
  generate: (s, rng) => {
    if (s.level === 1) return rounds(range(1, 4).flatMap((a) => [0, 10, 15, 20, 30, 40, 45, 50].map((b): Question => ({ unit: "jikan", a, b, conv: "ms" }))), s.count, rng);
    if (s.level === 2) return rounds(["dh", "dm"].flatMap((conv) => [...range(1, 9), 15, 25].filter((a) => a % 10 !== 0).map((a): Question => ({ unit: "jikan", a, b: 0, conv }))), s.count, rng);
    const fr = [2, 3, 4, 5, 6].flatMap((b) => range(1, b - 1).map((a) => [a, b] as const));
    return rounds(["fh", "fm"].flatMap((conv) => fr.map(([a, b]): Question => ({ unit: "jikan", a, b, conv }))), s.count, rng);
  },
  hints: (q) => {
    const j = JIKAN[q.conv!];
    const one = `1${j.big}＝60${j.small}`;
    if (q.conv === "ms") return t(`${one}だね。`, `${q.a}${j.big}は、60×${q.a}＝${60 * q.a}${j.small}だね。`, `${60 * q.a}に${q.b}をたそう。`);
    if ((q.conv === "dh" || q.conv === "dm") && q.a >= 10) {
      const [w, f] = [Math.floor(q.a / 10), q.a % 10];
      return t(`${dec(q.a)}${j.big}を、${w}${j.big}と0.${f}${j.big}に分けて考えよう。`, `${w}${j.big}＝${60 * w}${j.small}。0.${f}${j.big}は、60を10こに分けた6が${f}こで${6 * f}${j.small}だね。`, `${60 * w}と${6 * f}をあわせよう。`);
    }
    if (q.conv === "dh" || q.conv === "dm") return t(`${one}だね。`, `${dec(q.a)}は、1を10こに分けた${q.a}こ分。60を10こに分けると6だね。`, `6×${q.a}を考えよう。`);
    return t(`${one}だね。`, `60を${q.b}こに分けると、60÷${q.b}＝${60 / q.b}だね。`, `${60 / q.b}が${q.a}こ分で、いくつかな？`);
  },
  explain: (q) => {
    const j = JIKAN[q.conv!];
    const ans = j.ans(q);
    if (q.conv === "ms") return { text: `60×${q.a}＝${60 * q.a}、${60 * q.a}＋${q.b}＝${ans}。答えは${ans}${j.small}だよ。`, facts: [] };
    if ((q.conv === "dh" || q.conv === "dm") && q.a >= 10) return { text: `${Math.floor(q.a / 10)}${j.big}＝${60 * Math.floor(q.a / 10)}${j.small}、0.${q.a % 10}${j.big}＝${6 * (q.a % 10)}${j.small}。あわせて${ans}${j.small}だよ。`, facts: [] };
    if (q.conv === "dh" || q.conv === "dm") return { text: `60を10こに分けると6。6×${q.a}＝${ans}だから、${ans}${j.small}だよ。`, facts: [] };
    return { text: `60÷${q.b}＝${60 / q.b}。${60 / q.b}×${q.a}＝${ans}だから、${ans}${j.small}だよ。`, facts: [] };
  },
};

import { TEACH } from "./teach";
import { DETAIL } from "./explain";
/** 教え方（ヒント・解説・つながり）は teach.ts のものを使う */
export const FUTURE_LIST: UnitModule[] = [kake2, waru10, shokake, showari, bunsu, oki, menseki, jikan, shotashi].map((u) => ({ ...u, ...TEACH[u.id], ...(DETAIL[u.id] ? { explain: DETAIL[u.id]! } : {}) }));
