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

/** 画面に出す順。まぜこぜの中の番号もこの順なので、足す時は後ろに足す */
const list = [kuku, gyaku, warizan, amari, nanju, tashizan, hikizan, tani, tokei];
export const UNITS = Object.fromEntries([...list, makeMix(list)].map((u) => [u.id, u])) as Record<UnitId, UnitModule>;
