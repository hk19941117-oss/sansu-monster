import { useEffect, useState } from "react";
import { DUNGEONS, type Run } from "../../engine/adventure";
import { NEXT, ENEMIES, ENEMY_IDS } from "../../monsters/catalog";
import { ELEMENTS } from "../../monsters/elements";
import { FIRST_THREE, THINGS } from "../../monsters/things";
import type { Monster, Store } from "../../storage/db";
import { Bar, Btn, buddyOf, Medal, plain, T } from "../bits";
import { GAME } from "../../config/game";
import { friendGrowthOf } from "../../engine/progress";
import { friendTotalOf } from "../../storage/db";
import { LINES, linesDone, setsOf } from "../../engine/collections";

/** 図鑑にのせる中身。はじめの3体と、身近なもののモンスター */
const INFO: Record<string, { from: string; desc: string; height: string; weight: string; next?: string }> = { ...FIRST_THREE, ...Object.fromEntries(THINGS.map((t) => [t.id, t])) };
/** 進化する前のすがた */
const PREV: Record<string, string> = Object.fromEntries(THINGS.filter((t) => t.next).map((t) => [t.next!, t.id]));

/** 図鑑：バトルで出会ったモンスターと、冒険のメダル。まだ出会っていないものは影だけ */
export function Zukan({ store, monster, onBack, onPartner }: { store: Store; monster: Monster; onBack: () => void; onPartner: (id: string | null) => void }) {
  const friends = monster.friends ?? [];
  const partner = buddyOf(monster).partner;
  const [seen, setSeen] = useState<Set<string> | null>(null);
  const [runs, setRuns] = useState<Record<string, Run>>({});
  const [old, setOld] = useState<Record<string, Run>>({});
  const [sel, setSel] = useState<string | null>(null);
  useEffect(() => {
    void store.seen().then(setSeen);
    void store.runs().then(setRuns);
    void store.chapter1Runs().then(setOld);
  }, [store]);
  if (!seen) return <main className="page" aria-busy="true" />;
  const s = sel ? ENEMIES[sel] : null;
  const info = sel ? INFO[sel] : null;
  const name = (id: string) => (seen.has(id) ? ENEMIES[id].name : "？？？");
  return (
    <main className="page zukan">
      <header className="top">
        <Btn onClick={onBack}>もどる</Btn>
        <h1>
          <T>{"ずかん"}</T>
        </h1>
      </header>
      <section className="window medals">
        <h2>
          <T>{"メダル（{第|だい}2{章|しょう}）"}</T>
        </h2>
        <div className="medal-row">
          {DUNGEONS.map((d) => (
            <figure key={d.id} className={runs[d.id]?.medal ? "got" : ""}>
              <Medal size={48} off={!runs[d.id]?.medal} true={!!runs[d.id]?.trueMedal} />
              <figcaption>
                <T>{d.name}</T>
              </figcaption>
            </figure>
          ))}
        </div>
      </section>
      {Object.values(old).some((r) => r.medal) && (
        <section className="window medals old">
          <h2>
            <T>{"{第|だい}1{章|しょう}の{記録|きろく}"}</T>
          </h2>
          <div className="medal-row">
            {DUNGEONS.filter((d) => old[d.id]?.medal).map((d) => (
              <figure key={d.id} className="got">
                <Medal size={40} true={!!old[d.id]?.trueMedal} />
                <figcaption>
                  <T>{d.name}</T>
                </figcaption>
              </figure>
            ))}
          </div>
        </section>
      )}
      <section className="window sets">
        <h2>
          <T>{"コンプリート"}</T>
        </h2>
        <ul>
          {setsOf(seen).map(({ set, got, done }) => (
            <li key={set.id} className={done ? "done" : ""}>
              <b>
                <T>{set.name}</T>
              </b>
              <Bar value={got} max={set.members.length} label={plain(set.name)} />
              <small>
                {got}／{set.members.length}
                {done ? "　コンプリート！" : ""}
              </small>
              <small className="reward">
                <T>{`ごほうび：${set.reward}`}</T>
              </small>
            </li>
          ))}
        </ul>
        <p className="small">
          <T>{`{進化|しんか}の つながりを、はじめから さいごまで そろえた{数|かず}：${linesDone(seen)}／${LINES.length}`}</T>
        </p>
      </section>
      {s && sel && info && (
        <section className="window zukan-detail" aria-live="polite">
          <img src={s.image} alt={s.name} width={150} height={150} />
          <div>
            <h2>
              <small>No.{String(ENEMY_IDS.indexOf(sel) + 1).padStart(3, "0")}</small>
              <em className="type" style={{ background: ELEMENTS[s.element].color }}>
                <T>{ELEMENTS[s.element].name}</T>
              </em>
              {s.name}
            </h2>
            <p className="desc">
              <T>{info.desc}</T>
            </p>
            <dl className="spec">
              <dt>もとになったもの</dt>
              <dd>
                <T>{info.from}</T>
              </dd>
              <dt>たかさ</dt>
              <dd>{info.height}</dd>
              <dt>おもさ</dt>
              <dd>
                <T>{info.weight}</T>
              </dd>
            </dl>
            {friends.includes(sel) && (
              <div className="friend-grow">
                {(() => {
                  const fg = friendGrowthOf(friendTotalOf(monster, sel));
                  return (
                    <p className="friend-lv">
                      <b>Lv {fg.level}</b>
                      <small>
                        <T>{`つぎのレベルまで、あと${fg.need - fg.into}の{経験値|けいけんち}`}</T>
                      </small>
                    </p>
                  );
                })()}
                {NEXT[sel] ? (
                  <>
                    <Bar value={Math.min(GAME.friend.evolveXp, monster.friendXp?.[sel] ?? 0)} max={GAME.friend.evolveXp} label="進化まで" />
                    <small>
                      <T>{`いっしょに たたかうと、{進化|しんか}に ちかづく（あと${Math.max(0, GAME.friend.evolveXp - (monster.friendXp?.[sel] ?? 0))}）`}</T>
                    </small>
                  </>
                ) : (
                  <p className="final-tag">
                    <em>
                      <T>{"さいしゅう{進化|しんか}"}</T>
                    </em>
                    <small>
                      <T>{"これ{以上|いじょう}は {進化|しんか}しない、さいごの すがた"}</T>
                    </small>
                  </p>
                )}
              </div>
            )}
            {friends.includes(sel) && (
              <div className="partner-pick">
                {partner === sel ? (
                  <>
                    <b>
                      <T>{"いっしょに たたかっている！"}</T>
                    </b>
                    <Btn onClick={() => onPartner(null)}>
                      <T>{`${buddyOf({ ...monster, partner: null }).name}に もどす`}</T>
                    </Btn>
                  </>
                ) : (
                  <Btn kind="main" onClick={() => onPartner(sel)}>
                    <T>{"いっしょに たたかう"}</T>
                  </Btn>
                )}
              </div>
            )}
            {(info.next || PREV[sel]) && (
              <p className="evo">
                <T>{PREV[sel] ? `${name(PREV[sel])}が{進化|しんか}したすがた。` : ""}</T>
                <T>{info.next ? `{進化|しんか}すると → ${name(info.next)}` : ""}</T>
              </p>
            )}
          </div>
        </section>
      )}
      <p className="small">
        <T>{`{出会|であ}ったモンスター　${ENEMY_IDS.filter((id) => seen.has(id)).length}／${ENEMY_IDS.length}　{仲間|なかま}　${friends.length}`}</T>
      </p>
      <div className="zukan-grid">
        {ENEMY_IDS.map((id, i) => {
          const e = ENEMIES[id];
          const met = seen.has(id);
          return (
            <button key={id} type="button" className={`entry${met ? "" : " unknown"}${sel === id ? " sel" : ""}${friends.includes(id) ? " friend" : ""}`} disabled={!met} onClick={() => setSel(id)}>
              <small>{String(i + 1).padStart(3, "0")}</small>
              {friends.includes(id) && <em className="friend-tag">{partner === id ? "いっしょ" : "なかま"}</em>}
              <img src={e.image} alt={met ? e.name : "まだ出会っていない"} className={met ? "" : "silhouette"} width={72} height={72} />
              <span>{met ? e.name : "？？？"}</span>
            </button>
          );
        })}
      </div>
    </main>
  );
}
