import { Fragment, useEffect, useRef, useState } from "react";
import { DUNGEONS, isOpen, isUra, newRun, placeOf, rankOf, type Dungeon, type Run } from "../../engine/adventure";
import { ENEMIES } from "../../monsters/catalog";
import { ELEMENTS } from "../../monsters/elements";
import type { Monster, Store } from "../../storage/db";
import { Btn, Medal, MonsterArt, T } from "../bits";

const color = (d: Dungeon) => (d.element ? ELEMENTS[d.element].color : "#7d6be0");

/** 冒険のマップ。ステージを道にそって進み、ボスをたおすと次のダンジョンが開く */
export function Adventure({ store, monster, onBack, onGo, onTower, onTrue }: { store: Store; monster: Monster; onBack: () => void; onGo: (dungeon: string) => void; onTower: () => void; onTrue: (dungeon: string) => void }) {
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
          <T>{"せかいちず"}</T>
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
          const sea = d.land === "mirai" && DUNGEONS[i - 1]?.land !== "mirai";
          const r = runs[d.id] ?? newRun(d.id);
          const open = isOpen(runs, i);
          const ura = isUra(d);
          const rank = rankOf(d, r);
          return (
            <Fragment key={d.id}>
            {sea && (
              <header className="land-head">
                <h2>
                  <T>{"{未来|みらい}の{大陸|たいりく}"}</T>
                </h2>
                <p>
                  <T>{"これから{習|なら}う{問題|もんだい}で たたかう{大陸|たいりく}。でも、つかう{考|かんが}え{方|かた}は、もう{知|し}っているものばかり。"}</T>
                </p>
              </header>
            )}
            <section ref={i === cur ? here : undefined} className={`area${open ? "" : " locked"}${ura ? " ura" : ""}${d.land ? " mirai" : ""}`} style={{ "--el": color(d) } as React.CSSProperties}>
              <h2>
                {r.medal && <Medal size={30} />}
                {r.trueMedal && <Medal size={30} true />}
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
                {d.grade && <em className="grade-tag">{d.grade}</em>}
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
                  {r.medal && (
                    <Btn className="true-btn" onClick={() => onTrue(d.id)}>
                      <T>{r.trueMedal ? "{真|しん}の{姿|すがた}と もう一度" : "ボスの {真|しん}の{姿|すがた}に いどむ"}</T>
                    </Btn>
                  )}
                  <Btn kind={i === cur ? "main" : undefined} onClick={() => onGo(d.id)}>
                    ダンジョンへ すすむ
                  </Btn>
                </div>
              ) : (
                <p className="lock-note">
                  <T>{ura ? "10のダンジョンのメダルを{全部|ぜんぶ}あつめると、なにかが{起|お}こる…" : sea ? "はじまりの{大陸|たいりく}の、10のメダルを あつめると、{海|うみ}をわたれる" : `${DUNGEONS[i - 1] ? DUNGEONS[i - 1].name : ""}のボスをたおすと{開|ひら}くよ`}</T>
                </p>
              )}
            </section>
            </Fragment>
          );
        })}
      </div>
    </main>
  );
}
