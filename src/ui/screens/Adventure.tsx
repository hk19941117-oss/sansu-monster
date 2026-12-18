import { useEffect, useRef, useState } from "react";
import { DUNGEONS, FLOORS, isOpen, newRun, type Dungeon, type Run } from "../../engine/adventure";
import { ENEMIES } from "../../monsters/catalog";
import { ELEMENTS } from "../../monsters/elements";
import type { Monster, Store } from "../../storage/db";
import { Btn, Medal, MonsterArt, T } from "../bits";

/** ステージの置き場所（%）。道はジグザグに進み、最後がボス */
const SPOTS = [
  [14, 22],
  [38, 62],
  [62, 22],
  [86, 62],
  [50, 100],
] as const;
const color = (d: Dungeon) => (d.element ? ELEMENTS[d.element].color : "#7d6be0");

/** 冒険のマップ。ステージを道にそって進み、ボスをたおすと次のダンジョンが開く */
export function Adventure({ store, monster, myMax, onBack, onGo, onTower }: { store: Store; monster: Monster; myMax: number; onBack: () => void; onGo: (dungeon: string) => void; onTower: () => void }) {
  const [runs, setRuns] = useState<Record<string, Run> | null>(null);
  const [sel, setSel] = useState<Dungeon | null>(null);
  const here = useRef<HTMLElement>(null);
  useEffect(() => {
    void store.runs().then(setRuns);
  }, [store]);
  useEffect(() => {
    // いちばん先に進んでいるところまで、自動でスクロール
    here.current?.scrollIntoView({ block: "center" });
  }, [runs]);
  if (!runs) return <main className="page" aria-busy="true" />;
  // 今いるダンジョン：開いているうち、まだメダルがないいちばん先。全部メダルなら最後
  const cur = [...DUNGEONS.keys()].filter((i) => isOpen(runs, i)).find((i) => !runs[DUNGEONS[i].id]?.medal) ?? DUNGEONS.length - 1;
  const best = runs.tower?.best ?? 0;
  const run = sel ? (runs[sel.id] ?? newRun(sel.id)) : null;
  return (
    <main className="page adventure">
      <header className="top">
        <Btn onClick={onBack}>もどる</Btn>
        <h1>
          <T>{"{冒険|ぼうけん}マップ"}</T>
        </h1>
      </header>
      <button type="button" className="tower-banner" onClick={onTower}>
        <b>
          <T>{"{無限|むげん}タワー"}</T>
        </b>
        <span>
          <T>{`1{問|もん}正かいで1{階|かい}。上ほど時間が短くなるよ。{最高|さいこう} ${best}{階|かい}`}</T>
        </span>
        <em>のぼる</em>
      </button>
      <p className="small">
        <T>{"5{階|かい}のボスをたおすと、{次|つぎ}のダンジョンが{開|ひら}くよ。HPは{次|つぎ}の{階|かい}に{持|も}ちこし。HPがなくなったら1{階|かい}から。"}</T>
      </p>
      <div className="map">
        {DUNGEONS.map((d, i) => {
          const r = runs[d.id] ?? newRun(d.id);
          const open = isOpen(runs, i);
          return (
            <section key={d.id} ref={i === cur ? here : undefined} className={`area${open ? "" : " locked"}`} style={{ "--el": color(d) } as React.CSSProperties}>
              <h2>
                {r.medal && <Medal size={30} />}
                <T>{d.name}</T>
                {r.medal && (
                  <small>
                    <T>{`クリア ${r.clears}{回|かい}`}</T>
                  </small>
                )}
              </h2>
              <div className="stages">
                <svg className="road" viewBox="0 0 100 120" preserveAspectRatio="none" aria-hidden>
                  <polyline points={SPOTS.map(([x, y]) => `${x},${y}`).join(" ")} />
                </svg>
                {SPOTS.map(([x, y], k) => {
                  const f = k + 1;
                  const boss = f === FLOORS;
                  const state = !open ? "lock" : f < r.floor ? "done" : f === r.floor ? "now" : "next";
                  return (
                    <button
                      key={f}
                      type="button"
                      className={`stage ${state}${boss ? " boss" : ""}`}
                      style={{ left: `${x}%`, top: `${(y / 120) * 100}%` }}
                      disabled={state !== "now"}
                      aria-label={`${f}階 ${state === "done" ? "クリア" : state === "now" ? "ここから" : ""}`}
                      onClick={() => setSel(d)}
                    >
                      {boss ? <img src={ENEMIES[d.boss].image} alt="" className={r.medal ? "" : "silhouette"} /> : <b>{state === "done" ? "★" : f}</b>}
                      {state === "now" && (
                        <span className="me">
                          <MonsterArt species={monster.species} stage={monster.seenStage} branch={monster.branch} size={44} />
                        </span>
                      )}
                    </button>
                  );
                })}
                {!open && (
                  <p className="lock-note">
                    <T>{`${DUNGEONS[i - 1] ? DUNGEONS[i - 1].name : ""}のボスをたおすと{開|ひら}くよ`}</T>
                  </p>
                )}
              </div>
            </section>
          );
        })}
      </div>
      {sel && run && (
        <div className="go-sheet" role="dialog" aria-label="出発">
          <section className="window" style={{ "--el": color(sel) } as React.CSSProperties}>
            <h2>
              <T>{`${sel.name}　${run.floor}{階|かい}${run.floor === FLOORS ? "（ボス）" : ""}`}</T>
            </h2>
            <p className="small">
              <T>{run.hp !== null ? `のこりHP ${run.hp}／${myMax}` : `HP ${myMax}で{出発|しゅっぱつ}`}</T>
            </p>
            <div className="row two">
              <Btn kind="main" onClick={() => onGo(sel.id)}>
                すすむ
              </Btn>
              <Btn onClick={() => setSel(null)}>やめる</Btn>
            </div>
          </section>
        </div>
      )}
    </main>
  );
}
