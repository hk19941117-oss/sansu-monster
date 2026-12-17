import type { Hint, PracticeSetting, Question, UnitModule } from "../types";
import { range, rounds } from "./pick";

type Conv = { big: string; small: string; rate: number; topic: 1 | 2 | 3 | 4; help: string };
/** 2・3年で学ぶ単位の組 */
export const CONVS: Record<string, Conv> = {
  "km-m": { big: "km", small: "m", rate: 1000, topic: 1, help: "1kmは、100mを10こつないだ長さだよ。" },
  "m-cm": { big: "m", small: "cm", rate: 100, topic: 1, help: "1mは、10cmを10こつないだ長さだよ。" },
  "cm-mm": { big: "cm", small: "mm", rate: 10, topic: 1, help: "ものさしの1cmの間に、小さいめもりはいくつ分あるかな？" },
  "t-kg": { big: "t", small: "kg", rate: 1000, topic: 2, help: "1tは、100kgが10こ分の{重|おも}さだよ。" },
  "kg-g": { big: "kg", small: "g", rate: 1000, topic: 2, help: "1kgは、100gが10こ分の{重|おも}さだよ。" },
  "L-dL": { big: "L", small: "dL", rate: 10, topic: 3, help: "1Lのますには、1dLのますで何ばい分入るかな？" },
  "L-mL": { big: "L", small: "mL", rate: 1000, topic: 3, help: "1Lは、100mLが10こ分のかさだよ。" },
  "dL-mL": { big: "dL", small: "mL", rate: 100, topic: 3, help: "1dLは、10mLが10こ分のかさだよ。" },
  "h-min": { big: "時間", small: "分", rate: 60, topic: 4, help: "時計の長いはりが1まわりすると、何分かな？" },
  "min-s": { big: "分", small: "{秒|びょう}", rate: 60, topic: 4, help: "時計の{秒|びょう}しんが1まわりすると、何{秒|びょう}かな？" },
};
const of = (q: Question) => CONVS[q.conv!];
const back = (q: Question) => q.blank === "front";

function generate(s: PracticeSetting, rng: () => number): Question[] {
  const topics = s.dans.length ? s.dans : [1, 2, 3, 4];
  const rest = (rate: number) => (rate === 1000 ? [50, 80, ...range(1, 9).map((n) => n * 100)] : rate === 100 ? [5, 8, 20, 35, 40, 60, 75, 90] : rate === 10 ? range(1, 9) : [5, 10, 15, 20, 30, 40, 50]);
  const all = Object.entries(CONVS)
    .filter(([, c]) => topics.includes(c.topic))
    .flatMap(([conv, c]): Question[] => {
      const top = c.rate === 60 ? 5 : 9;
      if (s.level === 1) return range(1, top).map((a) => ({ unit: "tani", a, b: 0, conv }));
      if (s.level === 2) return range(2, top).map((a) => ({ unit: "tani", a, b: 0, conv, blank: "front" }));
      return range(1, c.rate === 60 ? 2 : 4).flatMap((a) => rest(c.rate).map((b) => ({ unit: "tani" as const, a, b, conv })));
    });
  return rounds(all, s.count, rng);
}

function hints(q: Question): Hint[] {
  const { big, small, rate, help } = of(q);
  const { a, b } = q;
  const one = `1${big}＝${rate}${small}`;
  const t = (...xs: string[]): Hint[] => xs.map((text) => ({ text, facts: [] }));
  const before = `${a - 1}${big}で${(a - 1) * rate}${small}だね。`;
  if (b > 0) return t(`${a}${big}と${b}${small}に分けて考えよう。`, a === 1 ? `${one}だね。` : `${one}だから、${a}${big}＝${a * rate}${small}だね。`, `${a * rate}＋${b}は、いくつかな？`);
  if (back(q)) return t(help, `${one}だよ。${a * rate}${small}は、${rate}${small}が何こ分かな？`, `${before}あと${rate}${small}で、${a * rate}${small}になるよ。`);
  if (a > 1) return t(help, `${one}だよ。${a}${big}は、${rate}${small}が${a}こ分だね。`, `${before}そこに${rate}${small}をたすと、いくつかな？`);
  if (rate === 60) return t(help, `30${small}の、2つ分だよ。`, `30＋30は、いくつかな？`);
  if (rate === 10) return t(help, `5${small}の、2つ分だよ。`, `5＋5は、いくつかな？`);
  return t(help, `1のうしろに、0が${rate === 100 ? 2 : 3}つつく数だよ。`, `${rate / 10}が10こ{集|あつ}まると、いくつかな？`);
}

const full = (q: Question) => {
  const { big, small, rate } = of(q);
  return back(q) ? `${q.a * rate}${small}＝${q.a}${big}` : `${q.a}${big}${q.b ? `${q.b}${small}` : ""}＝${q.a * rate + q.b}${small}`;
};

export const tani: UnitModule = {
  id: "tani",
  grade: 3,
  name: "{単位|たんい}",
  xpKind: "fact",
  levels: ["3km＝□m", "3000m＝□km", "1km200m＝□m"],
  dans: false,
  topics: ["長さ", "{重|おも}さ", "かさ", "時間"],
  timed: () => true,
  slot: 2.7,
  skillOf: (q) => `tani:${q.conv}:${q.b > 0 ? "mix" : back(q) ? "up" : "down"}`,
  itemOf: (q) => `tani:${q.conv}:${q.blank ?? ""}:${q.a}:${q.b}`,
  parts: (q) => {
    const { big, small, rate } = of(q);
    return back(q) ? [`${q.a * rate}${small}＝`, big] : [`${q.a}${big}${q.b ? `${q.b}${small}` : ""}＝`, small];
  },
  full,
  answer: (q) => ({ kind: "int", value: back(q) ? q.a : q.a * of(q).rate + q.b }),
  generate,
  hints,
  explain: (q) => {
    const { big, small, rate } = of(q);
    const one = `1${big}＝${rate}${small}`;
    if (q.b > 0) return { text: `${q.a}${big}＝${q.a * rate}${small}。${q.a * rate}＋${q.b}＝${q.a * rate + q.b}だから、${full(q)}だよ。`, facts: [] };
    return { text: q.a === 1 && !back(q) ? `${one}だよ。おぼえておこう。` : `${one}だから、${full(q)}だよ。`, facts: [] };
  },
};
