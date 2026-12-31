import { useCallback, useEffect, useMemo, useState } from "react";
import { growthOf } from "../engine/progress";
import type { PracticeSetting } from "../engine/types";
import type { SpeciesId } from "../monsters/catalog";
import { Store, type Session, type Snapshot } from "../storage/db";
import { RubyOn } from "./bits";
import { Grow } from "./screens/Grow";
import { Guild } from "./screens/Guild";
import { Legend } from "./screens/Legend";
import { Hatch } from "./screens/Hatch";
import { Title } from "./screens/Title";
import { Home } from "./screens/Home";
import { ChooseEgg } from "./screens/ChooseEgg";
import { Play } from "./screens/Play";
import { Prepare } from "./screens/Prepare";
import { Record } from "./screens/Record";
import { HeroEdit } from "./screens/HeroEdit";
import { Family } from "./screens/Family";
import { RaidJoin } from "./screens/RaidJoin";
import { ChapterNews } from "./screens/ChapterNews";
import { NewYear } from "./screens/NewYear";
import { Cave } from "./screens/Cave";
import { Adventure } from "./screens/Adventure";
import { Zukan } from "./screens/Zukan";
import { dungeonOf, type FloorResult } from "../engine/adventure";
import type { TowerResult } from "./screens/Result";
import { myMaxOf } from "../engine/train";
import { Result } from "./screens/Result";
import { SettingsScreen } from "./screens/Settings";
import { bgm, setSound, sfx, unlock } from "../audio/sound";
import type { SongId } from "../audio/songs";

type View = { at: "home" | "prepare" | "settings" } | { at: "play"; session: Session } | { at: "result"; session: Session; floor?: FloorResult | null; tower?: TowerResult | null } | { at: "hatch" } | { at: "grow" } | { at: "record" } | { at: "adventure" } | { at: "cave"; dungeon: string } | { at: "zukan" } | { at: "family" } | { at: "raid" } | { at: "hero" } | { at: "guild" } | { at: "legend" };

export function App() {
  const store = useMemo(() => new Store(), []);
  const [snap, setSnap] = useState<Snapshot | null>(null);
  const [broken, setBroken] = useState(false);
  const [view, setView] = useState<View>({ at: "home" });
  // 開いた時のスタート画面。テストなどで ?title=0 の時は出さない
  const [started, setStarted] = useState(() => new URLSearchParams(location.search).get("title") === "0");
  const refresh = useCallback(async () => setSnap(await store.load()), [store]);
  // 新年の あいさつ（テストでは ?today=2027-01-01 で 日付を かえる。?wait=0 の テストでは 出さない）
  const [newYear, setNewYear] = useState<number | null>(null);
  useEffect(() => {
    const q = new URLSearchParams(location.search);
    const today = q.get("today");
    if (!today && q.get("wait") === "0") return;
    store
      .newYearOf(today ? new Date(`${today}T09:00:00`) : new Date())
      .then(setNewYear)
      .catch(() => null);
  }, [store]);
  const fail = useCallback((e: unknown) => {
    console.error(e);
    setBroken(true);
  }, []);
  useEffect(() => {
    // 第2章（ターン制の 冒険）に 切りかえてから 読みこむ（1回だけ）
    store
      .startChapter2()
      .catch(() => null)
      .then(refresh)
      .catch(fail);
  }, [store, refresh, fail]);
  // 音：はじめて さわった時に 鳴らせるようにする。ボタンを押すと「ピッ」
  useEffect(() => {
    const down = () => unlock();
    const click = (e: MouseEvent) => {
      unlock();
      const b = (e.target as HTMLElement | null)?.closest("button");
      if (!b || b.disabled) return;
      sfx(b.classList.contains("key") ? "key" : b.textContent?.includes("もどる") ? "cancel" : "select");
    };
    // タブレット・スマホは 指を はなした時（pointerup・touchend）でないと 音の許可が出ない
    const ev = ["pointerdown", "pointerup", "touchend", "keydown"] as const;
    for (const e of ev) window.addEventListener(e, down, true);
    window.addEventListener("click", click, true);
    return () => {
      for (const e of ev) window.removeEventListener(e, down, true);
      window.removeEventListener("click", click, true);
    };
  }, []);
  useEffect(() => {
    if (snap) setSound({ bgm: snap.settings.bgm ?? true, sfx: snap.settings.sfx ?? true });
  }, [snap]);
  useEffect(() => {
    // 画面ごとの曲（夜の お休みタイムと 1日の上限の時は 鳴らさない）
    const quiet = snap?.rest && snap.rest.why !== "break";
    const song: SongId | null = !snap || quiet ? null : !started ? "title" : !snap.monster ? "title" : view.at === "raid" ? "boss" : view.at === "play" ? (view.session.boss || view.session.trueBoss ? "boss" : "battle") : view.at === "result" ? null : view.at === "cave" ? "cave" : view.at === "adventure" ? "field" : view.at === "hatch" || view.at === "grow" || view.at === "legend" ? null : "town";
    bgm(song);
  }, [view, snap, started]);
  useEffect(() => {
    // 戻り値を返さない（新しいブラウザでは scrollTo が Promise を返すため）
    window.scrollTo(0, 0);
  }, [view]);

  // ダンジョンと 同じ 問題の しゅぎょう（レベル上げ）
  const trainFor = (dungeon: string): PracticeSetting => {
    const unit = dungeonOf(dungeon).unit;
    return { unit, level: 2, dans: unit === "kuku" ? [2, 3, 4, 5, 6, 7, 8, 9] : [], count: 10 };
  };
  const start = async (s: PracticeSetting) => {
    const m = snap?.monster;
    if (!m) return;
    if (await store.restUntil()) return home();
    const session = await store.startSession(m, s);
    await refresh();
    setView({ at: "play", session });
  };
  // 苦手克服。出す問題がなければホームのまま
  const weak = async () => {
    const m = snap?.monster;
    if (!m) return;
    if (await store.restUntil()) return home();
    const session = await store.startWeak(m);
    await refresh();
    if (session) setView({ at: "play", session });
    else setView({ at: "home" });
  };
  // 冒険の階を始める
  const go = async (dungeon: string) => {
    const m = snap?.monster;
    if (!m) return;
    if (await store.restUntil()) return home();
    const session = await store.startFloor(m, dungeon);
    await refresh();
    setView({ at: "play", session });
  };
  // ボスの真の姿にいどむ
  const challenge = async (dungeon: string) => {
    const m = snap?.monster;
    if (!m) return;
    if (await store.restUntil()) return home();
    const session = await store.startTrue(m, dungeon);
    await refresh();
    if (session) setView({ at: "play", session });
  };
  // 無限タワーを始める
  const climb = async () => {
    const m = snap?.monster;
    if (!m) return;
    if (await store.restUntil()) return home();
    const session = await store.startTower(m);
    await refresh();
    setView({ at: "play", session });
  };
  const home = () => refresh().then(() => setView({ at: "home" })).catch(fail);

  if (broken)
    return (
      <main className="notice">
        <h1>記ろくを読みこめませんでした</h1>
        <p>このブラウザでは、記ろくをほぞんできないようです。プライベートウィンドウを使っている時は、ふつうのウィンドウで開いてください。</p>
      </main>
    );
  if (!started)
    return (
      <RubyOn.Provider value={snap?.settings.ruby ?? true}>
        <div className={snap?.settings.motion === false ? "app still" : "app"}>
          <Title monster={snap?.monster} onStart={() => setStarted(true)} />
        </div>
      </RubyOn.Provider>
    );
  if (!snap) return <main className="notice" aria-busy="true" />;

  const { monster, settings } = snap;
  let body;
  if (!monster)
    body = (
      <ChooseEgg
        onChoose={async (id: SpeciesId) => {
          await store.chooseEgg(id);
          navigator.storage?.persist?.().catch(() => undefined);
          await home();
        }}
      />
    );
  else if (view.at === "prepare") body = <Prepare last={settings.last} train={monster.train} onStart={start} onBack={home} />;
  else if (view.at === "settings")
    body = (
      <SettingsScreen
        settings={settings}
        store={store}
        onChange={async (s) => {
          await store.saveSettings(s);
          await refresh();
        }}
        onBack={home}
        onWiped={home}
      />
    );
  else if (view.at === "play")
    body = (
      <Play
        key={view.session.id}
        store={store}
        session={view.session}
        monster={monster}
        onError={fail}
        onRest={home}
        onDone={async () => {
          await store.endSession(view.session.id);
          const floor = (await store.finishFloor(view.session.id))?.result ?? null;
          const tower = await store.finishTower(view.session.id);
          await refresh();
          // 冒険は ターンの数などが ふえているので、保存された 最新の セッションを わたす
          setView({ at: "result", session: (await store.session(view.session.id)) ?? view.session, floor, tower });
        }}
      />
    );
  else if (view.at === "result")
    body = (
      <Result
        store={store}
        session={view.session}
        monster={monster}
        onAgain={() => (view.session.setting.mode === "nigate" ? weak() : start(view.session.setting))}
        onOther={() => setView({ at: "prepare" })}
        onHome={home}
        onHatch={() => setView({ at: "hatch" })}
        grow={snap.growReady}
        weak={snap.weak}
        onWeak={() => void weak().catch(fail)}
        onGrow={() => setView({ at: "grow" })}
        floor={view.floor ?? null}
        tower={view.tower ?? null}
        onTower={() => void climb().catch(fail)}
        onFloor={() => void go(view.session.setting.dungeon ?? "kuku").catch(fail)}
        onBoard={() => setView({ at: "cave", dungeon: view.session.setting.dungeon ?? "kuku" })}
        onAdventure={() => setView({ at: "adventure" })}
        onZukan={() => setView({ at: "zukan" })}
        onTrue={() => void challenge(view.session.setting.dungeon ?? "kuku").catch(fail)}
        onTrain={() => void start(trainFor(view.session.setting.dungeon ?? "kuku")).catch(fail)}
      />
    );
  else if (view.at === "adventure") body = <Adventure store={store} monster={monster} hero={settings.hero} onBack={home} onGo={(d) => setView({ at: "cave", dungeon: d })} onTower={() => void climb().catch(fail)} onTrue={(d) => void challenge(d).catch(fail)} onParty={() => void refresh().catch(fail)} onTrain={(d) => void start(trainFor(d)).catch(fail)} />;
  else if (view.at === "cave") body = <Cave key={view.dungeon} store={store} monster={monster} hero={settings.hero} myMax={myMaxOf(growthOf(monster.xp).level, monster.train)} dungeon={view.dungeon} onBack={() => setView({ at: "adventure" })} onFight={() => void go(view.dungeon).catch(fail)} />;
  else if (view.at === "hero") body = <HeroEdit look={settings.hero} equip={settings.equip} store={store} onBack={home} onDone={(hero, equip) => void store.saveSettings({ ...settings, hero, equip }).then(refresh).then(home).catch(fail)} />;
  else if (view.at === "guild") body = <Guild store={store} onBack={home} onChanged={() => void refresh().catch(fail)} />;
  else if (view.at === "legend") body = <Legend store={store} monster={monster} onDone={home} onError={fail} />;
  else if (view.at === "family") body = <Family monster={monster} onBack={home} />;
  else if (view.at === "raid") body = <RaidJoin monster={monster} store={store} onBack={home} onGold={() => void refresh().catch(fail)} />;
  else if (view.at === "zukan") body = <Zukan store={store} monster={monster} onBack={home} onPartner={(id) => void store.setPartner(monster.id, id).then(refresh).catch(fail)} />;
  else if (view.at === "hatch") body = <Hatch store={store} monster={monster} onDone={home} />;
  else if (view.at === "record") body = <Record store={store} monster={monster} title={settings.title} onTitle={(title) => void store.saveSettings({ ...settings, title }).then(refresh).catch(fail)} onBack={home} onPractice={(s) => void start(s).catch(fail)} onWeak={() => void weak().catch(fail)} />;
  else if (view.at === "grow") body = <Grow store={store} monster={monster} onDone={home} onError={fail} />;
  else
    body = (
      <Home
        onTheme={(theme) => void store.saveSettings({ ...settings, theme }).then(refresh).catch(fail)}
        snap={snap}
        growth={growthOf(monster.xp)}
        onContinue={() => (snap.open ? setView({ at: "play", session: snap.open }) : settings.last ? start(settings.last) : setView({ at: "prepare" }))}
        onPrepare={() => setView({ at: "prepare" })}
        onSettings={() => setView({ at: "settings" })}
        onHatch={() => setView({ at: "hatch" })}
        onGrow={() => setView({ at: "grow" })}
        onRecord={() => setView({ at: "record" })}
        onAdventure={() => setView({ at: "adventure" })}
        onZukan={() => setView({ at: "zukan" })}
        onFamily={() => setView({ at: "family" })}
        onRaid={() => setView({ at: "raid" })}
        onHero={() => setView({ at: "hero" })}
        onGuild={() => setView({ at: "guild" })}
        onLegend={() => setView({ at: "legend" })}
        onSeeGear={() => void store.seeGear().then(refresh).catch(fail)}
        onDaily={() => store.hatchDaily()}
        onWeak={() => void weak().catch(fail)}
        onRefresh={home}
      />
    );
  if (view.at === "home" && !settings.chapterNews && newYear && monster)
    body = (
      <>
        {body}
        <NewYear
          year={newYear}
          monster={monster}
          onClose={() => {
            setNewYear(null);
            void store.seeNewYear(newYear).then(refresh).catch(fail);
          }}
        />
      </>
    );
  if (view.at === "home" && settings.chapterNews)
    body = (
      <>
        {body}
        <ChapterNews
          news={settings.chapterNews}
          onClose={() => void store.seeChapterNews().then(refresh).catch(fail)}
          onGo={() => void store.seeChapterNews().then(refresh).then(() => setView({ at: "adventure" })).catch(fail)}
        />
      </>
    );
  return (
    <RubyOn.Provider value={settings.ruby}>
      <div className={settings.motion ? "app" : "app still"}>{body}</div>
    </RubyOn.Provider>
  );
}
