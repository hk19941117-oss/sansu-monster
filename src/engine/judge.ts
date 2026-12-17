import type { Answer } from "./types";

/** 入力欄の文字を答えに直す。答えとして読めない時は null（誤答としては数えない） */
export function parseInt10(raw: string): Answer | null {
  const s = raw.trim().replace(/[０-９]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0xfee0));
  return /^\d{1,4}$/.test(s) ? { kind: "int", value: Number(s) } : null;
}
export const isCorrect = (expected: Answer, given: Answer) =>
  expected.kind === given.kind && expected.value === given.value && (expected.kind !== "pair" || given.kind !== "pair" || expected.second === given.second);

/** 答えの欄の文字を、まとめて1つの答えにする。空の欄があれば null */
export function parseAll(raws: string[]): Answer | null {
  const xs = raws.map(parseInt10);
  if (xs.some((x) => !x)) return null;
  return xs.length === 1 ? xs[0] : { kind: "pair", value: xs[0]!.value, second: xs[1]!.value };
}
/** 記録用の数。欄が2つの時は「1つ目×100＋2つ目」 */
export const encode = (a: Answer) => (a.kind === "pair" ? a.value * 100 + a.second : a.value);
export const fieldsOf = (a: Answer) => (a.kind === "pair" ? [a.value, a.second] : [a.value]).map(String);
