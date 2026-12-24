import type { CSSProperties } from "react";
import { jingle } from "../../audio/sound";
import { useEffect, useState } from "react";
import type { Growth } from "../../engine/progress";
import { GAME } from "../../config/game";
import { formOf, NEXT } from "../../monsters/catalog";
import { GEAR_BY_ID } from "../../engine/gear";
import { gearIcon } from "../heroGear";
import { friendGrowthOf } from "../../engine/progress";
import { friendTotalOf } from "../../storage/db";
import { linesOf } from "../../monsters/talk";
import type { Snapshot } from "../../storage/db";
import { Bar, Btn, buddyOf, Heart, MonsterArt, T } from "../bits";
import { Scene } from "../Scene";
import { Hero } from "../Hero";
import { ENEMIES, type EnemyId } from "../../monsters/catalog";
import { ELEMENTS } from "../../monsters/elements";
import { SPECIES } from "../../monsters/catalog";
import { THEMES, type Theme } from "../Skins";
import { describe } from "./describe";
import { titleOf } from "../../engine/titles";
import { GuildIcon, BookIcon, GearIcon, HangerIcon, PenIcon, PeopleIcon, RaidIcon, ShieldIcon, SwordIcon, TargetIcon } from "../icons";

export function Home(p: { onDaily: () => Promise<string | null>; onHero: () => void; onTheme: (t: Theme) => void; snap: Snapshot; growth: Growth; onContinue: () => void; onPrepare: () => void; onSettings: () => void; onHatch: () => void; onGrow: () => void; onRecord: () => void; onAdventure: () => void; onZukan: () => void; onFamily: () => void; onRaid: () => void; onWeak: () => void; onRefresh: () => void; onGuild: () => void; onLegend: () => void; onSeeGear: () => void }) {
  const m = p.snap.monster!;
  const { open, settings } = p.snap;
  const ready = m.seenStage === "egg" && p.growth.stage === "baby";
  const form = formOf(m.species, m.seenStage, m.branch);
  const grow = p.snap.growReady;
  const egg = m.seenStage === "egg";
  // ずかんで「いっしょ」にした仲間がいれば、ホームにも その仲間を出す（たまごの間は たまご）
  const buddy = buddyOf(m);
  const pal = egg ? null : buddy.partner;
  // 仲間のレベル（いっしょに たたかって ためた経験値で上がる）
  const fg = pal ? friendGrowthOf(friendTotalOf(m, pal)) : null;
  const gr = fg ?? p.growth;
  // さいしゅう進化：自分のモンスターは成長期、仲間は その先の進化がない時
  const final = !egg && (pal ? !NEXT[pal] : m.seenStage === "legend");
  const legend = !pal && p.snap.legendReady;
  const elColor = ELEMENTS[pal ? buddy.element : SPECIES[m.species].type].color;
  const left = open ? open.questions.length - open.index : 0;
  // たまごが かえる・進化する時は、続けた休けいを待たない（夜と1日の上限は 待つ）
  const why = p.snap.rest?.why;
  const until = why === "break" && (ready || grow) ? null : p.snap.restUntil;
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    if (!until) return;
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, [until]);
  const { onRefresh } = p;
  useEffect(() => {
    if (until && now >= until) onRefresh();
  }, [until, now, onRefresh]);
  const resting = !!until && now < until;
  // 時計がずれても、休けいの長さより長くは待たせない
  const leftMin = until ? Math.min(GAME.rest.breakMin, Math.max(1, Math.ceil((until - now) / 60_000))) : 0;
  const [lines] = useState(() => linesOf({ species: m.species, stage: m.seenStage, ready, grow, open: !!open, playedToday: p.snap.playedToday, resting, sleep: resting && why !== "break", bond: p.snap.bond.level }));
  const [said, setSaid] = useState(0);
  const [dress, setDress] = useState(false);
  // きょうのたまごが かえるところ。shake：ゆれている、born：うまれた
  const [birth, setBirth] = useState<{ id: string; born: boolean } | null>(null);
  const daily = p.snap.daily;
  const hatchDaily = () => {
    void p.onDaily().then((id) => {
      if (!id) return;
      setBirth({ id, born: false });
      setTimeout(() => setBirth({ id, born: true }), document.querySelector(".app.still") ? 0 : 1600);
    });
  };
  // 新しい そうびを 手に入れた時の みじかい曲
  const gearNews = p.snap.newGear.length;
  useEffect(() => {
    if (gearNews) jingle("treasure");
  }, [gearNews]);
  const theme = settings.theme ?? "standard";
  // つづきから・たまごを見る・ようすを見る（いちばん上の金のボタン）
  const first =
    ready || grow || legend ? (
      <Btn kind="main" className="tile-go" onClick={ready ? p.onHatch : grow ? p.onGrow : p.onLegend}>
        ▶ {ready ? "たまごを見る" : grow ? "ようすを見る" : "でんせつの すがたへ"}
      </Btn>
    ) : (
      (open || settings.last) && (
        <Btn kind="main" className="tile-go" onClick={p.onContinue}>
          ▶ つづきから
          <small>
            <T>{open ? `${describe(open.setting)}　のこり${left}{問|もん}` : describe(settings.last!)}</T>
          </small>
        </Btn>
      )
    );
  return (
    <main className={`home theme-${theme}`}>
      <Scene theme={theme} className={resting && why === "night" ? "night" : ""}>
        {/* 場面のかざり：わく・光の柱・まほうじんの台・光のつぶ */}
        <span className="scene-fx" aria-hidden>
          <i className="spot" />
          <i className="motes" />
          <i className="altar" style={{ "--el": elColor } as CSSProperties} />
        </span>
        <section className="window hud" style={{ "--el": elColor } as CSSProperties}>
          <span className="crest" aria-hidden>
            <T>{egg ? "？" : ELEMENTS[pal ? buddy.element : SPECIES[m.species].type].name}</T>
          </span>
          <div className="who">
            <h1>
              <T>{pal ? buddy.name : form.name}</T>
            </h1>
            {!egg && (
              <b className="lv">
                <small>Lv</small>
                {gr.level}
              </b>
            )}
          </div>
          {final && (
            <p className="final-tag">
              <em>
                <T>{"さいしゅう{進化|しんか}"}</T>
              </em>
            </p>
          )}
          {titleOf(settings.title) && (
            <p className="hud-title">
              <T>{`しょうごう：${titleOf(settings.title)!.name}`}</T>
            </p>
          )}
          {ready ? (
            <p>たまごが、ことこと動いているよ。</p>
          ) : (
            <>
              <Bar value={gr.into} max={gr.need} label="けいけんち" />
              <p className="small">
                <T>{egg ? `かえるまで、あと${gr.need - gr.into}の{経験値|けいけんち}` : `つぎのレベルまで、あと${gr.need - gr.into}の{経験値|けいけんち}`}</T>
              </p>
              {grow && !pal && (
                <p className="small">
                  <T>{"なんだか、ようすがかわってきたみたい…"}</T>
                </p>
              )}
            </>
          )}
          {!egg && (
            <div className="bond" role="img" aria-label={`なかよし度 ${p.snap.bond.level}／${p.snap.bond.max}`}>
              <small>なかよし</small>
              {Array.from({ length: p.snap.bond.max }, (_, i) => (
                <Heart key={i} on={i < p.snap.bond.level} />
              ))}
            </div>
          )}
        </section>
        <div className="home-tools">
          <button type="button" className="dress-btn" onClick={() => setDress(true)}>
            <HangerIcon />
            きせかえ
          </button>
          <button type="button" className="gear" onClick={p.onSettings}>
            <GearIcon />
            <T>{"{設定|せってい}"}</T>
          </button>
        </div>
        <button type="button" className="hero-btn" onClick={p.onHero} aria-label="じぶんの すがたを かえる">
          <Hero look={settings.hero} size={96} real gear={p.snap.gear} />
        </button>
        <button type="button" className="buddy" onClick={() => setSaid(said + 1)} aria-label="なでる">
          {said > 0 && (
            <span key={`h${said}`} className="hearts-up" aria-hidden>
              {Array.from({ length: p.snap.bond.level >= 4 ? 3 : 1 }, (_, i) => (
                <Heart key={i} on />
              ))}
            </span>
          )}
          {said === 0 && !resting && <span className="pet-hint">タッチで なでる</span>}
          <span key={said} className="bubble" aria-live="polite">
            <T>{lines[said % lines.length]}</T>
          </span>
          <span key={`hop${said}`} className={said ? "hop pet" : undefined}>
            {pal ? <img className="monster idle" src={ENEMIES[pal].image} alt={buddy.name} width={240} height={240} draggable={false} /> : <MonsterArt species={m.species} stage={m.seenStage} branch={m.branch} size={240} idle />}
          </span>
        </button>
      </Scene>
      {resting ? (
        <nav className="menu side">
          <section className={`window rest${why && why !== "break" ? " sleep" : ""}`} role="status">
            {why === "night" ? (
              <>
                <h2>
                  <T>{"お{休|やす}みタイム"}</T>
                </h2>
                <p>
                  <T>{`{夜|よる}${GAME.rest.nightFrom - 12}{時|じ}から {朝|あさ}${GAME.rest.nightTo}{時|じ}までは、モンスターも ねむっているよ。また {朝|あさ}に {会|あ}おうね。`}</T>
                </p>
              </>
            ) : why === "day" ? (
              <>
                <h2>
                  <T>{"きょうは ここまで"}</T>
                </h2>
                <p>
                  <T>{`きょうは ${GAME.rest.dayMaxMin / 60}{時間|じかん} がんばったね。つづきは あしたの {朝|あさ}${GAME.rest.nightTo}{時|じ}から できるよ。`}</T>
                </p>
              </>
            ) : (
              <>
                <h2>
                  <T>{"ひと{休|やす}み"}</T>
                </h2>
                <Bar value={GAME.rest.breakMin - leftMin} max={GAME.rest.breakMin} label="休けい" />
                <p>
                  <T>{`{続|つづ}けて${GAME.rest.playMin}分{練習|れんしゅう}したので、${GAME.rest.breakMin}分{休|やす}けいだよ。あと${leftMin}分で、またできるよ。`}</T>
                </p>
              </>
            )}
            {open && (
              <p className="small">
                <T>{why === "break" ? "とちゅうのバトルは、{休|やす}けいのあと「つづきから」でできるよ。" : "とちゅうのバトルは、つぎに あそぶ時に「つづきから」でできるよ。"}</T>
              </p>
            )}
          </section>
        </nav>
      ) : (
        <nav className={`menu side${egg ? " is-egg" : ""}`}>
          {GAME.rest.dayMaxMin - p.snap.playedMin <= 30 && (
            <p className="window play-left" role="status">
              <T>{`きょう あそべるのは、あと${Math.max(1, GAME.rest.dayMaxMin - p.snap.playedMin)}分`}</T>
            </p>
          )}
          {p.snap.newGear.length > 0 && (
            <section className="window new-gear" role="status">
              <h2>
                <T>{"たからばこを あけた！"}</T>
              </h2>
              <ul>
                {p.snap.newGear.map((id) => (
                  <li key={id}>
                    <span className="gear-pic" dangerouslySetInnerHTML={{ __html: gearIcon(GEAR_BY_ID[id]) }} />
                    <T>{`${GEAR_BY_ID[id].name}を 手に入れた！`}</T>
                  </li>
                ))}
              </ul>
              <div className="new-gear-go">
                <Btn kind="main" onClick={() => (p.onSeeGear(), p.onHero())}>
                  <T>{"つけてみる"}</T>
                </Btn>
                <Btn onClick={p.onSeeGear}>
                  <T>{"あとで"}</T>
                </Btn>
              </div>
            </section>
          )}
          {first}
          {!egg && (
            <Btn kind="adv" className="tile" onClick={p.onAdventure}>
              <SwordIcon className="deco" />
              <span>
                <T>{"{冒険|ぼうけん}に {出|で}る"}</T>
                <small>
                  <T>{"どうくつの おくで、ボスが {待|ま}っている"}</T>
                </small>
              </span>
            </Btn>
          )}
          <Btn kind={first ? "plain" : "main"} className="tile prac" onClick={p.onPrepare}>
            <PenIcon className="deco" />
            <span>
              <T>{"しゅぎょう"}</T>
              <small>
                <T>{"わざを おぼえて、{強|つよ}くなろう"}</T>
              </small>
            </span>
          </Btn>
          <div className="icons">
            {!egg && (
              <>
                <Btn className="icon-btn" onClick={p.onWeak} disabled={p.snap.weak === 0}>
                  <TargetIcon />
                  <T>{"リベンジ"}</T>
                  {p.snap.weak > 0 && <em className="badge">{Math.min(p.snap.weak, 10)}</em>}
                </Btn>
                <Btn className="icon-btn" onClick={p.onZukan}>
                  <BookIcon />
                  ずかん
                </Btn>
                <Btn className="icon-btn" onClick={p.onRecord}>
                  <ShieldIcon />
                  つよさ
                </Btn>
              </>
            )}
            {!egg && (
              <Btn className="icon-btn" onClick={p.onGuild}>
                <GuildIcon />
                <T>{"ギルド"}</T>
                {p.snap.questReady > 0 && <em className="badge">{p.snap.questReady}</em>}
              </Btn>
            )}
            <Btn className="icon-btn family-btn" onClick={p.onFamily}>
              <PeopleIcon />
              <T>{"ふたりで"}</T>
            </Btn>
            <Btn className="icon-btn raid-btn" onClick={p.onRaid}>
              <RaidIcon />
              <T>{"みんなで"}</T>
            </Btn>
          </div>
          {daily && !daily.hatched && (
            <button type="button" className={`daily-egg${daily.count >= daily.need ? " ready" : ""}`} onClick={daily.count >= daily.need ? hatchDaily : undefined} aria-disabled={daily.count < daily.need}>
              <EggIcon color={ELEMENTS[ENEMIES[daily.id].element].color} />
              <span className="daily-text">
                <b>
                  <T>{daily.count >= daily.need ? "きょうの たまごが かえる！" : "きょうの たまご"}</T>
                </b>
                <small>
                  <T>{daily.count >= daily.need ? "タッチして かえそう" : `${ELEMENTS[ENEMIES[daily.id].element].name}の けはい…　どこで{正解|せいかい}しても そだつ`}</T>
                </small>
                {daily.count < daily.need && (
                  <span className="daily-bar">
                    <Bar value={daily.count} max={daily.need} label="きょうの たまご" />
                    <small>
                      <T>{`{正解|せいかい} ${daily.count}／${daily.need}`}</T>
                    </small>
                  </span>
                )}
              </span>
            </button>
          )}
        </nav>
      )}
      {birth && (
        <div className="daily-birth" role="dialog" aria-label="きょうの たまご">
          <section className="window">
            {birth.born ? (
              <>
                <img className="born" src={ENEMIES[birth.id as EnemyId].image} alt="" width={160} height={160} />
                <h2>
                  <T>{`${ENEMIES[birth.id as EnemyId].name}が うまれた！`}</T>
                </h2>
                <p>
                  <T>{"{仲間|なかま}に なったよ。ずかんで えらぶと、いっしょに たたかえる。"}</T>
                </p>
                <Btn kind="main" onClick={() => (setBirth(null), p.onRefresh())}>
                  やったね！
                </Btn>
              </>
            ) : (
              <span className="shaking">
                <EggIcon color={ELEMENTS[ENEMIES[birth.id as EnemyId].element].color} />
              </span>
            )}
          </section>
        </div>
      )}
      {dress && (
        <div className="dress" role="dialog" aria-label="きせかえ" onClick={() => setDress(false)}>
          <section className="window" onClick={(e) => e.stopPropagation()}>
            <h2>きせかえ</h2>
            <div className="looks">
              {THEMES.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  className={`look look-${t.id}`}
                  aria-pressed={theme === t.id}
                  onClick={() => {
                    p.onTheme(t.id);
                    setDress(false);
                  }}
                >
                  <span className="swatch" aria-hidden />
                  <b>{t.name}</b>
                </button>
              ))}
            </div>
            <Btn kind="quiet" onClick={() => setDress(false)}>
              とじる
            </Btn>
          </section>
        </div>
      )}
    </main>
  );
}

/** きょうのたまご（属性の色の もよう） */
function EggIcon({ color }: { color: string }) {
  return (
    <svg className="egg-icon" viewBox="0 0 60 72" aria-hidden>
      <path d="M30 4C14 4 5 28 5 44c0 15 11 24 25 24s25-9 25-24C55 28 46 4 30 4z" fill="#fffaf0" stroke="#3a3346" strokeWidth="4" />
      <circle cx="20" cy="38" r="6" fill={color} />
      <circle cx="38" cy="26" r="5" fill={color} />
      <circle cx="40" cy="50" r="7" fill={color} />
      <circle cx="24" cy="58" r="3.5" fill={color} />
    </svg>
  );
}
