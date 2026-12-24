import { useEffect, useState, type CSSProperties } from "react";
import { DUNGEONS, isOpen, isUra, newRun, placeOf, rankOf, type Dungeon, type Run } from "../../engine/adventure";
import { ENEMIES } from "../../monsters/catalog";
import { ELEMENTS } from "../../monsters/elements";
import type { Monster, Store } from "../../storage/db";
import { Btn, Medal, T } from "../bits";
import { Hero } from "../Hero";
import type { HeroLook } from "../heroSvg";
import { Landmark, SPOTS, Terrain } from "../worldMap";

const color = (d: Dungeon) => (d.element ? ELEMENTS[d.element].color : "#7d6be0");

/** 冒険の せかいちず。大陸の地図の上のダンジョンをえらび、下の窓から入る。ボスをたおすと次のダンジョンが開く */
export function Adventure({ store, hero, onBack, onGo, onTower, onTrue }: { store: Store; monster: Monster; hero?: HeroLook; onBack: () => void; onGo: (dungeon: string) => void; onTower: () => void; onTrue: (dungeon: string) => void }) {
  const [runs, setRuns] = useState<Record<string, Run> | null>(null);
  const [sel, setSel] = useState<number | null>(null);
  useEffect(() => {
    void store.runs().then(setRuns);
  }, [store]);
  useEffect(() => {
    // いま いるダンジョンが 見えるところまで、自動で スクロール
    if (runs) document.querySelector(".spot.cur")?.scrollIntoView({ block: "center" });
  }, [runs]);
  if (!runs) return <main className="page" aria-busy="true" />;
  // 今いるダンジョン：開いているうち、まだメダルがないいちばん先。全部メダルなら最後
  const opens = [...DUNGEONS.keys()].filter((i) => isOpen(runs, i));
  const cur = opens.find((i) => !runs[DUNGEONS[i].id]?.medal) ?? opens.pop() ?? 0;
  const pick = sel ?? cur;
  const best = runs.tower?.best ?? 0;
  const miraiOpen = DUNGEONS.some((d, i) => d.land === "mirai" && isOpen(runs, i));

  const land = (which: "home" | "mirai") => {
    const idx = [...DUNGEONS.keys()].filter((i) => (which === "mirai" ? DUNGEONS[i].land === "mirai" : !DUNGEONS[i].land));
    const road = idx.filter((i) => !isUra(DUNGEONS[i]));
    const pts = road.map((i) => SPOTS[DUNGEONS[i].id]);
    const reach = road.filter((i) => isOpen(runs, i)).length;
    const locked = which === "mirai" && !miraiOpen;
    return (
      <section className={`world land-${which}${locked ? " fog" : ""}`}>
        {which === "home" ? (
          <h2 className="world-name">
            <T>{"はじまりの{大陸|たいりく}"}</T>
          </h2>
        ) : (
          <header className="land-head">
            <h2>
              <T>{"{未来|みらい}の{大陸|たいりく}"}</T>
            </h2>
            <p>
              <T>{"これから{習|なら}う{問題|もんだい}で たたかう{大陸|たいりく}。でも、つかう{考|かんが}え{方|かた}は、もう{知|し}っているものばかり。"}</T>
            </p>
          </header>
        )}
        <div className="world-map">
          <svg viewBox="0 0 600 600" aria-hidden="true">
            <Terrain land={which} />
            {/* 道：行けるところまでは はっきり、その先は うすく */}
            <polyline points={pts.map((p) => p.join(",")).join(" ")} fill="none" stroke="#1c1219" strokeWidth="9" strokeLinecap="round" strokeLinejoin="round" opacity=".35" />
            <polyline points={pts.map((p) => p.join(",")).join(" ")} fill="none" stroke="#f6ecd2" strokeWidth="5" strokeDasharray="2 12" strokeLinecap="round" strokeLinejoin="round" opacity=".55" />
            <polyline points={pts.slice(0, reach).map((p) => p.join(",")).join(" ")} fill="none" stroke="#fff6c0" strokeWidth="6" strokeDasharray="2 12" strokeLinecap="round" strokeLinejoin="round" />
            {which === "home" && <path d={`M${SPOTS.mix.join(" ")}Q420 40 ${SPOTS.ura.join(" ")}`} fill="none" stroke="#b98cff" strokeWidth="4" strokeDasharray="2 10" strokeLinecap="round" opacity={isOpen(runs, DUNGEONS.findIndex(isUra)) ? 1 : 0.35} />}
          </svg>
          {idx.map((i) => {
            const d = DUNGEONS[i];
            const r = runs[d.id] ?? newRun(d.id);
            const open = isOpen(runs, i);
            const ura = isUra(d);
            const rank = rankOf(d, r);
            const [x, y] = SPOTS[d.id];
            return (
              <button
                key={d.id}
                type="button"
                className={`spot${open ? "" : " locked"}${d.land ? " mirai" : ""}${ura ? " ura" : ""}${i === pick ? " sel" : ""}${i === cur ? " cur" : ""}`}
                style={{ left: `${(x / 600) * 100}%`, top: `${(y / 600) * 100}%`, "--el": color(d) } as CSSProperties}
                aria-label={ura && !open ? "？？？" : d.name.replace(/\{([^|}]*)\|[^}]*\}/g, "$1")}
                aria-pressed={i === pick}
                onClick={() => setSel(i)}
              >
                <svg viewBox="-42 -56 84 84" className="mark" aria-hidden="true">
                  <ellipse cx="0" cy="22" rx="34" ry="8" fill="#000" opacity=".22" />
                  {ura && !open ? <text y="10" textAnchor="middle" fontSize="40" fontWeight="800" fill="#fff" stroke="#1c1219" strokeWidth="2">？</text> : <Landmark id={d.id} color={color(d)} />}
                </svg>
                <span className="spot-name">
                  <T>{ura && !open ? "？？？" : d.name}</T>
                </span>
                {r.medal && (
                  <span className="spot-medal">
                    <Medal size={22} true={!!r.trueMedal} />
                  </span>
                )}
                {open && rank > 0 && <span className="stars">{"★".repeat(rank + 1)}</span>}
                {!open && !ura && (
                  <svg className="spot-lock" viewBox="0 0 20 22" aria-hidden="true">
                    <path d="M5 10V7a5 5 0 0 1 10 0v3" fill="none" stroke="#1c1219" strokeWidth="2.6" />
                    <rect x="2" y="9" width="16" height="12" rx="2" fill="#f2c14a" stroke="#1c1219" strokeWidth="2" />
                  </svg>
                )}
                {i === cur && (
                  <span className="spot-hero">
                    <Hero look={hero} size={34} />
                  </span>
                )}
              </button>
            );
          })}
          {locked && (
            <div className="fog-note">
              <T>{"はじまりの{大陸|たいりく}の、10のメダルを あつめると、{海|うみ}をわたれる"}</T>
            </div>
          )}
        </div>
      </section>
    );
  };

  const d = DUNGEONS[pick];
  const r = runs[d.id] ?? newRun(d.id);
  const open = isOpen(runs, pick);
  const ura = isUra(d);
  const rank = rankOf(d, r);
  const firstMirai = d.land === "mirai" && DUNGEONS[pick - 1]?.land !== "mirai";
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
      <div className="worlds">
        {land("home")}
        {land("mirai")}
      </div>
      <section className={`window spot-info${open ? "" : " locked"}`} style={{ "--el": color(d) } as CSSProperties} aria-live="polite">
        <div className="spot-info-head">
          <h2>
            {r.medal && <Medal size={28} />}
            {r.trueMedal && <Medal size={28} true />}
            <T>{ura && !open ? "？？？" : d.name}</T>
            {open && rank > 0 && (
              <span className="stars" aria-label={`つよさ ほし${rank + 1}`}>
                {"★".repeat(rank + 1)}
              </span>
            )}
            {d.grade && <em className="grade-tag">{d.grade}</em>}
          </h2>
          {r.medal && (
            <small>
              <T>{`クリア ${r.clears}{回|かい}`}</T>
            </small>
          )}
        </div>
        <div className="area-row">
          <p className="quest">
            <T>
              {!open
                ? ura
                  ? "10のダンジョンのメダルを{全部|ぜんぶ}あつめると、なにかが{起|お}こる…"
                  : firstMirai
                    ? "はじまりの{大陸|たいりく}の、10のメダルを あつめると、{海|うみ}をわたれる"
                    : `${DUNGEONS[pick - 1] ? DUNGEONS[pick - 1].name : ""}のボスをたおすと{開|ひら}くよ`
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
        {open && (
          <div className="area-go">
            {r.medal && (
              <Btn className="true-btn" onClick={() => onTrue(d.id)}>
                <T>{r.trueMedal ? "{真|しん}の{姿|すがた}と もう一度" : "ボスの {真|しん}の{姿|すがた}に いどむ"}</T>
              </Btn>
            )}
            <Btn kind="main" onClick={() => onGo(d.id)}>
              ダンジョンへ すすむ
            </Btn>
          </div>
        )}
      </section>
    </main>
  );
}
