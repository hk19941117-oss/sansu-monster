import { useEffect, useState } from "react";
import type { Growth } from "../../engine/progress";
import { GAME } from "../../config/game";
import { formOf } from "../../monsters/catalog";
import { linesOf } from "../../monsters/talk";
import type { Snapshot } from "../../storage/db";
import { Bar, Btn, Heart, MonsterArt, T } from "../bits";
import { Scene } from "../Scene";
import { describe } from "./describe";

export function Home(p: { snap: Snapshot; growth: Growth; onContinue: () => void; onPrepare: () => void; onSettings: () => void; onHatch: () => void; onGrow: () => void; onRecord: () => void; onAdventure: () => void; onZukan: () => void; onWeak: () => void; onRefresh: () => void }) {
  const m = p.snap.monster!;
  const { open, settings } = p.snap;
  const ready = m.seenStage === "egg" && p.growth.stage === "baby";
  const form = formOf(m.species, m.seenStage, m.branch);
  const grow = p.snap.growReady;
  const egg = m.seenStage === "egg";
  const left = open ? open.questions.length - open.index : 0;
  const until = ready || grow ? null : p.snap.restUntil;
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
  const [lines] = useState(() => linesOf({ species: m.species, stage: m.seenStage, ready, grow, open: !!open, playedToday: p.snap.playedToday, resting, bond: p.snap.bond.level }));
  const [said, setSaid] = useState(0);
  return (
    <main className="home">
      <Scene>
        <button type="button" className="gear" onClick={p.onSettings}>
          <T>{"{設定|せってい}"}</T>
        </button>
        <button type="button" className="buddy" onClick={() => setSaid(said + 1)}>
          {said > 0 && p.snap.bond.level >= 4 && (
            <span key={`h${said}`} className="hearts-up" aria-hidden>
              <Heart on />
              <Heart on />
              <Heart on />
            </span>
          )}
          <span key={said} className="bubble" aria-live="polite">
            <T>{lines[said % lines.length]}</T>
          </span>
          <span key={`hop${said}`} className={said ? "hop" : undefined}>
            <MonsterArt species={m.species} stage={m.seenStage} branch={m.branch} size={240} idle />
          </span>
        </button>
      </Scene>
      <section className="window status">
        <div className="who">
          <h1>
            <T>{form.name}</T>
          </h1>
          {!egg && <b>レベル {p.growth.level}</b>}
        </div>
        {!egg && (
          <div className="bond" role="img" aria-label={`なかよし度 ${p.snap.bond.level}／${p.snap.bond.max}`}>
            <small>なかよし</small>
            {Array.from({ length: p.snap.bond.max }, (_, i) => (
              <Heart key={i} on={i < p.snap.bond.level} />
            ))}
          </div>
        )}
        {ready ? (
          <p>たまごが、ことこと動いているよ。</p>
        ) : (
          <>
            <Bar value={p.growth.into} max={p.growth.need} label="けいけんち" />
            <p className="small">
              <T>{egg ? `かえるまで、あと${p.growth.need - p.growth.into}の{経験値|けいけんち}` : `つぎのレベルまで、あと${p.growth.need - p.growth.into}の{経験値|けいけんち}`}</T>
            </p>
            {grow && (
              <p className="small">
                <T>{"なんだか、ようすがかわってきたみたい…"}</T>
              </p>
            )}
          </>
        )}
      </section>
      {resting ? (
        <section className="window rest" role="status">
          <h2>
            <T>{"ひと{休|やす}み"}</T>
          </h2>
          <Bar value={GAME.rest.breakMin - leftMin} max={GAME.rest.breakMin} label="休けい" />
          <p>
            <T>{`{続|つづ}けて${GAME.rest.playMin}分{練習|れんしゅう}したので、${GAME.rest.breakMin}分{休|やす}けいだよ。あと${leftMin}分で、またできるよ。`}</T>
          </p>
          {open && (
            <p className="small">
              <T>{"とちゅうのバトルは、{休|やす}けいのあと「つづきから」でできるよ。"}</T>
            </p>
          )}
        </section>
      ) : (
        <nav className="menu">
          {ready || grow ? (
            <Btn kind="main" onClick={ready ? p.onHatch : p.onGrow}>
              {ready ? "たまごを見る" : "ようすを見る"}
            </Btn>
          ) : (
            (open || settings.last) && (
              <Btn kind="main" onClick={p.onContinue}>
                つづきから
                <small>
                  <T>{open ? `${describe(open.setting)}　のこり${left}{問|もん}` : describe(settings.last!)}</T>
                </small>
              </Btn>
            )
          )}
          <Btn kind={open || settings.last || ready || grow ? "plain" : "main"} onClick={p.onPrepare}>
            <T>{"算数の{練習|れんしゅう}"}</T>
            <small>
              <T>{"{問題|もんだい}の{種類|しゅるい}と数をえらぶ"}</T>
            </small>
          </Btn>
          {!egg && (
            <Btn kind="adv" onClick={p.onAdventure}>
              <T>{"{冒険|ぼうけん}"}</T>
              <small>
                <T>{"ダンジョンの5{階|かい}で、ボスが{待|ま}っている"}</T>
              </small>
            </Btn>
          )}
          {!egg && (
            <div className="row three subs">
              <Btn onClick={p.onWeak} disabled={p.snap.weak === 0}>
                <T>{"{苦手|にがて}{克服|こくふく}"}</T>
                <small>
                  <T>{p.snap.weak ? `もう一度ためしたい{問題|もんだい} ${Math.min(p.snap.weak, 10)}こ` : "今はないよ"}</T>
                </small>
              </Btn>
              <Btn onClick={p.onRecord}>
                <T>{"{学習|がくしゅう}の{記録|きろく}"}</T>
                <small>
                  <T>{"できること・学び方"}</T>
                </small>
              </Btn>
              <Btn onClick={p.onZukan}>
                ずかん
                <small>
                  <T>{"モンスターとメダル"}</T>
                </small>
              </Btn>
            </div>
          )}
        </nav>
      )}
    </main>
  );
}
