import { useEffect, useRef, useState } from "react";
import { DUNGEONS, isOpen, isUra, newRun, placeOf, rankOf, type Dungeon, type Run } from "../../engine/adventure";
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
  const cur = [...DUNGEONS.keys()].filter((i) => isOpen(runs, i)).find((i) => !runs[DUNGEONS[i].id]?.medal) ?? [...DUNGEONS.keys()].filter((i) => isOpen(runs, i)).pop() ?? 0;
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
        <T>{"どうくつでかぎを見つけて、ボスをたおすと{次|つぎ}のダンジョンが{開|ひら}くよ。HPがなくなったら入口から。"}</T>
      </p>
      <div className="map">
        {DUNGEONS.map((d, i) => {
          const r = runs[d.id] ?? newRun(d.id);
          const open = isOpen(runs, i);
          const ura = isUra(d);
          const rank = rankOf(d, r);
          return (
            <section key={d.id} ref={i === cur ? here : undefined} className={`area${open ? "" : " locked"}${ura ? " ura" : ""}`} style={{ "--el": color(d) } as React.CSSProperties}>
              <h2>
                {r.medal && <Medal size={30} />}
                <T>{ura && !open ? "？？？" : d.name}</T>
                {open && rank > 0 && (
                  <span className="stars" aria-label={`つよさ ほし${rank + 1}`}>
                    {"★".repeat(rank + 1)}
                  </span>
                )}
                {r.medal && (
                  <small>
                    <T>{`クリア ${r.clears}{回|かい}`}</T>
                  </small>
                )}
              </h2>
              <div className="area-row">
                {open && <MonsterArt species={monster.species} stage={monster.seenStage} branch={monster.branch} size={56} />}
                <p className="quest">
                  <T>
                    {!open
                      ? ""
                      : rank > 0 && !placeOf(r, d).fight && !r.key
                        ? `つよさ★${rank + 1}。{制限|せいげん}時間が{短|みじか}く、{受|う}けるダメージが大きいぞ`
                      : placeOf(r, d).fight
                        ? "バトルのとちゅう！"
                        : r.key
                          ? "かぎを見つけた！ ボスのへやへ行こう"
                          : "どうくつのどこかにある、ボスのへやのかぎをさがそう"}
                  </T>
                </p>
                {!(ura && !open) && <img src={ENEMIES[d.boss].image} alt="" className={`goal${r.medal ? "" : " silhouette"}`} />}
              </div>
              {open ? (
                <div className="area-go">
                  <Btn kind={i === cur ? "main" : undefined} onClick={() => onGo(d.id)}>
                    ダンジョンに入る
                  </Btn>
                </div>
              ) : (
                <p className="lock-note">
                  <T>{ura ? "10のダンジョンのメダルを{全部|ぜんぶ}あつめると、なにかが{起|お}こる…" : `${DUNGEONS[i - 1] ? DUNGEONS[i - 1].name : ""}のボスをたおすと{開|ひら}くよ`}</T>
                </p>
              )}
            </section>
          );
        })}
      </div>
    </main>
  );
}
