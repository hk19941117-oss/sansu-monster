import { useEffect, useRef, useState, type CSSProperties } from "react";
import { myMaxOf, STAT_NAME, statOf, TRAIN, wazaOf, type Stat, type Train } from "../../engine/train";
import { FUTURE } from "../../engine/units";
import { TITLES, type TitleCtx } from "../../engine/titles";
import type { Run } from "../../engine/adventure";
import { bondOf, type Bond } from "../../engine/bond";
import { MARK, type Mastery, type MasteryState } from "../../engine/mastery";
import { growthOf } from "../../engine/progress";
import { clearlyUp, type TrendBar } from "../../engine/trend";
import type { PracticeSetting, UnitId } from "../../engine/types";
import { UNITS } from "../../engine/units";
import type { LegendState, Monster, Session, Store } from "../../storage/db";
import { GAME } from "../../config/game";
import { formOf, SPECIES } from "../../monsters/catalog";
import { ELEMENTS } from "../../monsters/elements";
import { WAYS } from "../../monsters/ways";
import { Bar, Btn, Heart, Medal, MonsterArt, T } from "../bits";
import { describe } from "./describe";

type Tab = "train" | "titles" | "ways" | "map" | "past";
type Stats = {
  chapter1?: number; questions: number; days: number; bond: Bond; medals: number; tower: number; runs: Record<string, Run>; sets: string[]; legend: boolean; weeklies: number; quests: number };
const STATE_NAME: Record<MasteryState, string> = { none: "まだ", practice: "れんしゅう{中|ちゅう}", mastered: "できる", review: "もう一度" };
const md = (day: string) => day.slice(5).replace(/^0/, "").replace("-0", "/").replace("-", "/");
const ORDER: UnitId[] = ["gyaku", "warizan", "amari", "nanju", "tashizan", "hikizan", "tani", "tokei"];
/** 問題を、答えをかくした形で（例 17÷5＝□あまり□） */
const ask = (m: Mastery) => {
  const u = UNITS[m.unit];
  if (u.lead) return u.lead(m.last);
  const ps = u.parts(m.last);
  return ps.map((p, i) => p + (i < ps.length - 1 ? "□" : "")).join("");
};

/** 学習の記録。RPGのステータス画面のように、上にモンスターのつよさ、下に学び方・できること・これまで */
export function Record({ store, monster, title, onTitle, onBack, onPractice, onWeak }: { store: Store; monster: Monster; title?: string | null; onTitle: (id: string | null) => void; onBack: () => void; onPractice: (s: PracticeSetting) => void; onWeak: () => void }) {
  const [tab, setTab] = useState<Tab>("train");
  const [stats, setStats] = useState<Stats | null>(null);
  const [m, setM] = useState<Map<string, Mastery> | null>(null);
  const [trend, setTrend] = useState<{ now: TrendBar[]; before: TrendBar[] | null } | null>(null);
  const [past, setPast] = useState<{ s: Session; n: number; self: number }[] | null>(null);
  const [legend, setLegend] = useState<LegendState | null>(null);
  useEffect(() => {
    void store.legendState(monster).then(setLegend);
    void store.mastery().then(setM);
    void store.trend(monster).then(setTrend);
    void (async () => {
      const ss = (await store.db.sessions.orderBy("startedAt").reverse().toArray()).filter((s) => s.monsterId === monster.id).slice(0, 30);
      const all = await store.db.attempts.where("monsterId").equals(monster.id).toArray();
      // 称号は、第1章で とった メダルも ふくめる
      const runs = await store.everRuns();
      const gc = await store.gearCtx(monster);
      const claimed = (await store.settingsNow()).quests ?? [];
      setStats({
        sets: gc.sets,
        legend: gc.legend,
        weeklies: gc.weeklies,
        quests: claimed.filter((k) => !k.endsWith("|all")).length,
        questions: all.filter((a) => !a.again).length,
        days: new Set(all.map((a) => a.day)).size,
        bond: bondOf(all),
        medals: Object.values(runs).filter((r) => r.medal).length,
        tower: runs.tower?.best ?? 0,
        runs,
        chapter1: gc.chapter1 ?? 0,
      });
      setPast(ss.map((s) => { const xs = all.filter((a) => a.sessionId === s.id && !a.again); return { s, n: xs.length, self: xs.filter((a) => a.outcome === "first").length }; }).filter((x) => x.n > 0));
    })();
  }, [store, monster]);

  return (
    <main className="page record">
      <header className="top">
        <Btn onClick={onBack}>もどる</Btn>
        <h1>つよさ</h1>
      </header>
      {stats && <Status monster={monster} stats={stats} />}
      <div className="tabs" role="tablist">
        {(
          [
            ["train", "しゅぎょう"],
            ["titles", "しょうごう"],
            ["ways", "まなびかた"],
            ["map", "できること"],
            ["past", "きろく"],
          ] as [Tab, string][]
        ).map(([k, name]) => (
          <button key={k} type="button" role="tab" aria-selected={tab === k} className="chip" onClick={() => setTab(k)}>
            {name}
          </button>
        ))}
      </div>
      {tab === "train" && <TrainTab train={monster.train} />}
      {tab === "titles" && stats && (
        <TitlesTab
          ctx={{ train: monster.train, runs: stats.runs, friends: (monster.friends ?? []).length, bond: stats.bond.level, bondMax: stats.bond.max, questions: stats.questions, days: stats.days, sets: stats.sets, legend: stats.legend, weeklies: stats.weeklies, quests: stats.quests, chapter1: stats.chapter1 }}
          title={title}
          onTitle={onTitle}
        />
      )}
      {tab === "map" && m && <MapTab m={m} onPractice={onPractice} onWeak={onWeak} />}
      {tab === "ways" && legend && <LegendCard s={legend} />}
      {tab === "ways" && trend && <WaysTab trend={trend} />}
      {tab === "past" && past && (
        <ul className="window past">
          {past.length === 0 && <li>まだ記録がないよ。</li>}
          {past.map(({ s, n, self }) => (
            <li key={s.id}>
              <span>{md(s.startedAt.slice(0, 10))}</span>
              <span>
                <T>{describe(s.setting)}</T>
              </span>
              <span>
                <T>{`${n}{問|もん}（自分の力で${self}{問|もん}）`}</T>
              </span>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}

/** モンスターのつよさ（RPGのステータスのまど） */
function Status({ monster, stats }: { monster: Monster; stats: Stats }) {
  const g = growthOf(monster.xp);
  const sp = SPECIES[monster.species];
  const el = ELEMENTS[sp.type];
  const form = formOf(monster.species, monster.seenStage, monster.branch);
  const egg = monster.seenStage === "egg";
  return (
    <section className="status" style={{ "--el": el.color } as CSSProperties}>
      <div className="portrait">
        <MonsterArt species={monster.species} stage={monster.seenStage} branch={monster.branch} size={180} idle />
      </div>
      <dl className="window sheet">
        <dt>なまえ</dt>
        <dd className="big">
          <T>{form.name}</T>
        </dd>
        <dt>レベル</dt>
        <dd className="big">{egg ? "−" : g.level}</dd>
        <dt>ぞくせい</dt>
        <dd>
          <em className="type" style={{ background: el.color }}>
            <T>{el.name}</T>
          </em>
        </dd>
        {monster.branch && (
          <>
            <dt>学び方</dt>
            <dd>
              <T>{WAYS[monster.branch].name}</T>
            </dd>
          </>
        )}
        <dt>HP</dt>
        <dd>{egg ? "−" : myMaxOf(g.level, monster.train)}</dd>
        <dt>こうげき</dt>
        <dd>{`Lv ${statOf(monster.train, "atk").level}`}</dd>
        <dt>まもり</dt>
        <dd>{`Lv ${statOf(monster.train, "def").level}`}</dd>
        <dt>
          <T>{"{経験値|けいけんち}"}</T>
        </dt>
        <dd className="xp">
          <Bar value={g.into} max={g.need} label="経験値" />
          <small>
            <T>{egg ? `うまれるまで あと${g.need - g.into}` : `{次|つぎ}のレベルまで あと${g.need - g.into}`}</T>
          </small>
        </dd>
        <dt>なかよし</dt>
        <dd className="hearts">
          {Array.from({ length: stats.bond.max }, (_, i) => (
            <Heart key={i} on={i < stats.bond.level} />
          ))}
        </dd>
        <dt>メダル</dt>
        <dd>
          <Medal size={22} off={stats.medals === 0} /> × {stats.medals}
          {stats.tower > 0 && (
            <small className="tower">
              <T>{`タワー {最高|さいこう} ${stats.tower}{階|かい}`}</T>
            </small>
          )}
        </dd>
        <dt>
          <T>{"{仲間|なかま}"}</T>
        </dt>
        <dd>
          <T>{`${(monster.friends ?? []).length}{体|たい}`}</T>
        </dd>
        <dt>
          <T>{"といた{数|かず}"}</T>
        </dt>
        <dd>
          <T>{`${stats.questions}{問|もん}（${stats.days}日）`}</T>
        </dd>
      </dl>
    </section>
  );
}

function MapTab({ m, onPractice, onWeak }: { m: Map<string, Mastery>; onPractice: (s: PracticeSetting) => void; onWeak: () => void }) {
  const [sel, setSel] = useState<Mastery | null>(null);
  const all = [...m.values()];
  const count = (s: MasteryState) => all.filter((x) => x.state === s).length;
  const weak = count("review") + all.filter((x) => x.state === "practice" && x.history.some((h) => h.outcome !== "first")).length;
  const cell = (x: Mastery | undefined, label: string, key: string) => {
    const st = x?.state ?? "none";
    return (
      <button key={key} type="button" className={`cell ${st}${sel && x && sel.skill === x.skill ? " sel" : ""}`} aria-label={`${label} ${st}`} disabled={!x} onClick={() => x && setSel(x)}>
        {MARK[st]}
      </button>
    );
  };
  return (
    <>
      <section className="window legend">
        {(["mastered", "review", "practice", "none"] as MasteryState[]).map((s) => (
          <span key={s} className={`cell ${s}`} aria-hidden>
            {MARK[s]}
          </span>
        )).flatMap((el, i) => [el, <span key={`t${i}`}><T>{STATE_NAME[(["mastered", "review", "practice", "none"] as MasteryState[])[i]]}</T></span>])}
        <p className="small">
          <T>{`できる ${count("mastered")}こ　もう一度 ${count("review")}こ　れんしゅう{中|ちゅう} ${count("practice")}こ`}</T>
        </p>
        {weak > 0 && (
          <Btn kind="main" onClick={onWeak}>
            <T>{`{苦手|にがて}{克服|こくふく}をする（${Math.min(weak, 10)}{問|もん}）`}</T>
          </Btn>
        )}
      </section>
      {sel && <Detail x={sel} onPractice={onPractice} onClose={() => setSel(null)} />}
      <section className="window">
        <h2>九九</h2>
        <div className="kuku-map">
          <span />
          {Array.from({ length: 9 }, (_, b) => (
            <b key={`h${b}`}>{b + 1}</b>
          ))}
          {Array.from({ length: 9 }, (_, a) => [
            <b key={`r${a}`}>
              <T>{`${a + 1}の{段|だん}`}</T>
            </b>,
            ...Array.from({ length: 9 }, (_, b) => cell(m.get(`kuku:${a + 1}x${b + 1}`), `${a + 1}×${b + 1}`, `${a}x${b}`)),
          ])}
        </div>
      </section>
      {ORDER.map((u) => {
        const xs = all.filter((x) => x.unit === u).sort((a, b) => a.skill.localeCompare(b.skill));
        if (!xs.length) return null;
        return (
          <section className="window" key={u}>
            <h2>
              <T>{UNITS[u].name}</T>
            </h2>
            <div className="skills">
              {xs.slice(0, 60).map((x) => (
                <button key={x.skill} type="button" className={`skill ${x.state}${sel?.skill === x.skill ? " sel" : ""}`} onClick={() => setSel(x)}>
                  <i>{MARK[x.state]}</i>
                  <T>{ask(x)}</T>
                </button>
              ))}
            </div>
          </section>
        );
      })}
    </>
  );
}

function Detail({ x, onPractice, onClose }: { x: Mastery; onPractice: (s: PracticeSetting) => void; onClose: () => void }) {
  const kuku = x.unit === "kuku";
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    ref.current?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }, [x.skill]);
  return (
    <section ref={ref} className="window detail" role="dialog" aria-label="問題の記録">
      <h2>
        <T>{`${ask(x)}　${MARK[x.state]} ${STATE_NAME[x.state]}`}</T>
      </h2>
      <ol className="hist">
        {x.history.slice(-12).map((h, i) => (
          <li key={i} className={h.outcome === "first" ? "self" : ""}>
            <b>{h.outcome === "first" ? "○" : "△"}</b>
            <small>{md(h.day)}</small>
          </li>
        ))}
      </ol>
      <p className="small">
        <T>{`○ は、さいしょから自分の力で正かい。△ は、考え直したり、ヒントや{解説|かいせつ}を見たりした時。${x.due && x.state === "mastered" ? `　{次|つぎ}にたしかめる日：${md(x.due)}` : ""}`}</T>
      </p>
      <div className="row two">
        <Btn kind="main" onClick={() => onPractice(kuku ? { unit: "kuku", level: 1, dans: [x.last.a], count: 10 } : { unit: x.unit, level: x.level as 1, dans: [], count: 10 })}>
          <T>{kuku ? `${x.last.a}の{段|だん}を{練習|れんしゅう}する` : "この{練習|れんしゅう}をする"}</T>
        </Btn>
        <Btn onClick={onClose}>とじる</Btn>
      </div>
    </section>
  );
}

function WaysTab({ trend }: { trend: { now: TrendBar[]; before: TrendBar[] | null } }) {
  const [open, setOpen] = useState<string | null>(null);
  return (
    <section className="window ways-chart">
      <h2>
        <T>{"学び方の ちから"}</T>
      </h2>
      {trend.before && (
        <p className="small period-key">
          <i className="now" /> いま　<i className="before" />
          <T>{"{進化|しんか}する前"}</T>
        </p>
      )}
      {trend.now.map((b, i) => {
        const before = trend.before?.[i];
        return (
          <div key={b.key} className="trend">
            <button type="button" className="row-bar" onClick={() => setOpen(open === b.key ? null : b.key)} aria-expanded={open === b.key}>
              <span className="name">
                <T>{b.label}</T>
              </span>
              <span className="stat-num">{b.value === null ? "−" : Math.round(b.value * 100)}</span>
              <span className="track">
                {b.value === null ? (
                  <em>
                    <T>{"もう少し{解|と}くと見えてくるよ"}</T>
                  </em>
                ) : (
                  <i className={`fill ${b.key}`} style={{ width: `${b.value * 100}%` }} />
                )}
                {before && before.value !== null && <i className="fill before" style={{ width: `${before.value * 100}%` }} />}
              </span>
              <span className="num">
                <T>{b.text}</T>
                {before && before.value !== null && (
                  <small className="was">
                    <T>{`{進化|しんか}する前：${before.text}`}</T>
                  </small>
                )}
                {clearlyUp(b, before) && <b className="up">▲ 前より上がった</b>}
              </span>
            </button>
            {open === b.key && b.examples.length > 0 && (
              <ul className="examples">
                {b.examples.map((e, j) => (
                  <li key={j}>
                    {e.day && <small>{md(e.day)}</small>}
                    <T>{e.text}</T>
                  </li>
                ))}
              </ul>
            )}
          </div>
        );
      })}
    </section>
  );
}

/** しゅぎょう：上がった力と、おぼえた わざ。練習（しゅぎょう）で正解するとたまる */
function TrainTab({ train }: { train: Train | undefined }) {
  const units = (Object.keys(TRAIN) as UnitId[]).filter((u) => u !== "mix" && u !== "mirai");
  return (
    <>
      <section className="window train-stats">
        <h2>
          <T>{"しゅぎょうで {上|あ}がる{力|ちから}"}</T>
        </h2>
        {(["atk", "def", "hp"] as Stat[]).map((st) => {
          const v = statOf(train, st);
          return (
            <div key={st} className="train-row">
              <b>{STAT_NAME[st]}</b>
              <span>Lv {v.level}</span>
              <Bar value={v.into} max={v.need} label={STAT_NAME[st]} />
            </div>
          );
        })}
        <p className="small">
          <T>{"かけ算の しゅぎょうで こうげき、わり算で まもり、ほかは たいりょくが {上|あ}がるよ。"}</T>
        </p>
      </section>
      <section className="window waza-list">
        <h2>わざ</h2>
        <ul>
          {units.map((u) => {
            const w = wazaOf(train, u);
            return (
              <li key={u} className={w.level ? "got" : ""}>
                <b>{w.level ? TRAIN[u].waza : "？？？"}</b>
                <small>
                  <T>{`${UNITS[u].name}${FUTURE.includes(u) ? "（{未来|みらい}）" : ""}`}</T>
                </small>
                <span>{w.level ? `Lv${w.level}` : w.next ? `あと${w.next - w.count}もん` : ""}</span>
              </li>
            );
          })}
        </ul>
        <p className="small">
          <T>{"バトルで{正解|せいかい}すると わざゲージが たまるよ。{満|まん}タンで「わざ」を おして {正解|せいかい}すると、その{問題|もんだい}の わざが{出|で}るよ（まだ おぼえていない{問題|もんだい}は「ひっさつ たいあたり」）。"}</T>
        </p>
      </section>
    </>
  );
}

/** 称号：もらったものは つけられる。まだのものは、もらい方だけ見せる */
function TitlesTab({ ctx, title, onTitle }: { ctx: TitleCtx; title?: string | null; onTitle: (id: string | null) => void }) {
  const got = TITLES.filter((t) => t.got(ctx));
  return (
    <section className="window titles">
      <h2>
        <T>{`しょうごう　${got.length}／${TITLES.length}`}</T>
      </h2>
      <ul>
        {TITLES.map((t) => {
          const on = t.got(ctx);
          return (
            <li key={t.id} className={`${on ? "got" : ""}${title === t.id ? " on" : ""}`}>
              <b>
                <T>{on ? t.name : "？？？"}</T>
              </b>
              <small>
                <T>{t.how}</T>
              </small>
              {on && (
                <button type="button" className="chip" aria-pressed={title === t.id} onClick={() => onTitle(title === t.id ? null : t.id)}>
                  {title === t.id ? "つけている" : "つける"}
                </button>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}

/** 伝説のすがたへの道：レベルと、ほかの2つの学び方 */
function LegendCard({ s }: { s: LegendState }) {
  return (
    <section className="window legend-road">
      <h2>
        <T>{"{伝説|でんせつ}の すがたへの {道|みち}"}</T>
      </h2>
      <p className="small">
        <T>{"いまと ちがう {学|まな}び{方|かた}も {身|み}につけると、{伝説|でんせつ}の すがたに {進化|しんか}するよ。"}</T>
      </p>
      <ul>
        <li className={s.levelOk ? "ok" : ""}>
          <span>
            <T>{`レベル ${GAME.legend.level}　（いま ${s.level}）`}</T>
          </span>
          <Bar value={Math.min(s.level, GAME.legend.level)} max={GAME.legend.level} label="レベル" />
        </li>
        {s.others.map((o) => (
          <li key={o.branch} className={o.ok ? "ok" : ""}>
            <span>
              <T>{`${WAYS[o.branch].name}　${o.score}／${GAME.legend.score}{点|てん}`}</T>
            </span>
            <Bar value={Math.min(o.score, GAME.legend.score)} max={GAME.legend.score} label={WAYS[o.branch].name} />
            <small>
              <T>{`ためしてみよう：${WAYS[o.branch].try.replace(/\{\}/g, "")}`}</T>
            </small>
          </li>
        ))}
      </ul>
    </section>
  );
}
