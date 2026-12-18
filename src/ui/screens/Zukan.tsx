import { useEffect, useState } from "react";
import { DUNGEONS, type Run } from "../../engine/adventure";
import { ENEMIES, ENEMY_IDS } from "../../monsters/catalog";
import { ELEMENTS } from "../../monsters/elements";
import { THINGS } from "../../monsters/things";
import type { Store } from "../../storage/db";
import { Btn, Medal, T } from "../bits";

const FROM: Record<string, string> = { moyan: "もや", goturou: "いわ", kinoppe: "きのこ", ...Object.fromEntries(THINGS.map((t) => [t.id, t.from])) };

/** 図鑑：バトルで出会ったモンスターと、冒険のメダル。まだ出会っていないものは影だけ */
export function Zukan({ store, onBack }: { store: Store; onBack: () => void }) {
  const [seen, setSeen] = useState<Set<string> | null>(null);
  const [runs, setRuns] = useState<Record<string, Run>>({});
  const [sel, setSel] = useState<string | null>(null);
  useEffect(() => {
    void store.seen().then(setSeen);
    void store.runs().then(setRuns);
  }, [store]);
  if (!seen) return <main className="page" aria-busy="true" />;
  const s = sel ? ENEMIES[sel] : null;
  return (
    <main className="page zukan">
      <header className="top">
        <Btn onClick={onBack}>もどる</Btn>
        <h1>
          <T>{"ずかん"}</T>
        </h1>
      </header>
      <section className="window medals">
        <h2>メダル</h2>
        <div className="medal-row">
          {DUNGEONS.map((d) => (
            <figure key={d.id} className={runs[d.id]?.medal ? "got" : ""}>
              <Medal size={48} off={!runs[d.id]?.medal} />
              <figcaption>
                <T>{d.name}</T>
              </figcaption>
            </figure>
          ))}
        </div>
      </section>
      {s && sel && (
        <section className="window zukan-detail">
          <img src={s.image} alt={s.name} width={140} height={140} />
          <div>
            <h2>
              <em className="type" style={{ background: ELEMENTS[s.element].color }}>
                <T>{ELEMENTS[s.element].name}</T>
              </em>
              {s.name}
            </h2>
            <p>
              <T>{`もとになったもの：${FROM[sel] ?? "？"}`}</T>
            </p>
          </div>
        </section>
      )}
      <p className="small">
        <T>{`{出会|であ}ったモンスター　${ENEMY_IDS.filter((id) => seen.has(id)).length}／${ENEMY_IDS.length}`}</T>
      </p>
      <div className="zukan-grid">
        {ENEMY_IDS.map((id, i) => {
          const e = ENEMIES[id];
          const met = seen.has(id);
          return (
            <button key={id} type="button" className={`entry${met ? "" : " unknown"}${sel === id ? " sel" : ""}`} disabled={!met} onClick={() => setSel(id)}>
              <small>{String(i + 1).padStart(3, "0")}</small>
              <img src={e.image} alt={met ? e.name : "まだ出会っていない"} className={met ? "" : "silhouette"} width={72} height={72} />
              <span>{met ? e.name : "？？？"}</span>
            </button>
          );
        })}
      </div>
    </main>
  );
}
