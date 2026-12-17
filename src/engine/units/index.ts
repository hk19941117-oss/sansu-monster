import type { UnitId, UnitModule } from "../types";
import { gyaku } from "./gyaku";
import { kuku } from "./kuku";
import { tani } from "./tani";
import { warizan } from "./warizan";
import { hikizan, tashizan } from "./written";

/** 画面に出す順 */
export const UNITS: Record<UnitId, UnitModule> = { kuku, gyaku, warizan, tashizan, hikizan, tani };
