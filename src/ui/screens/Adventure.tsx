import { useEffect, useRef, useState } from "react";
import { DUNGEONS, GOAL, isOpen, newRun, placeOf, type Dungeon, type Run } from "../../engine/adventure";
import { ENEMIES } from "../../monsters/catalog";
import { ELEMENTS } from "../../monsters/elements";
import type { Monster, Store } from "../../storage/db";
import { Btn, Medal, MonsterArt, T } from "../bits";

const color = (d: Dungeon) => (d.element ? ELEMENTS[d.element].color : "#7d6be0");

/** 冒険のマップ。ステージを道にそって進み、ボスをたおすと次のダンジョンが開く */
export function Adventure({ store, monster, onBack, onGo, onTower }: { store: Store; monster: Monster; onBack: () => void; onGo: (dungeon: string) => void; onTower: () => void }) {
  const [runs, setRuns] = useState<Record<string, Run> | null>(null);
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
        <T>{"すごろくでゴールのボスをたおすと、{次|つぎ}のダンジョンが{開|ひら}くよ。HPがなくなったらスタートから。"}</T>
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
              <div className="track">
                <div className="lane">
                  <i style={{ width: `${(placeOf(r).pos / GOAL) * 100}%` }} />
                  <span className="me" style={{ left: `${(placeOf(r).pos / GOAL) * 100}%` }}>
                    {open && <MonsterArt species={monster.species} stage={monster.seenStage} branch={monster.branch} size={44} />}
                  </span>
                </div>
                <img src={ENEMIES[d.boss].image} alt="" className={`goal${r.medal ? "" : " silhouette"}`} />
              </div>
              {open ? (
                <div className="area-go">
                  <span>
                    <T>{placeOf(r).pos === 0 ? "スタート" : placeOf(r).pos >= GOAL ? "ボスのマス" : `${placeOf(r).pos}マスめ`}</T>
                  </span>
                  <Btn kind={i === cur ? "main" : undefined} onClick={() => onGo(d.id)}>
                    すごろくへ
                  </Btn>
                </div>
              ) : (
                <p className="lock-note">
                  <T>{`${DUNGEONS[i - 1] ? DUNGEONS[i - 1].name : ""}のボスをたおすと{開|ひら}くよ`}</T>
                </p>
              )}
            </section>
          );
        })}
      </div>
    </main>
  );
}
