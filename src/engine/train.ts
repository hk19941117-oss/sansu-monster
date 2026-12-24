import { GAME } from "../config/game";
import { maxHpOf } from "./battle";
import type { UnitId } from "./types";

/**
 * しゅぎょう（練習モード）のごほうび。
 * ・練習で正解するたびに、その単元の「しゅぎょう」が1つたまる。
 * ・単元ごとに、こうげき・まもり・たいりょくのどれかが上がる（かけ算の仲間はこうげき、わり算の仲間はまもり、ほかはたいりょく）。
 * ・同じ単元をしゅぎょうすると、その単元の「わざ」をおぼえる。バトルで正解するとわざゲージがたまり、満タンで自分でボタンをおして正解すると、その単元のわざが出て大ダメージ。
 */
export type Stat = "atk" | "def" | "hp";
export const STAT_NAME: Record<Stat, string> = { atk: "こうげき", def: "まもり", hp: "たいりょく" };

/** 単元ごとに上がる力と、わざの名前 */
export const TRAIN: Record<UnitId, { stat: Stat; waza: string }> = {
  kuku: { stat: "atk", waza: "くくスラッシュ" },
  gyaku: { stat: "atk", waza: "さかさまブレード" },
  nanju: { stat: "atk", waza: "ゼロゼロキャノン" },
  warizan: { stat: "def", waza: "わりわりカッター" },
  amari: { stat: "def", waza: "あまりブーメラン" },
  tashizan: { stat: "hp", waza: "たしざんウェーブ" },
  hikizan: { stat: "hp", waza: "ひきざんブリザード" },
  tani: { stat: "hp", waza: "たんいドリル" },
  tokei: { stat: "hp", waza: "タイムストップ" },
  mix: { stat: "atk", waza: "まぜこぜストーム" },
  // 未来の大陸（これから習う問題）
  kake2: { stat: "atk", waza: "ダブルスラッシュ" },
  waru10: { stat: "def", waza: "ゼロわりシールド" },
  shokake: { stat: "atk", waza: "てんてんアロー" },
  showari: { stat: "def", waza: "てんてんシールド" },
  bunsu: { stat: "hp", waza: "ぶんすうフラワー" },
  oki: { stat: "atk", waza: "メガトンパンチ" },
  menseki: { stat: "hp", waza: "スクエアウォール" },
  jikan: { stat: "hp", waza: "クロノスフィア" },
  shotashi: { stat: "hp", waza: "てんてんウェーブ" },
  mirai: { stat: "atk", waza: "みらいのつるぎ" },
};

export type Train = Partial<Record<UnitId, number>>;

/** 力のレベル（0〜max）と、次のレベルまでの数 */
export function statOf(train: Train | undefined, stat: Stat): { level: number; into: number; need: number } {
  const { per, max } = GAME.train;
  const sum = Object.entries(train ?? {}).reduce((n, [u, c]) => n + (TRAIN[u as UnitId]?.stat === stat ? (c ?? 0) : 0), 0);
  const level = Math.min(max, Math.floor(sum / per));
  return { level, into: level === max ? per : sum - level * per, need: per };
}

/** わざのレベル（0 はまだおぼえていない）と、次のレベルまでの数 */
export function wazaOf(train: Train | undefined, unit: UnitId): { level: number; count: number; next: number | null } {
  const count = train?.[unit] ?? 0;
  const steps = GAME.train.waza;
  const level = steps.filter((n) => count >= n).length;
  return { level, count, next: steps[level] ?? null };
}

/** バトルで使う力：自分のこうげきの倍率、受けるダメージの倍率、ふえるHP、単元ごとのわざの倍率 */
export type Power = { atk: number; def: number; hp: number; waza: Partial<Record<UnitId, number>> };
export function powerOfTrain(train: Train | undefined): Power {
  const t = GAME.train;
  const waza: Partial<Record<UnitId, number>> = {};
  for (const u of Object.keys(TRAIN) as UnitId[]) {
    const lv = wazaOf(train, u).level;
    if (lv > 0) waza[u] = t.wazaPower[lv - 1];
  }
  return {
    atk: 1 + t.atkStep * statOf(train, "atk").level,
    def: 1 - t.defStep * statOf(train, "def").level,
    hp: t.hpStep * statOf(train, "hp").level,
    waza,
  };
}

/** 自分のHPの最大：レベルで決まる分に、たいりょくの分を足す */
export const myMaxOf = (level: number, train: Train | undefined) => maxHpOf(level) + powerOfTrain(train).hp;
