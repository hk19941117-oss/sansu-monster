import type { Answer } from "./types";

/** 入力欄の文字を答えに直す。答えとして読めない時は null（誤答としては数えない） */
export function parseInt10(raw: string): Answer | null {
  const s = raw.trim().replace(/[０-９]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0xfee0));
  return /^\d{1,4}$/.test(s) ? { kind: "int", value: Number(s) } : null;
}
export const isCorrect = (expected: Answer, given: Answer) => expected.kind === given.kind && expected.value === given.value;
