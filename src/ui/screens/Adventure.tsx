import { useEffect, useState } from "react";
import { DUNGEONS, FLOORS, newRun, type Dungeon, type Run } from "../../engine/adventure";
import { ENEMIES } from "../../monsters/catalog";
import { ELEMENTS } from "../../monsters/elements";
import type { Store } from "../../storage/db";
import { Btn, Medal, T } from "../bits";

/** 冒険の入口。練習ごとのダンジョンから選ぶ */
export function Adventure({ store, myMax, onBack, onGo }: { store: Store; myMax: number; onBack: () => void; onGo: (dungeon: string) => void }) {
  const [runs, setRuns] = useState<Record<string, Run> | null>(null);
  const [sel, setSel] = useState<Dungeon | null>(null);
  useEffect(() => {
    void store.runs().then(setRuns);
  }, [store]);
  if (!runs) return <main className="page" aria-busy="true" />;
  const run = sel ? (runs[sel.id] ?? newRun(sel.id)) : null;
  return (
    <main className="page adventure">
      <header className="top">
        <Btn onClick={onBack}>もどる</Btn>
        <h1>
          <T>{"{冒険|ぼうけん}"}</T>
        </h1>
      </header>
      <p className="small">
        <T>{"5{階|かい}のボスをたおすと、メダルがもらえるよ。HPは{次|つぎ}の{階|かい}に{持|も}ちこし。HPがなくなったら1{階|かい}からやり直し。"}</T>
      </p>
      {sel && run && (
        <section className="window floors" style={{ "--el": sel.element ? ELEMENTS[sel.element].color : "#7d6be0" } as React.CSSProperties}>
          <h2>
            <T>{sel.name}</T>
          </h2>
          <ol className="tower">
            {Array.from({ length: FLOORS }, (_, i) => FLOORS - i).map((f) => (
              <li key={f} className={f === run.floor ? "now" : f < run.floor ? "done" : ""}>
                <b>
                  <T>{`${f}{階|かい}`}</T>
                </b>
                <span>
                  <T>{f === FLOORS ? `ボス：${run.medal ? ENEMIES[sel.boss].name : "？？？"}` : f < run.floor ? "クリア" : f === run.floor ? "ここから" : ""}</T>
                </span>
              </li>
            ))}
          </ol>
          <p className="small">
            <T>{run.hp !== null ? `のこりHP ${run.hp}／${myMax}` : `HP ${myMax}で{出発|しゅっぱつ}`}</T>
          </p>
          <div className="row two">
            <Btn kind="main" onClick={() => onGo(sel.id)}>
              <T>{`${run.floor}{階|かい}へ すすむ`}</T>
            </Btn>
            <Btn onClick={() => setSel(null)}>ほかをえらぶ</Btn>
          </div>
        </section>
      )}
      <div className="dungeons">
        {DUNGEONS.map((d) => {
          const r = runs[d.id] ?? newRun(d.id);
          return (
            <button
              key={d.id}
              type="button"
              className={`dungeon${sel?.id === d.id ? " sel" : ""}`}
              style={{ "--el": d.element ? ELEMENTS[d.element].color : "#7d6be0" } as React.CSSProperties}
              onClick={() => setSel(d)}
            >
              <span className="mark">{r.medal ? <Medal size={44} /> : <img src={ENEMIES[d.boss].image} alt="" className="silhouette" width={56} height={56} />}</span>
              <b>
                <T>{d.name}</T>
              </b>
              <small>
                <T>{r.floor > 1 ? `${r.floor}{階|かい}から` : r.medal ? `クリア ${r.clears}{回|かい}` : "1{階|かい}から"}</T>
              </small>
            </button>
          );
        })}
      </div>
    </main>
  );
}
