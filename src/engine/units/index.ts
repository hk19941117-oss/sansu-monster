import type { UnitId, UnitModule } from "../types";
import { amari } from "./amari";
import { gyaku } from "./gyaku";
import { kuku } from "./kuku";
import { makeMix } from "./mix";
import { nanju } from "./nanju";
import { tani } from "./tani";
import { tokei } from "./tokei";
import { warizan } from "./warizan";
import { hikizan, tashizan } from "./written";
import { FUTURE_LIST } from "./future";

/** 画面に出す順。まぜこぜの中の番号もこの順なので、足す時は後ろに足す */
import { DETAIL3 } from "./detail3";
const list: UnitModule[] = [kuku, gyaku, warizan, amari, nanju, tashizan, hikizan, tani, tokei].map((u) => ({ ...u, ...(DETAIL3[u.id] ? { detail: DETAIL3[u.id]! } : {}) }));
const mirai = makeMix(FUTURE_LIST, "mirai", "{未来|みらい}の{}まぜこぜ", 4);
export const UNITS = Object.fromEntries([...list, makeMix(list), ...FUTURE_LIST, mirai].map((u) => [u.id, u])) as Record<UnitId, UnitModule>;
/** 未来の大陸（これから習う問題）の単元。画面に出す順 */
export const FUTURE: UnitId[] = [...FUTURE_LIST.map((u) => u.id), "mirai"];
