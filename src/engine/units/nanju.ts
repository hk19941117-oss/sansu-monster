import type { Hint, PracticeSetting, Question, UnitModule } from "../types";
import { range, rounds } from "./pick";

const unitOf = (n: number) => (n % 100 === 0 ? 100 : n % 10 === 0 ? 10 : 1);

function generate(s: PracticeSetting, rng: () => number): Question[] {
  const make = (x: number, y: number) => range(2, 9).flatMap((a) => range(2, 9).map((b): Question => ({ unit: "nanju", a: a * x, b: b * y })));
  return rounds(s.level === 1 ? make(10, 1) : s.level === 2 ? make(100, 1) : [...make(1, 10), ...make(10, 10)], s.count, rng);
}

function hints({ a, b }: Question): Hint[] {
  const [u, v] = [unitOf(a), unitOf(b)];
  const [x, y] = [a / u, b / v];
  const t = (...xs: string[]): Hint[] => xs.map((text) => ({ text, facts: [] }));
  if (v === 1) return t(`${a}は、${u}が${x}こだね。`, `${u}が、${x}×${y}＝${x * y}こ分になるよ。`, `${u}が${x * y}こで、いくつかな？`);
  if (u === 1) return t(`${b}は、10が${y}こだね。`, `${x}×${y}＝${x * y}だね。`, `${x * y}を10{倍|ばい}すると、いくつかな？`);
  return t(`${a}は10が${x}こ、${b}は10が${y}こだね。`, `${x}×${y}＝${x * y}だね。`, `${x * y}を、10{倍|ばい}して、もう1回10{倍|ばい}するよ。`);
}

export const nanju: UnitModule = {
  id: "nanju",
  grade: 3,
  name: "何十・何百の{}かけ算",
  xpKind: "fact",
  levels: ["20×3など", "300×4など", "20×30など"],
  dans: false,
  timed: () => true,
  slot: 2.7,
  skillOf: ({ a, b }) => `nanju:${unitOf(a)}x${unitOf(b)}`,
  itemOf: ({ a, b }) => `nanju:${a}x${b}`,
  parts: ({ a, b }) => [`${a}×${b}＝`, ""],
  full: ({ a, b }) => `${a}×${b}＝${a * b}`,
  answer: ({ a, b }) => ({ kind: "int", value: a * b }),
  generate,
  hints,
  explain: ({ a, b }) => {
    const [u, v] = [unitOf(a), unitOf(b)];
    const [x, y] = [a / u, b / v];
    const zeros = u * v === 10 ? "0を1つ" : "0を2つ";
    return { text: `${x}×${y}＝${x * y}。そのうしろに${zeros}つけて、${a}×${b}＝${a * b}だよ。`, facts: [] };
  },
};
