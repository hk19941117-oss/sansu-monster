import { Fragment, useCallback, useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { GAME } from "../../config/game";
import { DUNGEONS } from "../../engine/adventure";
import { isCorrect, parseAll, fieldsOf } from "../../engine/judge";
import type { PracticeSetting, Question, UnitId } from "../../engine/types";
import { UNITS } from "../../engine/units";
import { ENEMIES, type EnemyId } from "../../monsters/catalog";
import type { Monster } from "../../storage/db";
import { Bar, Btn, Buddy, buddyOf, plain, T } from "../bits";

/**
 * だれかといっしょに。1台の画面で、たいけつ（早く答えた方がこうげき）か、
 * きょうりょく（こうたいに答えて、いっしょにボスをたおす）。
 * 答えは どこにも記録しない（子供の経験値や学び方の記録には入らない）。
 */
type Mode = "versus" | "coop";
export type Level = 1 | 2 | 3;
type Rule = { mode: Mode; unit: UnitId; kid: Level; adult: Level; adultMon: EnemyId };

export const UNIT_IDS: UnitId[] = ["kuku", "gyaku", "warizan", "amari", "nanju", "tashizan", "hikizan", "tani", "tokei", "mix"];
export const LEVELS: [Level, string][] = [
  [1, "やさしい"],
  [2, "ふつう"],
  [3, "むずかしい"],
];
const HIT = 10;
const VS_HP = 50;
const TEAM_HP = 60;
const BOSS_HP = 150;

/** その人のむずかしさで、問題をたくさん作る。なくなったら作り足す */
function deal(unit: UnitId, level: Level): Question[] {
  const dans = unit === "kuku" && level < 3 ? (level === 1 ? [2, 3, 4, 5] : [6, 7, 8, 9]) : [];
  const s: PracticeSetting = { unit, level, dans, count: 30 };
  return UNITS[unit].generate(s, Math.random).map((q) => ({ ...q, again: undefined }));
}

export function Family({ monster, onBack }: { monster: Monster; onBack: () => void }) {
  const [rule, setRule] = useState<Rule | null>(null);
  const [round, setRound] = useState(0);
  if (!rule) return <Setup monster={monster} onBack={onBack} onStart={setRule} />;
  const again = () => setRound((r) => r + 1);
  const quit = () => setRule(null);
  return rule.mode === "versus" ? <Versus key={round} rule={rule} monster={monster} onAgain={again} onQuit={quit} /> : <Coop key={round} rule={rule} monster={monster} onAgain={again} onQuit={quit} />;
}

function Setup({ monster, onBack, onStart }: { monster: Monster; onBack: () => void; onStart: (r: Rule) => void }) {
  const mons = [...new Set<EnemyId>([...(monster.friends ?? []), "goturou", "moyan", "kinoppe"])];
  const [r, setR] = useState<Rule>({ mode: "versus", unit: "kuku", kid: 2, adult: 3, adultMon: mons[0] });
  const set = (x: Partial<Rule>) => setR((v) => ({ ...v, ...x }));
  return (
    <main className="page family-setup">
      <header className="top">
        <Btn onClick={onBack}>もどる</Btn>
        <h1>
          <T>{"だれかと あそぶ"}</T>
        </h1>
      </header>
      <p className="note">
        <T>{"1{台|だい}の{画面|がめん}で、ともだちや おうちの{人|ひと}と いっしょに あそべるよ。ここで{解|と}いた{問題|もんだい}は、{記録|きろく}に{入|はい}らないよ。"}</T>
      </p>
      <div className="modes">
        {(
          [
            ["versus", "たいけつ", "同じ{時|じ}に{問題|もんだい}をとく。{早|はや}く{正解|せいかい}した方が こうげき！"],
            ["coop", "きょうりょく", "こうたいに{答|こた}えて、いっしょにボスをたおそう！"],
          ] as [Mode, string, string][]
        ).map(([m, name, desc]) => (
          <button key={m} type="button" className={`mode-card ${m}`} aria-pressed={r.mode === m} onClick={() => set({ mode: m })}>
            <b>{name}</b>
            <small>
              <T>{desc}</T>
            </small>
          </button>
        ))}
      </div>
      <section className="window">
        <h2>
          <T>{"{問題|もんだい}"}</T>
        </h2>
        <div className="chips">
          {UNIT_IDS.map((u) => (
            <button key={u} type="button" className="chip" aria-pressed={r.unit === u} onClick={() => set({ unit: u })}>
              <T>{u === "mix" ? "いろいろ" : UNITS[u].name}</T>
            </button>
          ))}
        </div>
        <h2>むずかしさ</h2>
        {(
          [
            ["kid", buddyOf(monster).name],
            ["adult", "あいて"],
          ] as ["kid" | "adult", string][]
        ).map(([who, name]) => (
          <div key={who} className="level-row">
            <span className="who">
              <T>{name}</T>
            </span>
            <div className="chips">
              {LEVELS.map(([lv, label]) => (
                <button key={lv} type="button" className="chip" aria-pressed={r[who] === lv} onClick={() => set({ [who]: lv } as Partial<Rule>)}>
                  {label}
                </button>
              ))}
            </div>
          </div>
        ))}
        <h2>
          <T>{"あいての モンスター"}</T>
        </h2>
        <div className="mon-pick">
          {mons.map((id) => (
            <button key={id} type="button" aria-pressed={r.adultMon === id} onClick={() => set({ adultMon: id })} aria-label={ENEMIES[id].name}>
              <img src={ENEMIES[id].image} alt="" width={64} height={64} />
            </button>
          ))}
        </div>
      </section>
      <Btn kind="main" onClick={() => onStart(r)}>
        はじめる
      </Btn>
    </main>
  );
}

/** 1人分の、問題と数字ボタン。right：正解した、wrong：まちがえた（reveal なら答えを見せてから） */
export function Seat(p: { unit: UnitId; level: Level; who: string; avatar: ReactNode; hp?: ReactNode; flip?: boolean; active: boolean; reveal?: boolean; tag?: string; onRight: () => void; onWrong: () => void; timer?: number }) {
  const [qs, setQs] = useState(() => deal(p.unit, p.level));
  const [i, setI] = useState(0);
  const [v, setV] = useState<string[]>([]);
  const [at, setAt] = useState(0);
  const [state, setState] = useState<"answer" | "right" | "wrong" | "show">("answer");
  const q = qs[i];
  const unit = UNITS[q.unit];
  const parts = unit.parts(q);
  const count = parts.length - 1;
  const raws = Array.from({ length: count }, (_, k) => v[k] ?? "");
  const nextQ = useCallback(() => {
    setV([]);
    setAt(0);
    setState("answer");
    if (i + 1 >= qs.length) {
      setQs(deal(p.unit, p.level));
      setI(0);
    } else setI(i + 1);
  }, [i, qs.length, p.unit, p.level]);
  const press = (k: string) => {
    if (state !== "answer" || !p.active) return;
    const max = unit.maxLength?.[at] ?? 4;
    const n = [...raws];
    if (k === "del") {
      const j = n[at] || at === 0 ? at : at - 1;
      n[j] = n[j].slice(0, -1);
      setV(n);
      setAt(j);
      return;
    }
    if (n[at].length >= max) return;
    n[at] += k;
    setV(n);
    if (n[at].length === max && at < count - 1 && !n[at + 1]) setAt(at + 1);
  };
  const submit = () => {
    if (state !== "answer" || !p.active) return;
    const a = parseAll(raws);
    if (!a) {
      if (raws[at]) setAt(raws.findIndex((r) => !r));
      return;
    }
    if (isCorrect(unit.answer(q), a)) {
      setState("right");
      p.onRight();
      setTimeout(nextQ, 450);
    } else if (p.reveal) {
      setState("show");
      setTimeout(() => {
        p.onWrong();
        nextQ();
      }, 1600);
    } else {
      // たいけつ：少しのあいだ答えられない。入れた数字は消える
      setState("wrong");
      p.onWrong();
      setTimeout(() => {
        setV([]);
        setAt(0);
        setState("answer");
      }, 900);
    }
  };
  // 時間切れ（きょうりょく）：答えを見せて、次の人へ
  const latest = useRef(p);
  latest.current = p;
  const now = useRef(state);
  now.current = state;
  const timedOut = p.timer !== undefined && p.timer <= 0;
  useEffect(() => {
    if (!timedOut || !latest.current.active || now.current !== "answer") return;
    setState("show");
    const id = setTimeout(() => {
      latest.current.onWrong();
      nextQ();
    }, 1600);
    return () => clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [timedOut]);
  const shown = state === "show" ? fieldsOf(unit.answer(q)) : raws;
  const slot = unit.slot ?? 2.1;
  const width = [...plain(parts.join(""))].reduce((n, c) => n + (/[\dA-Za-ln-z]/.test(c) ? 0.66 : 1.02), count * (slot + 0.4));
  return (
    <section className={`seat${p.flip ? " flip" : ""}${p.active ? "" : " wait"} ${state}`}>
      <div className="seat-head">
        <span className="avatar">{p.avatar}</span>
        <b>
          <T>{p.who}</T>
        </b>
        {p.tag && <em className="turn">{p.tag}</em>}
        {p.hp}
      </div>
      {unit.lead && (
        <p className="lead">
          <T>{unit.lead(q)}</T>
        </p>
      )}
      <p className="formula" style={{ "--em": width, "--slot": `${slot}em` } as CSSProperties}>
        {parts.map((text, k) => (
          <Fragment key={k}>
            {text && (
              <span>
                <T>{text}</T>
              </span>
            )}
            {k < count && (
              <button type="button" className={`slot${state === "answer" && at === k && count > 1 ? " now" : ""}${state === "show" ? " explain" : ""}`} onClick={() => setAt(k)} disabled={state !== "answer"}>
                {shown[k] || "\u00a0"}
              </button>
            )}
          </Fragment>
        ))}
      </p>
      <p className="seat-say" role="status">
        {state === "right" ? "せいかい！" : state === "wrong" ? "ちがうよ！" : state === "show" ? (p.timer !== undefined && p.timer <= 0 ? "時間切れ！" : "ざんねん！") : "\u00a0"}
      </p>
      <div className="keys">
        {["7", "8", "9", "4", "5", "6", "1", "2", "3", "0"].map((k) => (
          <button key={k} type="button" className="key" onClick={() => press(k)} disabled={!p.active}>
            {k}
          </button>
        ))}
        <button type="button" className="key word" onClick={() => press("del")} disabled={!p.active}>
          <T>{"{消|け}す"}</T>
        </button>
        <button type="button" className="key word go" onClick={submit} disabled={!p.active || !raws[at]}>
          {raws.every(Boolean) || count === 1 ? "答える" : "つぎの□"}
        </button>
      </div>
    </section>
  );
}

const Hp = ({ hp, max, label }: { hp: number; max: number; label: string }) => (
  <span className="mini-hp">
    <Bar value={hp} max={max} label={label} />
    <small>{hp}</small>
  </span>
);

function End({ title, onAgain, onQuit, children }: { title: string; onAgain: () => void; onQuit: () => void; children?: ReactNode }) {
  return (
    <div className="family-end" role="dialog" aria-label={plain(title)}>
      <section className="window">
        {children}
        <h2>
          <T>{title}</T>
        </h2>
        <div className="row two">
          <Btn kind="main" onClick={onAgain}>
            もう一回
          </Btn>
          <Btn onClick={onQuit}>おわる</Btn>
        </div>
      </section>
    </div>
  );
}

/** たいけつ：それぞれの問題を、先に正解した方が こうげき */
function Versus({ rule, monster, onAgain, onQuit }: { rule: Rule; monster: Monster; onAgain: () => void; onQuit: () => void }) {
  const [hp, setHp] = useState({ kid: VS_HP, adult: VS_HP });
  const [hit, setHit] = useState<"" | "kid" | "adult">("");
  const winner = hp.kid <= 0 ? "adult" : hp.adult <= 0 ? "kid" : null;
  const kidName = buddyOf(monster).name;
  const portrait = useTall();
  const [wide, setWide] = useState(false);
  const attack = (by: "kid" | "adult") => {
    const to = by === "kid" ? "adult" : "kid";
    setHp((h) => ({ ...h, [to]: Math.max(0, h[to] - HIT) }));
    setHit(to);
    setTimeout(() => setHit(""), 400);
  };
  return (
    <main className={`family versus${portrait ? " tall" : ""}`}>
      <Seat
        unit={rule.unit}
        level={rule.adult}
        who={`あいて（${ENEMIES[rule.adultMon].name}）`}
        avatar={<img className={`monster${hit === "adult" ? " hurt" : ""}`} src={ENEMIES[rule.adultMon].image} alt="" />}
        hp={<Hp hp={hp.adult} max={VS_HP} label="あいてのHP" />}
        flip={portrait}
        active={!winner}
        onRight={() => attack("adult")}
        onWrong={() => undefined}
      />
      <Seat
        unit={rule.unit}
        level={rule.kid}
        who={kidName}
        avatar={
          <span className={hit === "kid" ? "hurt" : ""}>
            <Buddy monster={monster} size={56} />
          </span>
        }
        hp={<Hp hp={hp.kid} max={VS_HP} label={`${plain(kidName)}のHP`} />}
        active={!winner}
        onRight={() => attack("kid")}
        onWrong={() => undefined}
      />
      <button type="button" className="family-quit" onClick={onQuit}>
        やめる
      </button>
      {!portrait && !wide && !winner && (
        <div className="turn-tip" role="dialog" aria-label="画面を たてにしよう">
          <section className="window">
            <svg className="turn-pic" viewBox="0 0 120 120" aria-hidden="true">
              <rect className="pad" x="22" y="38" width="76" height="48" rx="8" />
              <path className="arrow" d="M100 30 A44 44 0 0 1 104 70" />
              <path className="arrow-tip" d="M97 64 L104 74 L110 63" />
            </svg>
            <h2>
              <T>{"{画面|がめん}を たてにしよう"}</T>
            </h2>
            <p>
              <T>{"たてにすると、{上|うえ}と{下|した}に{分|わ}かれて、{向|む}かい{合|あ}って たいけつできるよ。"}</T>
            </p>
            <Btn onClick={() => setWide(true)}>よこのまま あそぶ</Btn>
          </section>
        </div>
      )}
      {winner && <End title={winner === "kid" ? `${kidName}の かち！` : "あいての かち！"} onAgain={onAgain} onQuit={onQuit} />}
    </main>
  );
}

/** きょうりょく：こうたいに答えて、いっしょにボスをたおす。まちがい・時間切れで、チームのHPがへる */
function Coop({ rule, monster, onAgain, onQuit }: { rule: Rule; monster: Monster; onAgain: () => void; onQuit: () => void }) {
  const boss = useMemo(() => DUNGEONS[Math.floor(Math.random() * DUNGEONS.length)].boss, []);
  const [team, setTeam] = useState(TEAM_HP);
  const [bossHp, setBossHp] = useState(BOSS_HP);
  const [turn, setTurn] = useState<"kid" | "adult">("kid");
  const [n, setN] = useState(0);
  const [hit, setHit] = useState<"" | "boss" | "team">("");
  const level = turn === "kid" ? rule.kid : rule.adult;
  const limit = (GAME.time.base[level] ?? 10) * (GAME.time.pace[rule.unit] ?? 1) * 1000 * 1.5;
  const [left, setLeft] = useState(limit);
  const end = bossHp <= 0 ? "win" : team <= 0 ? "lose" : null;
  const started = useRef(performance.now());
  useEffect(() => {
    started.current = performance.now();
    setLeft(limit);
    if (end) return;
    const id = setInterval(() => setLeft(Math.max(0, limit - (performance.now() - started.current))), 100);
    return () => clearInterval(id);
  }, [n, limit, end]);
  const flash = (x: "boss" | "team") => {
    setHit(x);
    setTimeout(() => setHit(""), 450);
  };
  const pass = () => {
    setTurn((t) => (t === "kid" ? "adult" : "kid"));
    setN((k) => k + 1);
  };
  const kidName = buddyOf(monster).name;
  return (
    <main className="family coop">
      <header className={`coop-arena${hit === "team" ? " shake" : ""}`}>
        <div className="team">
          <span className={turn === "kid" ? "on" : ""}>
            <Buddy monster={monster} size={64} />
          </span>
          <span className={turn === "adult" ? "on" : ""}>
            <img className="monster" src={ENEMIES[rule.adultMon].image} alt={ENEMIES[rule.adultMon].name} />
          </span>
          <Hp hp={team} max={TEAM_HP} label="チームのHP" />
        </div>
        <div className={`coop-boss${hit === "boss" ? " hurt" : ""}`}>
          <img className="monster" src={ENEMIES[boss].image} alt={ENEMIES[boss].name} />
          <Hp hp={bossHp} max={BOSS_HP} label={`${ENEMIES[boss].name}のHP`} />
        </div>
      </header>
      <div className="timer" role="timer" aria-label="のこり時間">
        <i style={{ width: `${(left / limit) * 100}%` }} />
      </div>
      <Seat
        key={n}
        unit={rule.unit}
        level={level}
        who={turn === "kid" ? kidName : "あいて"}
        tag="のばん"
        avatar={turn === "kid" ? <Buddy monster={monster} size={48} /> : <img className="monster" src={ENEMIES[rule.adultMon].image} alt="" />}
        active={!end}
        reveal
        timer={left}
        onRight={() => {
          setBossHp((h) => Math.max(0, h - HIT));
          flash("boss");
          setTimeout(pass, 450);
        }}
        onWrong={() => {
          setTeam((h) => Math.max(0, h - HIT));
          flash("team");
          pass();
        }}
      />
      <button type="button" className="family-quit" onClick={onQuit}>
        やめる
      </button>
      {end && (
        <End title={end === "win" ? `${ENEMIES[boss].name}を たおした！` : "ざんねん… また ちょうせんしよう"} onAgain={onAgain} onQuit={onQuit}>
          <img className="end-pic" src={ENEMIES[boss].image} alt="" />
        </End>
      )}
    </main>
  );
}

/** たて長の画面か（たて長なら、上の人の向きを さかさまにする） */
function useTall() {
  const q = "(orientation: portrait)";
  const [tall, setTall] = useState(() => window.matchMedia(q).matches);
  useEffect(() => {
    const m = window.matchMedia(q);
    const f = () => setTall(m.matches);
    m.addEventListener("change", f);
    return () => m.removeEventListener("change", f);
  }, []);
  return tall;
}
