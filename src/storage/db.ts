import type { Theme } from "../ui/Skins";
import type { HeroLook } from "../ui/heroSvg";
import Dexie, { type EntityTable } from "dexie";
import { GAME } from "../config/game";
import { battleOf, gaugeNeedOf, maxHpOf, optsOf, teamDmgOf, type Foe, type Member } from "../engine/battle";
import { BRANCHES, canGrow, judge, type Branch, type Judgement } from "../engine/evolve";
import { equipped, GEAR_BY_ID, ownedGear, type Equip, type GearCtx, type HelmLook, type ShieldLook, type WeaponLook } from "../engine/gear";
import { GOLD, questBoard, weekOf, weekliesOf } from "../engine/quests";
import { doneSets, doneSetsBefore } from "../engine/collections";
import { friendGrowthOf, growthOf, localDay, xpFor, type Stage } from "../engine/progress";
import { playedToday, restOf, type Rest } from "../engine/rest";
import { bondOf, type Bond } from "../engine/bond";
import { masteryOf, weakOf, type Mastery } from "../engine/mastery";
import { trendOf, type TrendBar } from "../engine/trend";
import { towerQuestions } from "../engine/tower";
import { afterFloor, DUNGEONS, foeLevelOf, isOpen, dungeonOf, fightSetting, newRun, placeOf, rankOf, step, trueSetting, type Dir, type FloorResult, type Run, type StepEvent } from "../engine/adventure";
import type { Outcome, PracticeSetting, Question, UnitId } from "../engine/types";
import { UNITS } from "../engine/units";
import { ENEMIES, ENEMY_IDS, NEXT, SPECIES, type EnemyId, type SpeciesId } from "../monsters/catalog";
import { THINGS } from "../monsters/things";
import { myMaxOf, powerOfTrain, type Train } from "../engine/train";

export const DATA_VERSION = 3;
const PROFILE = "p1"; // 将来の複数利用に備えて、最初から全記録に持たせる

export type Attempt = {
  id: string;
  profileId: string;
  monsterId: string;
  sessionId: string;
  at: string;
  day: string;
  unit: UnitId;
  skill: string;
  level: number;
  question: Question;
  inputs: number[];
  outcome: Outcome;
  hintSteps: number;
  source: "practice";
  selfSolvedLater: boolean;
  elapsedMs: number | null;
  xp: number;
  /** 解説を見たあとに出し直した問題への解答 */
  again: boolean;
  /** 時間切れで終わった問題（解説を見たのと同じあつかい） */
  timedOut?: boolean;
  /** 答えている時間の合計（ミリ秒）。仲良し度に使う */
  activeMs?: number;
  /** わざが出た答え */
  waza?: boolean;
  /** 冒険：時間で区切る ターンの 番号 */
  turn?: number;
};
export type Session = {
  id: string;
  profileId: string;
  monsterId: string;
  startedAt: string;
  endedAt: string | null;
  setting: PracticeSetting;
  questions: Question[];
  index: number;
  xpBefore: number;
  enemy: EnemyId;
  myMax: number;
  /** 冒険で、前の階から持ちこしたHP */
  myStart?: number;
  /** 勝ったあと、仲間になりたがっている相手。answered：はい・いいえを答えた */
  invite?: EnemyId;
  inviteAnswered?: boolean;
  /** このバトルのあとで進化した仲間 */
  friendEvolved?: { from: EnemyId; to: EnemyId };
  /** いっしょに たたかった仲間の レベルが上がった時 */
  friendLevelUp?: { id: EnemyId; level: number };
  /** 冒険のダンジョンの強さ（★）。0 か なし が1周目 */
  rank?: number;
  /** 冒険（ターン制）：手持ちと、相手の レベル・属性、はじめに うけていた ダメージ */
  team?: Member[];
  foe?: Foe;
  teamDmg?: Record<string, number>;
  /** 冒険：おわった ターンの数（ターンの おわりに 相手が こうげきする） */
  turns?: number;
  /** 冒険の5階（ボス） */
  boss?: boolean;
  /** しゅぎょうで上がった力（始めた時のまま使う）。こうげき・まもりの倍率と、わざの倍率 */
  atk?: number;
  def?: number;
  waza?: Partial<Record<UnitId, number>>;
  /** ボスの真の姿とのバトル */
  trueBoss?: boolean;
};
export type Monster = {
  id: string;
  profileId: string;
  species: SpeciesId;
  xp: number;
  startedAt: string;
  completedAt: string | null;
  seenStage: Stage;
  /** 成長期の学び方。成長期になる前はない */
  branch?: Branch;
  /** 仲間になったモンスター（出会った順） */
  friends?: EnemyId[];
  /** きょうのたまごが かえった日と、うまれたモンスター */
  dailyEggs?: Record<string, EnemyId>;
  /** バトルと洞くつで、代わりに出る仲間。なしなら自分のモンスター */
  partner?: EnemyId | null;
  /** 仲間の経験値（いっしょにたたかった時にたまる。進化すると0から） */
  friendXp?: Record<string, number>;
  /** 仲間の経験値の合計（レベルを決める。進化しても 引きつぐ） */
  friendTotal?: Record<string, number>;
  /** しゅぎょう（練習モード）で正解した数。単元ごと */
  train?: Train;
  /** 冒険の手持ち（自分のモンスターと いっしょに たたかう 仲間。2体まで）。前の版の 記録 */
  party?: EnemyId[];
  /** 冒険の手持ち（3体まで、出る順）。"me" は さいしょの モンスター。入れなくても よい */
  lineup?: string[];
};

/** 冒険の手持ちの 仲間（いま 仲間のものだけ。えらんでいない時は「いっしょ」の仲間） */
export function partyOf(m: Monster): EnemyId[] {
  const friends = m.friends ?? [];
  const picked = (m.party ?? []).filter((f) => friends.includes(f));
  if (picked.length) return [...new Set(picked)].slice(0, GAME.team.size - 1);
  return m.partner && friends.includes(m.partner) ? [m.partner] : [];
}
/** 冒険の手持ちの 顔ぶれ（出る順）。"me" は さいしょの モンスター。えらんでいない時は さいしょの モンスター＋仲間 */
export function lineupOf(m: Monster): string[] {
  const friends = m.friends ?? [];
  if (!m.lineup) return ["me", ...partyOf(m)];
  const ids = [...new Set(m.lineup.filter((id) => id === "me" || friends.includes(id as EnemyId)))].slice(0, GAME.team.size);
  return ids.length ? ids : ["me"];
}
/** 冒険の手持ち */
export function teamOf(m: Monster): Member[] {
  return lineupOf(m).map((id): Member => {
    if (id === "me") {
      const level = growthOf(m.xp).level;
      return { id: "me", level, element: SPECIES[m.species].type, max: myMaxOf(level, m.train), me: true };
    }
    const f = id as EnemyId;
    const lv = friendGrowthOf(friendTotalOf(m, f)).level;
    return { id: f, level: lv, element: ENEMIES[f].element, max: maxHpOf(lv) };
  });
}
/** 仲間の経験値の合計（前の版で ためた friendXp も ふくめる） */
export const friendTotalOf = (m: Pick<Monster, "friendTotal" | "friendXp">, id: string) => m.friendTotal?.[id] ?? m.friendXp?.[id] ?? 0;
export type LegendState = { level: number; levelOk: boolean; others: { branch: Branch; score: number; ok: boolean }[]; ready: boolean };
export type Evolution = {
  id: string;
  monsterId: string;
  at: string;
  from: string;
  to: string;
  kind: "normal";
  /** judge：判定に使った数・点・目安値をそのまま残す。あとで目安値を変えても、過去の理由は変わらない。picked：児童が選んだ時の学び方 */
  evidence: { questions: number; days: number; judge?: Judgement; picked?: Branch };
};
export type Settings = {
  id: "main";
  ruby: boolean;
  motion: boolean;
  last: PracticeSetting | null;
  theme?: Theme;
  hero?: HeroLook;
  title?: string | null;
  /** ギルドの依頼で ためた ゴールド */
  gold?: number;
  /** もらった依頼のほうしゅう（"2026-12-24|self"・"W2026-12-21|days3" など） */
  quests?: string[];
  /** どうぐやで 買った そうび */
  bought?: string[];
  /** 一度 コンプリートした ずかんの セット（あとで モンスターが ふえても、もらった ものは なくならない） */
  setsEver?: string[];
  /** つけている そうび */
  equip?: Equip;
  /** BGM・効果音（なしなら オン） */
  bgm?: boolean;
  sfx?: boolean;
  /** お知らせずみの そうび */
  gearSeen?: string[];
  /** 冒険の 章（2：ターン制の 第2章）。chapterNews：第2章の はじまりの お知らせ（まだ 見ていない時） */
  chapter?: number;
  chapterNews?: ChapterNews | null;
  /** 新年の あいさつを 見た 年 */
  newYearSeen?: number;
};
/** 第2章の はじまり：第1章で あつめた メダル・真のメダルと、もらった ゴールド */
export type ChapterNews = { medals: number; trues: number; gold: number };
const C1 = "c1:";
type Meta = { key: string; value: string | number };

export class AppDB extends Dexie {
  attempts!: EntityTable<Attempt, "id">;
  sessions!: EntityTable<Session, "id">;
  monsters!: EntityTable<Monster, "id">;
  evolutions!: EntityTable<Evolution, "id">;
  settings!: EntityTable<Settings, "id">;
  meta!: EntityTable<Meta, "key">;
  adventure!: EntityTable<Run, "id">;
  constructor(name = "sansu-monster.main") {
    super(name);
    // 版を上げる時は、この下に version(2).stores().upgrade() を足す。既存の行は消さない
    this.version(1).stores({
      attempts: "id, sessionId, monsterId, skill, day, [skill+day]",
      sessions: "id, startedAt",
      monsters: "id, startedAt",
      evolutions: "id, monsterId",
      settings: "id",
      meta: "key",
    });
    // 版2：バトルを追加。それまでの記録には、足りない項目だけを補う
    this.version(2).upgrade(async (tx) => {
      await tx.table("attempts").toCollection().modify((a: Partial<Attempt>) => {
        a.again ??= false;
      });
      await tx.table("sessions").toCollection().modify((s: Partial<Session>) => {
        s.enemy ??= ENEMY_IDS[0];
        s.myMax ??= maxHpOf(1);
      });
      await tx.table("meta").put({ key: "dataVersion", value: 2 });
    });
    // 版3：冒険の進み具合を足す。今までの記録はそのまま
    this.version(3)
      .stores({ adventure: "id" })
      .upgrade(async (tx) => {
        await tx.table("meta").put({ key: "dataVersion", value: 3 });
      });
    this.on("populate", () => {
      this.meta.add({ key: "dataVersion", value: DATA_VERSION });
    });
  }
}

/** しゅぎょうの力を、バトルの記録に写す（力がなければ何も書かない） */
function trainOpts(train: Train | undefined): Pick<Session, "atk" | "def" | "waza"> {
  const p = powerOfTrain(train);
  return { ...(p.atk !== 1 ? { atk: p.atk } : {}), ...(p.def !== 1 ? { def: p.def } : {}), ...(Object.keys(p.waza).length ? { waza: p.waza } : {}) };
}

export const DEFAULT_SETTINGS: Settings = { id: "main", ruby: true, motion: true, last: null, theme: "standard" };
let seq = 0;
const newId = (p: string, now: Date) => `${p}-${now.getTime().toString(36)}-${(seq++).toString(36)}${Math.random().toString(36).slice(2, 6)}`;

/** きょうのたまご。その日に正解した数で育ち、need で かえって仲間になる */
export type DailyEgg = { day: string; id: EnemyId; count: number; need: number; hatched: boolean };
export type Snapshot = {
  /** つけている そうびの見た目・新しく手に入れた そうび・受けとれる依頼の数・伝説になれるか */
  gear: { weapon?: WeaponLook; shield?: ShieldLook | null; helm?: HelmLook | null };
  newGear: string[];
  questReady: number;
  legendReady: boolean;
  monster: Monster | null; open: Session | null; settings: Settings; playedToday: boolean; restUntil: number | null; rest: Rest | null; playedMin: number; growReady: boolean; bond: Bond; weak: number; daily: DailyEgg | null };

export class Store {
  constructor(readonly db = new AppDB()) {}

  async load(now = new Date()): Promise<Snapshot> {
    const [monster, latest, settings] = await Promise.all([
      this.db.monsters.orderBy("startedAt").last(),
      this.db.sessions.orderBy("startedAt").last(),
      this.db.settings.get("main"),
    ]);
    return {
      monster: monster ?? null,
      open: latest && !latest.endedAt && latest.index < latest.questions.length ? latest : null,
      settings: { ...DEFAULT_SETTINGS, ...settings },
      playedToday: !!latest?.endedAt && localDay(new Date(latest.endedAt)) === localDay(now),
      ...(await this.restState(now)),
      growReady: monster ? await this.growReady(monster) : false,
      bond: bondOf(monster ? await this.db.attempts.where("monsterId").equals(monster.id).toArray() : []),
      weak: weakOf(masteryOf(await this.db.attempts.toArray(), localDay(now)), GAME.weakMax).length,
      daily: monster ? await this.dailyEgg(monster, now) : null,
      ...(await this.extras(monster ?? null, { ...DEFAULT_SETTINGS, ...settings }, now)),
    };
  }

  /** ホームに出す、そうび・依頼・伝説 */
  private async extras(monster: Monster | null, st: Settings, now: Date) {
    const own = ownedGear(await this.gearCtx(monster));
    const eq = equipped(st.equip, own);
    const { board } = await this.guild(now);
    if (!st.gearSeen) await this.saveSettings({ ...(await this.settingsNow()), gearSeen: [...own] });
    const ready = [...board.daily, board.weekly].filter((q) => q.done && !q.claimed).length + (board.allDone && !board.allClaimed ? 1 : 0);
    return {
      gear: { weapon: eq.weapon.look, shield: eq.shield?.look ?? null, helm: eq.helm?.look ?? null },
      // はじめて見る時は、いま もっている物を「見た」にする（お知らせは 新しく手に入れた物だけ）
      newGear: st.gearSeen ? [...own].filter((id) => !st.gearSeen!.includes(id)) : [],
      questReady: ready,
      legendReady: monster ? !!(await this.legendState(monster))?.ready : false,
    };
  }

  /** 新しく手に入れた そうびを「見た」にする */
  async seeGear(): Promise<void> {
    const st = await this.settingsNow();
    const own = ownedGear(await this.gearCtx((await this.db.monsters.orderBy("startedAt").last()) ?? null));
    await this.saveSettings({ ...st, gearSeen: [...new Set([...(st.gearSeen ?? []), ...own])] });
  }

  /** つける そうびを えらぶ */
  async setEquip(equip: Equip): Promise<void> {
    const st = await this.settingsNow();
    await this.saveSettings({ ...st, equip });
  }

  /**
   * きょうのたまご。中みは日ごとに決まり（同じ日なら何回開いても同じ）、まだ仲間でない1だんめのモンスターから選ぶ。
   * その日に、どこで正解しても育つ
   */
  async dailyEgg(m: Monster, now = new Date()): Promise<DailyEgg | null> {
    const day = localDay(now);
    const hatched = m.dailyEggs?.[day];
    const evolved = new Set(Object.values(NEXT));
    const pool = THINGS.map((t) => t.id).filter((id) => !evolved.has(id) && !(m.friends ?? []).includes(id));
    const id = hatched ?? (pool.length ? pool[hashOf(day + m.id) % pool.length] : null);
    if (!id) return null;
    const today = await this.db.attempts.where("day").equals(day).toArray();
    const count = today.filter((a) => a.monsterId === m.id && a.outcome !== "explained").length;
    return { day, id, count, need: GAME.dailyEgg, hatched: !!hatched };
  }

  /** きょうのたまごを かえす。正解が足りない時と、もうかえした日は何もしない */
  async hatchDaily(now = new Date()): Promise<EnemyId | null> {
    const { db } = this;
    return db.transaction("rw", db.monsters, db.attempts, async () => {
      const m = await db.monsters.orderBy("startedAt").last();
      if (!m) return null;
      const egg = await this.dailyEgg(m, now);
      if (!egg || egg.hatched || egg.count < egg.need) return null;
      await db.monsters.update(m.id, { dailyEggs: { ...(m.dailyEggs ?? {}), [egg.day]: egg.id }, friends: [...new Set([...(m.friends ?? []), egg.id])] });
      return egg.id;
    });
  }

  async settingsNow(): Promise<Settings> {
    return { ...DEFAULT_SETTINGS, ...(await this.db.settings.get("main")) };
  }

  /** ギルド：きょうと今週の依頼、ゴールド */
  async guild(now = new Date()) {
    const day = localDay(now);
    const week = weekOf(day);
    const xs = await this.db.attempts.where("day").aboveOrEqual(week < day ? week : day).toArray();
    const st = await this.settingsNow();
    const runs = await this.runs();
    const mirai = isOpen(runs, DUNGEONS.findIndex((d) => d.land === "mirai"));
    return { board: questBoard(day, xs, st.quests ?? [], mirai), gold: st.gold ?? 0 };
  }

  /** 依頼のほうしゅうを もらう。たっせいしていない・もらった ものは 何もしない */
  /** みんなでボス などの ごほうびの ゴールド */
  async addGold(n: number): Promise<void> {
    const st = await this.settingsNow();
    await this.saveSettings({ ...st, gold: (st.gold ?? 0) + n });
  }
  async claimQuest(key: string, now = new Date()): Promise<number> {
    const { board } = await this.guild(now);
    const q = [...board.daily, board.weekly].find((x) => x.key === key);
    const ok = q ? q.done && !q.claimed : key === board.allKey && board.allDone && !board.allClaimed;
    if (!ok) return 0;
    const gold = q ? q.gold : GOLD.allDaily;
    const st = await this.settingsNow();
    await this.saveSettings({ ...st, gold: (st.gold ?? 0) + gold, quests: [...(st.quests ?? []), key] });
    return gold;
  }

  /** そうびの材料（冒険・ずかん・依頼・伝説・買ったもの） */
  async gearCtx(monster?: Monster | null): Promise<GearCtx> {
    const st = await this.settingsNow();
    const m = monster === undefined ? await this.db.monsters.orderBy("startedAt").last() : monster;
    const c1 = await this.chapter1Runs();
    const seen = await this.seen();
    const now = doneSets(seen);
    // さいしょの 1回は、モンスターが ふえる前に コンプリートしていた セットも 記録する
    const sets = [...new Set([...(st.setsEver ?? doneSetsBefore(seen)), ...now])];
    if (!st.setsEver || sets.length > st.setsEver.length) await this.db.settings.put({ ...st, setsEver: sets });
    return { runs: await this.everRuns(), bought: st.bought ?? [], sets, weeklies: weekliesOf(st.quests ?? []), legend: m?.seenStage === "legend", chapter1: Object.values(c1).filter((r) => r.medal).length };
  }

  /** どうぐやで買う。ゴールドが たりない・もう もっている時は false */
  async buy(id: string): Promise<boolean> {
    const g = GEAR_BY_ID[id];
    if (!g || g.src.kind !== "shop") return false;
    const st = await this.settingsNow();
    if ((st.bought ?? []).includes(id) || (st.gold ?? 0) < g.src.price) return false;
    await this.saveSettings({ ...st, gold: (st.gold ?? 0) - g.src.price, bought: [...(st.bought ?? []), id] });
    return true;
  }

  /** 伝説のすがた：成長期になってからの記録で、ほかの2つの学び方も点がとれていて、レベルが足りていれば なれる */
  async legendState(m: Monster): Promise<LegendState | null> {
    if (m.seenStage !== "growth" || !m.branch) return null;
    const grew = (await this.db.evolutions.get(`${m.id}:growth`))?.at ?? "";
    const own = (await this.db.attempts.where("monsterId").equals(m.id).toArray()).filter((a) => a.at >= grew);
    const scores = judge(own).scores;
    const level = growthOf(m.xp).level;
    const others = BRANCHES.filter((b) => b !== m.branch).map((b) => ({ branch: b, score: Math.round(scores[b] ?? 0), ok: (scores[b] ?? 0) >= GAME.legend.score }));
    return { level, levelOk: level >= GAME.legend.level, others, ready: level >= GAME.legend.level && others.every((o) => o.ok) };
  }

  /** 伝説のすがたになる。なれない時は null */
  async becomeLegend(monsterId: string, now = new Date()): Promise<Monster | null> {
    const m = await this.db.monsters.get(monsterId);
    if (!m) return null;
    if (m.seenStage === "legend") return m;
    if (!(await this.legendState(m))?.ready) return null;
    await this.db.evolutions.put({ id: `${monsterId}:legend`, monsterId, at: now.toISOString(), from: `growth:${m.branch}`, to: `legend:${m.branch}`, kind: "normal" } as Evolution);
    await this.db.monsters.update(monsterId, { seenStage: "legend" });
    return { ...m, seenStage: "legend" };
  }

  /** 休けい・夜の お休みタイム・1日の上限。お休み中なら、終わる時こく（ミリ秒） */
  async restUntil(now = new Date()): Promise<number | null> {
    return (await this.restState(now)).rest?.until ?? null;
  }
  async restState(now = new Date()): Promise<{ restUntil: number | null; rest: Rest | null; playedMin: number }> {
    const since = localDay(new Date(now.getTime() - 86_400_000));
    const xs = await this.db.attempts.where("day").aboveOrEqual(since).toArray();
    const times = xs.map((a) => Date.parse(a.at)).sort((a, b) => a - b);
    const rest = restOf(times, now);
    return { restUntil: rest?.until ?? null, rest, playedMin: Math.floor(playedToday(times, now) / 60_000) };
  }

  async saveSettings(s: Settings) {
    await this.db.settings.put(s);
  }

  async chooseEgg(species: SpeciesId, now = new Date()): Promise<Monster> {
    const m: Monster = { id: newId("m", now), profileId: PROFILE, species, xp: 0, startedAt: now.toISOString(), completedAt: null, seenStage: "egg" };
    await this.db.monsters.add(m);
    return m;
  }

  async startSession(monster: Monster, setting: PracticeSetting, rng = Math.random, now = new Date(), given?: Question[], extra: { enemy?: EnemyId; myStart?: number; boss?: boolean; rank?: number; trueBoss?: boolean; team?: Member[]; foe?: Foe; teamDmg?: Record<string, number> } = {}): Promise<Session> {
    // 前と同じ相手が続けて出ないようにする
    const prev = (await this.db.sessions.orderBy("startedAt").last())?.enemy;
    const enemies = ENEMY_IDS.filter((e) => e !== prev);
    const s: Session = {
      id: newId("s", now),
      profileId: PROFILE,
      monsterId: monster.id,
      startedAt: now.toISOString(),
      endedAt: null,
      setting,
      questions: given ?? UNITS[setting.unit].generate(setting, rng),
      index: 0,
      xpBefore: monster.xp,
      enemy: extra.enemy ?? enemies[Math.floor(rng() * enemies.length)],
      myMax: myMaxOf(growthOf(monster.xp).level, monster.train),
      ...trainOpts(monster.train),
      ...(extra.myStart !== undefined ? { myStart: extra.myStart } : {}),
      ...(extra.boss ? { boss: true } : {}),
      ...(extra.rank ? { rank: extra.rank } : {}),
      ...(extra.trueBoss ? { trueBoss: true } : {}),
      ...(extra.team ? { team: extra.team, foe: extra.foe, teamDmg: extra.teamDmg ?? {} } : {}),
    };
    await this.db.transaction("rw", this.db.sessions, this.db.settings, async () => {
      const open = await this.db.sessions.filter((x) => !x.endedAt).toArray();
      for (const o of open) await this.db.sessions.update(o.id, { endedAt: now.toISOString() });
      await this.db.sessions.add(s);
      const cur = { ...DEFAULT_SETTINGS, ...(await this.db.settings.get("main")) };
      if (!setting.mode) await this.db.settings.put({ ...cur, last: setting });
    });
    return s;
  }

  /**
   * 1問の終わりに、解答記録・経験値・進み具合をまとめて保存する。
   * 記録の番号は「学習＋何問目か」なので、二度押しされても1回しか残らない。
   */
  async finishQuestion(
    sessionId: string,
    index: number,
    r: { inputs: number[]; outcome: Outcome; hintSteps: number; elapsedMs: number | null; rushed: boolean; timedOut?: boolean; activeMs?: number; waza?: boolean; turn?: number },
    now = new Date(),
    rng = Math.random,
  ): Promise<Attempt | null> {
    const { db } = this;
    return db.transaction("rw", db.attempts, db.sessions, db.monsters, async () => {
      const s = await db.sessions.get(sessionId);
      if (!s || s.index !== index || s.endedAt) return null;
      const question = s.questions[index];
      const unit = UNITS[question.unit];
      const skill = unit.skillOf(question);
      const day = localDay(now);
      // 経験値の回数や「できるようになった」は、まったく同じ問題どうしで比べる
      const item = unit.itemOf(question);
      const past = (await db.attempts.where("skill").equals(skill).toArray()).filter((a) => unit.itemOf(a.question) === item);
      const rewardedToday = past.filter((a) => a.day === day && a.xp > 0).length;
      const before = past.filter((a) => a.day < day).sort((x, y) => (x.at < y.at ? -1 : 1));
      const todayEarlier = past.some((a) => a.day === day);
      const again = !!question.again;
      // 解説を見てすぐの正解は、はじめからの自力正解とは分けて記録する
      const outcome: Outcome = again && r.outcome === "first" ? "retry" : r.outcome;
      const a: Attempt = {
        id: `${sessionId}:${index}`,
        profileId: s.profileId,
        monsterId: s.monsterId,
        sessionId,
        at: now.toISOString(),
        day,
        unit: question.unit,
        skill,
        level: s.setting.level,
        question,
        inputs: r.inputs,
        outcome,
        hintSteps: r.hintSteps,
        source: "practice",
        // 前の日までの最後がまだ自力正解でなく、今日の1回目で自力正解した時
        selfSolvedLater: outcome === "first" && !todayEarlier && before.length > 0 && before.at(-1)!.outcome !== "first",
        elapsedMs: unit.timed(question) ? r.elapsedMs : null,
        xp: xpFor(unit.xpKind, outcome, rewardedToday, r.rushed, again),
        again,
        ...(r.timedOut ? { timedOut: true } : {}),
        ...(r.activeMs !== undefined ? { activeMs: r.activeMs } : {}),
        ...(s.team ? { turn: Math.max(r.turn ?? s.turns ?? 0, s.turns ?? 0) } : {}),
        // わざ：ゲージが満タンの時だけ（正解した時に出る）
        ...(r.waza && outcome !== "explained" && (await this.gaugeOf(sessionId, s)) >= gaugeNeedOf(!!s.team) ? { waza: true } : {}),
      };
      await db.attempts.add(a);
      const questions = [...s.questions];
      const next = index + 1;
      // 無限タワーは、まちがえた問題を出し直さずに次へ
      if (outcome === "explained" && s.setting.mode !== "tower") questions.splice(again ? questions.length : Math.min(next + GAME.battle.againAfter, questions.length), 0, { ...question, again: true });
      // 冒険（時間で区切る ターン）：時間いっぱい 解けるように、問題が 少なくなったら 足す
      if (s.team && next >= questions.length - 3) questions.push(...UNITS[s.setting.unit].generate({ ...s.setting, count: 12 }, rng));
      const done = (await db.attempts.where("sessionId").equals(sessionId).toArray()).sort((x, y) => Number(x.id.split(":")[1]) - Number(y.id.split(":")[1]));
      const { end } = battleOf(s.setting.count, s.myMax, done, optsOf(s));
      const m = await db.monsters.get(s.monsterId);
      // 勝った時、たまに相手が仲間になりたがる（無限タワーでは出ない）
      const invite = end === "win" && s.setting.mode !== "tower" && m && !(m.friends ?? []).includes(s.enemy) && rng() < (s.boss ? GAME.friend.boss : GAME.friend.chance);
      // いっしょにたたかった仲間にも経験値が入り、たまると、バトルのあとで進化する
      // 冒険では、手持ちに 入っている モンスターだけが 育つ（さいしょの モンスターも 同じ）
      const inTeam = (id: string) => !s.team || s.team.some((t) => t.id === id);
      const partner = m?.partner && (m.friends ?? []).includes(m.partner) && inTeam(m.partner) ? m.partner : null;
      const patch: Partial<Monster> = m && inTeam("me") ? { xp: m.xp + a.xp } : {};
      // しゅぎょう（練習・苦手克服）で正解すると、その単元のしゅぎょうがたまる
      if (m && (!s.setting.mode || s.setting.mode === "nigate") && outcome !== "explained") patch.train = { ...(m.train ?? {}), [question.unit]: (m.train?.[question.unit] ?? 0) + 1 };
      let friendEvolved: { from: EnemyId; to: EnemyId } | undefined;
      let friendLevelUp: { id: EnemyId; level: number } | undefined;
      if (m && partner) {
        const fx = { ...(m.friendXp ?? {}), [partner]: (m.friendXp?.[partner] ?? 0) + a.xp };
        // レベル：合計の経験値。前の版で ためた分（friendXp）も 合計に入れる
        const before = friendTotalOf(m, partner);
        const ft = { ...(m.friendTotal ?? {}), [partner]: before + a.xp };
        const lv = friendGrowthOf(before + a.xp).level;
        if (lv > friendGrowthOf(before).level) friendLevelUp = { id: partner, level: lv };
        const to = NEXT[partner];
        if (end && to && fx[partner] >= GAME.friend.evolveXp) {
          friendEvolved = { from: partner, to };
          delete fx[partner];
          fx[to] = 0;
          patch.friends = [...new Set((m.friends ?? []).map((f) => (f === partner ? to : f)))];
          patch.partner = to;
          if (m.lineup) patch.lineup = m.lineup.map((f) => (f === partner ? to : f));
          ft[to] = ft[partner];
          delete ft[partner];
          // このバトルの とちゅうで上がったレベルも、進化したあとの名前で見せる
          const up = friendLevelUp ?? (s.friendLevelUp?.id === partner ? s.friendLevelUp : undefined);
          if (up) friendLevelUp = { ...up, id: to };
        }
        patch.friendXp = fx;
        patch.friendTotal = ft;
      }
      // 冒険の手持ちの 仲間にも、経験値が入る（レベルが 上がる）
      if (m && s.team && a.xp > 0) {
        const ft = { ...(m.friendTotal ?? {}), ...(patch.friendTotal ?? {}) };
        for (const mem of s.team) {
          if (mem.me || mem.id === partner || !(m.friends ?? []).includes(mem.id as EnemyId)) continue;
          const before = friendTotalOf({ friendTotal: ft, friendXp: m.friendXp }, mem.id);
          ft[mem.id] = before + a.xp;
          const lv = friendGrowthOf(before + a.xp).level;
          if (!friendLevelUp && lv > friendGrowthOf(before).level) friendLevelUp = { id: mem.id as EnemyId, level: lv };
        }
        patch.friendTotal = ft;
      }
      await db.sessions.update(sessionId, { index: next, questions, ...(end ? { endedAt: now.toISOString() } : {}), ...(invite ? { invite: s.enemy } : {}), ...(friendEvolved ? { friendEvolved } : {}), ...(friendLevelUp ? { friendLevelUp } : {}) });
      if (m) await db.monsters.update(m.id, patch);
      return a;
    });
  }

  /** そのバトルの わざゲージ */
  private async gaugeOf(sessionId: string, s: Session): Promise<number> {
    const done = (await this.db.attempts.where("sessionId").equals(sessionId).toArray()).sort((x, y) => Number(x.id.split(":")[1]) - Number(y.id.split(":")[1]));
    return battleOf(s.setting.count, s.myMax, done, optsOf(s)).gauge;
  }

  /** 仲間になりたがっている相手に、はい・いいえを答える。2回目からは何もしない */
  async answerInvite(sessionId: string, yes: boolean): Promise<EnemyId | null> {
    const { db } = this;
    return db.transaction("rw", db.sessions, db.monsters, async () => {
      const s = await db.sessions.get(sessionId);
      if (!s?.invite || s.inviteAnswered) return null;
      await db.sessions.update(sessionId, { inviteAnswered: true });
      if (!yes) return null;
      const m = await db.monsters.get(s.monsterId);
      if (m && !(m.friends ?? []).includes(s.invite)) await db.monsters.update(m.id, { friends: [...(m.friends ?? []), s.invite] });
      return s.invite;
    });
  }

  /** いっしょにたたかう仲間を決める。null で自分のモンスターにもどす */
  /**
   * 冒険：ターンが おわった（相手が こうげきする）。turn は おわった ターンの 番号。同じ ターンを 2回 数えない。
   * 手持ちが みんな たおれたら、バトルを おえる
   */
  async endTurn(sessionId: string, turn: number, now = new Date(), rng = Math.random): Promise<Session | null> {
    const { db } = this;
    return db.transaction("rw", db.sessions, db.attempts, db.monsters, async () => {
      const s = await db.sessions.get(sessionId);
      if (!s || !s.team || s.endedAt) return s ?? null;
      if ((s.turns ?? 0) > turn) return s;
      const done = (await db.attempts.where("sessionId").equals(sessionId).toArray()).sort((x, y) => Number(x.id.split(":")[1]) - Number(y.id.split(":")[1]));
      const next: Session = { ...s, turns: turn + 1 };
      const { end } = battleOf(next.setting.count, next.myMax, done, optsOf(next));
      if (end) next.endedAt = now.toISOString();
      if (end === "win") {
        const m = await db.monsters.get(s.monsterId);
        // 勝った時、たまに相手が仲間になりたがる
        if (m && !(m.friends ?? []).includes(s.enemy) && rng() < (s.boss ? GAME.friend.boss : GAME.friend.chance)) next.invite = s.enemy;
        // いっしょの仲間の 進化（経験値が たまっていれば）
        const partner = m?.partner && (m.friends ?? []).includes(m.partner) ? m.partner : null;
        const to = partner ? NEXT[partner] : undefined;
        if (m && partner && to && (m.friendXp?.[partner] ?? 0) >= GAME.friend.evolveXp) {
          const fx = { ...(m.friendXp ?? {}) };
          delete fx[partner];
          fx[to] = 0;
          const ft = { ...(m.friendTotal ?? {}) };
          ft[to] = ft[partner] ?? 0;
          delete ft[partner];
          await db.monsters.update(m.id, { friendXp: fx, friendTotal: ft, partner: to, friends: [...new Set((m.friends ?? []).map((f) => (f === partner ? to : f)))], party: (m.party ?? []).map((f) => (f === partner ? to : f)), ...(m.lineup ? { lineup: m.lineup.map((f) => (f === partner ? to : f)) } : {}) });
          next.friendEvolved = { from: partner, to };
          if (next.friendLevelUp?.id === partner) next.friendLevelUp = { ...next.friendLevelUp, id: to };
        }
      }
      await db.sessions.put(next);
      return next;
    });
  }

  /** 冒険の手持ちを きめる（3体まで、出る順。"me" は さいしょの モンスター。1体は ひつよう） */
  async setParty(monsterId: string, lineup: string[]) {
    const m = await this.db.monsters.get(monsterId);
    if (!m) return;
    const friends = m.friends ?? [];
    const ids = [...new Set(lineup.filter((id) => id === "me" || friends.includes(id as EnemyId)))].slice(0, GAME.team.size);
    if (!ids.length) return;
    await this.db.monsters.update(monsterId, { lineup: ids, party: ids.filter((id) => id !== "me") as EnemyId[] });
  }

  async setPartner(monsterId: string, partner: EnemyId | null) {
    const m = await this.db.monsters.get(monsterId);
    if (!m || (partner && !(m.friends ?? []).includes(partner))) return;
    await this.db.monsters.update(monsterId, { partner });
  }

  async endSession(id: string, now = new Date()) {
    const s = await this.db.sessions.get(id);
    if (s && !s.endedAt) await this.db.sessions.update(id, { endedAt: now.toISOString() });
  }

  session(id: string) {
    return this.db.sessions.get(id);
  }

  attemptsOf(sessionId: string) {
    return this.db.attempts.where("sessionId").equals(sessionId).toArray().then((xs) => xs.sort((a, b) => Number(a.id.split(":")[1]) - Number(b.id.split(":")[1])));
  }

  /** 冒険の進み具合（まだ入っていないダンジョンは、はじめの状態） */
  async runs(): Promise<Record<string, Run>> {
    const xs = (await this.db.adventure.toArray()).filter((r) => !r.id.startsWith(C1));
    return Object.fromEntries(xs.map((r) => [r.id, r]));
  }

  /** 第1章の 記録（メダル・真のメダル） */
  async chapter1Runs(): Promise<Record<string, Run>> {
    const xs = (await this.db.adventure.toArray()).filter((r) => r.id.startsWith(C1));
    return Object.fromEntries(xs.map((r) => [r.id.slice(C1.length), { ...r, id: r.id.slice(C1.length) }]));
  }

  /** これまでの 冒険（第1章も ふくめる）。称号・そうびに 使う（とった物は なくならない） */
  async everRuns(): Promise<Record<string, Run>> {
    const cur = await this.runs();
    const old = await this.chapter1Runs();
    const out: Record<string, Run> = { ...cur };
    for (const [id, o] of Object.entries(old)) {
      const c = cur[id] ?? newRun(id);
      out[id] = { ...c, medal: c.medal || o.medal, trueMedal: c.trueMedal || o.trueMedal, clears: c.clears + o.clears, trueClears: (c.trueClears ?? 0) + (o.trueClears ?? 0) };
    }
    return out;
  }

  /**
   * 第2章（ターン制の 冒険）を はじめる。1回だけ。
   * 第1章の メダルは「第1章の 記録」に うつして のこし、ダンジョンは はじめから。レベル・仲間・そうび・ゴールドは そのまま。
   * メダルの 数に おうじて ゴールド（メダル50・真のメダル100）。何も 進めていなければ、お知らせは 出さない
   */
  async startChapter2(): Promise<ChapterNews | null> {
    const { db } = this;
    return db.transaction("rw", db.adventure, db.settings, async () => {
      const st = { ...DEFAULT_SETTINGS, ...(await db.settings.get("main")) };
      if ((st.chapter ?? 1) >= 2) return null;
      const xs = (await db.adventure.toArray()).filter((r) => r.id !== "tower" && !r.id.startsWith(C1));
      const medals = xs.filter((r) => r.medal).length;
      const trues = xs.filter((r) => r.trueMedal).length;
      for (const r of xs) {
        if (r.medal || r.trueMedal) await db.adventure.put({ ...newRun(r.id), id: C1 + r.id, medal: r.medal, trueMedal: r.trueMedal, clears: r.clears, trueClears: r.trueClears, clearedAt: r.clearedAt });
        await db.adventure.delete(r.id);
      }
      const gold = medals * 50 + trues * 100;
      const news: ChapterNews | null = xs.length ? { medals, trues, gold } : null;
      await db.settings.put({ ...st, chapter: 2, gold: (st.gold ?? 0) + gold, chapterNews: news });
      return news;
    });
  }

  /** 第2章の お知らせを 見た */
  /** 新年の あいさつ（1月1日〜7日に 1回だけ）。見せる年を かえす */
  async newYearOf(now = new Date()): Promise<number | null> {
    if (now.getMonth() !== 0 || now.getDate() > GAME.newYear.days) return null;
    const st = await this.settingsNow();
    return st.newYearSeen === now.getFullYear() ? null : now.getFullYear();
  }
  /** 新年の あいさつを 見た：お年玉の ゴールドを もらう */
  async seeNewYear(year: number) {
    const st = await this.settingsNow();
    if (st.newYearSeen === year) return;
    await this.saveSettings({ ...st, newYearSeen: year, gold: (st.gold ?? 0) + GAME.newYear.gold });
  }
  async seeChapterNews() {
    const st = await this.settingsNow();
    await this.saveSettings({ ...st, chapterNews: null });
  }

  /** 洞くつを1歩すすむ。まだ終わっていないバトルがある時は進めない */
  async step(dungeonId: string, dir: Dir, myMax: number, rng = Math.random): Promise<{ run: Run; event: StepEvent; heal: number }> {
    const { db } = this;
    const d = dungeonOf(dungeonId);
    return db.transaction("rw", db.adventure, async () => {
      const run = (await db.adventure.get(d.id)) ?? newRun(d.id);
      const res = step(run, d, dir, myMax, rng);
      if (res.event !== "wall" && res.event !== "busy" && res.event !== "locked") await db.adventure.put(res.run);
      return res;
    });
  }

  /** 出会ったモンスターとのバトルを始める。ボスは、そのダンジョンの練習で苦手な問題もまぜる */
  async startFloor(monster: Monster, dungeonId: string, rng = Math.random, now = new Date()): Promise<Session> {
    const d = dungeonOf(dungeonId);
    const run = (await this.db.adventure.get(d.id)) ?? newRun(d.id);
    const boss = placeOf(run, d).fight === "boss";
    // ターン制：たおすまで 問題が続くので、多めに 用意する
    const setting = { ...fightSetting(d, run), count: boss ? GAME.team.bossCount : GAME.team.count };
    let questions = UNITS[setting.unit].generate(setting, rng);
    if (boss) {
      const weak = weakOf(await this.mastery(now), 99).filter((w) => d.unit === "mix" || w.unit === d.unit).slice(0, GAME.adventure.bossWeak);
      questions = [...weak.map((w) => ({ ...w.last, again: undefined })), ...questions].slice(0, setting.count);
      questions = questions.map((q) => [rng(), q] as const).sort((a, b) => a[0] - b[0]).map(([, q]) => q);
    }
    const pool = THINGS.filter((t) => (d.element ? t.element === d.element : true) && t.id !== d.boss).map((t) => t.id);
    const enemy = (boss ? d.boss : pool[Math.floor(rng() * pool.length)]) as EnemyId;
    const foe: Foe = { level: foeLevelOf(d, run, boss), element: ENEMIES[enemy].element };
    return this.startSession(monster, setting, rng, now, questions, { enemy, myStart: run.hp ?? undefined, boss, rank: rankOf(d, run), team: teamOf(monster), foe, teamDmg: run.teamDmg ?? {} });
  }

  /** ボスの真の姿にいどむ。メダルを取ったダンジョンだけ。苦手な問題もまぜる */
  async startTrue(monster: Monster, dungeonId: string, rng = Math.random, now = new Date()): Promise<Session | null> {
    const d = dungeonOf(dungeonId);
    const run = await this.db.adventure.get(d.id);
    if (!run?.medal) return null;
    const setting = { ...trueSetting(d), count: GAME.team.trueCount };
    const weak = weakOf(await this.mastery(now), 99).filter((w) => d.unit === "mix" || d.unit === "mirai" || w.unit === d.unit).slice(0, GAME.adventure.bossWeak);
    const questions = [...weak.map((w) => ({ ...w.last, again: undefined })), ...UNITS[setting.unit].generate(setting, rng)].slice(0, setting.count);
    const mixed = questions.map((q) => [rng(), q] as const).sort((a, b) => a[0] - b[0]).map(([, q]) => q);
    const foe: Foe = { level: foeLevelOf(d, run, true, true), element: ENEMIES[d.boss as EnemyId].element };
    return this.startSession(monster, setting, rng, now, mixed, { enemy: d.boss as EnemyId, boss: true, rank: GAME.rank.max, trueBoss: true, team: teamOf(monster), foe });
  }

  /** 冒険の階が終わったら、進み具合を決めて残す。同じバトルで2回呼んでも、1回分だけ */
  async finishFloor(sessionId: string): Promise<{ result: FloorResult; run: Run } | null> {
    const { db } = this;
    return db.transaction("rw", db.sessions, db.attempts, db.adventure, async () => {
      const s = await db.sessions.get(sessionId);
      if (!s || s.setting.mode !== "adventure" || !s.setting.dungeon || s.setting.floor === undefined) return null;
      const run = (await db.adventure.get(s.setting.dungeon)) ?? newRun(s.setting.dungeon);
      const done = (await db.attempts.where("sessionId").equals(sessionId).toArray()).sort((x, y) => Number(x.id.split(":")[1]) - Number(y.id.split(":")[1]));
      const b = battleOf(s.setting.count, s.myMax, done, optsOf(s));
      // 真の姿：洞くつの進み具合はそのまま。勝つと真のメダル
      if (s.trueBoss) {
        const result: FloorResult = { kind: b.end === "win" ? "true" : "truefail", floor: s.setting.floor, hp: null, healed: 0 };
        if (run.lastTrue === sessionId) return { result, run };
        const saved = { ...run, lastTrue: sessionId, ...(b.end === "win" ? { trueMedal: true, trueClears: (run.trueClears ?? 0) + 1 } : {}) };
        await db.adventure.put(saved);
        return { result, run: saved };
      }
      const next = afterFloor(run, !!s.boss, b.end, b.myHp, s.setting.floor, s.team ? teamDmgOf(b) : undefined);
      if (run.last === sessionId) return { result: next.result, run };
      const saved = { ...next.run, last: sessionId, clearedAt: next.result.kind === "medal" ? new Date().toISOString() : run.clearedAt };
      await db.adventure.put(saved);
      return { result: next.result, run: saved };
    });
  }

  /** 無限タワーを始める。問題は上の階ほどむずかしく、先に用意しておく */
  async startTower(monster: Monster, rng = Math.random, now = new Date()): Promise<Session> {
    const questions = towerQuestions(rng);
    return this.startSession(monster, { unit: "mix", level: 1, dans: [], count: questions.length, mode: "tower" }, rng, now, questions);
  }

  /** 無限タワーが終わったら、のぼった階と最高記録を残す。同じ回を2回数えない */
  async finishTower(sessionId: string): Promise<{ floor: number; best: number; record: boolean } | null> {
    const { db } = this;
    return db.transaction("rw", db.sessions, db.attempts, db.adventure, async () => {
      const s = await db.sessions.get(sessionId);
      if (!s || s.setting.mode !== "tower") return null;
      const floor = (await db.attempts.where("sessionId").equals(sessionId).toArray()).filter((a) => a.outcome === "first").length;
      const run = (await db.adventure.get("tower")) ?? newRun("tower");
      if (run.last === sessionId) return { floor, best: run.best, record: false };
      const record = floor > run.best;
      await db.adventure.put({ ...run, best: Math.max(run.best, floor), clears: run.clears + 1, last: sessionId });
      return { floor, best: Math.max(run.best, floor), record };
    });
  }

  /** 図鑑：バトルで出会ったモンスター */
  async seen(): Promise<Set<string>> {
    const xs = await this.db.sessions.toArray();
    const done = new Set((await this.db.attempts.toArray()).map((a) => a.sessionId));
    // 仲間が進化したすがたも「出会った」に入れる
    const friends = (await this.db.monsters.toArray()).flatMap((m) => m.friends ?? []);
    return new Set([...xs.filter((s) => done.has(s.id)).map((s) => s.enemy), ...friends]);
  }

  /** 習熟度。すべての記録から（モンスターが変わっても、できるようになったことは子どものもの） */
  async mastery(now = new Date()): Promise<Map<string, Mastery>> {
    return masteryOf(await this.db.attempts.toArray(), localDay(now));
  }

  /** 苦手克服を始める。出す問題がなければ null */
  async startWeak(monster: Monster, rng = Math.random, now = new Date()): Promise<Session | null> {
    const weak = weakOf(await this.mastery(now), GAME.weakMax);
    if (!weak.length) return null;
    const questions = weak.map((w) => ({ ...w.last, again: undefined }));
    return this.startSession(monster, { unit: "mix", level: 1, dans: [], count: questions.length, mode: "nigate" }, rng, now, questions);
  }

  /** 学び方のグラフ。今の育成期間と、その前の期間（成長期になる前） */
  async trend(m: Monster, now = new Date()): Promise<{ now: TrendBar[]; before: TrendBar[] | null }> {
    const own = await this.db.attempts.where("monsterId").equals(m.id).toArray();
    const today = localDay(now);
    const grew = m.seenStage === "growth" ? (await this.db.evolutions.get(`${m.id}:growth`))?.at : undefined;
    if (!grew) return { now: trendOf(own, today), before: null };
    const before = own.filter((a) => a.at < grew);
    return { now: trendOf(own.filter((a) => a.at >= grew), today), before: trendOf(before, before.at(-1)?.day ?? today) };
  }

  /** 成長期へ進化できるか。幼年期で、レベルと取り組んだ日数がそろった時 */
  async growReady(m: Monster): Promise<boolean> {
    if (m.seenStage !== "baby") return false;
    const g = growthOf(m.xp);
    if (g.level < GAME.growthLevel) return false;
    const own = await this.db.attempts.where("monsterId").equals(m.id).toArray();
    return canGrow(g.level, new Set(own.map((a) => a.day)).size);
  }

  /** 育成期間（このモンスターの全部の記録）から、学び方を判定する */
  async judgeGrowth(monsterId: string): Promise<Judgement> {
    return judge(await this.db.attempts.where("monsterId").equals(monsterId).toArray());
  }

  /** 成長期に進化する。picked は、児童が選んだ時だけ渡す。もう進化していれば、その記録を返す */
  async grow(monsterId: string, j: Judgement, picked?: Branch, now = new Date()): Promise<Evolution | null> {
    const { db } = this;
    return db.transaction("rw", db.monsters, db.attempts, db.evolutions, async () => {
      const m = await db.monsters.get(monsterId);
      if (!m) return null;
      if (m.seenStage === "growth") return (await db.evolutions.get(`${monsterId}:growth`)) ?? null;
      if (!(await this.growReady(m))) return null;
      const branch = j.mode === "auto" ? j.choices[0] : picked && j.choices.includes(picked) ? picked : null;
      if (!branch) return null;
      const e: Evolution = {
        id: `${monsterId}:growth`,
        monsterId,
        at: now.toISOString(),
        from: "baby",
        to: `growth:${branch}`,
        kind: "normal",
        evidence: { questions: j.facts.questions, days: j.facts.days, judge: j, ...(j.mode === "auto" ? {} : { picked: branch }) },
      };
      await db.evolutions.put(e);
      await db.monsters.update(monsterId, { seenStage: "growth", branch });
      return e;
    });
  }

  /** 卵がかえる条件がそろい、まだ見ていなければ進化を記録する */
  async hatchIfReady(monsterId: string, now = new Date()): Promise<Evolution | null> {
    const { db } = this;
    return db.transaction("rw", db.monsters, db.attempts, db.evolutions, async () => {
      const m = await db.monsters.get(monsterId);
      if (!m || m.seenStage !== "egg" || growthOf(m.xp).stage === "egg") return null;
      const own = await db.attempts.where("monsterId").equals(monsterId).toArray();
      const e: Evolution = {
        id: `${monsterId}:baby`,
        monsterId,
        at: now.toISOString(),
        from: "egg",
        to: "baby",
        kind: "normal",
        evidence: { questions: own.length, days: new Set(own.map((a) => a.day)).size },
      };
      await db.evolutions.put(e);
      await db.monsters.update(monsterId, { seenStage: "baby" });
      return e;
    });
  }

  async exportAll(now = new Date()) {
    const { db } = this;
    const [attempts, sessions, monsters, evolutions, settings, adventure] = await Promise.all([
      db.attempts.toArray(), db.sessions.toArray(), db.monsters.toArray(), db.evolutions.toArray(), db.settings.toArray(), db.adventure.toArray(),
    ]);
    return { app: "sansu-monster", dataVersion: DATA_VERSION, exportedAt: now.toISOString(), learning: { attempts, sessions }, raising: { monsters, evolutions }, adventure, settings };
  }

  async wipe() {
    const { db } = this;
    await db.transaction("rw", [db.attempts, db.sessions, db.monsters, db.evolutions, db.settings, db.adventure], async () => {
      await Promise.all([db.attempts.clear(), db.sessions.clear(), db.monsters.clear(), db.evolutions.clear(), db.settings.clear(), db.adventure.clear()]);
    });
  }
}
export const RUSH = { ms: GAME.rushMs, count: GAME.rushCount };

/** 文字から、いつも同じ数を作る（きょうのたまごの中みを決める） */
function hashOf(s: string) {
  let h = 2166136261;
  for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return h >>> 0;
}
