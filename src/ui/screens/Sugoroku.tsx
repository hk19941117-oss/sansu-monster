import { useEffect, useRef, useState, type CSSProperties } from "react";
import { boardOf, dungeonOf, GOAL, newRun, placeOf, SQUARES, type MoveEvent, type Run, type Square } from "../../engine/adventure";
import { ENEMIES } from "../../monsters/catalog";
import { ELEMENTS } from "../../monsters/elements";
import type { Monster, Store } from "../../storage/db";
import { Bar, Btn, Heart, Medal, MonsterArt, T } from "../bits";
import { Typed } from "../Typed";

/** 盤の列の数。せまい画面では4列、広い画面では6列。道はジグザグに折り返す */
function useCols() {
  const q = "(max-width: 640px)";
  const [narrow, setNarrow] = useState(() => window.matchMedia(q).matches);
  useEffect(() => {
    const m = window.matchMedia(q);
    const f = () => setNarrow(m.matches);
    m.addEventListener("change", f);
    return () => m.removeEventListener("change", f);
  }, []);
  return narrow ? 4 : 6;
}
const spot = (i: number, cols: number) => {
  const r = Math.floor(i / cols);
  const c = r % 2 === 0 ? i % cols : cols - 1 - (i % cols);
  return { x: c + 0.5, y: r + 0.5 };
};
const LABEL: Record<Square, string> = { start: "スタート", battle: "バトル", heal: "かいふく", spring: "いずみ", jump: "ジャンプ", boss: "ボス" };
const PIPS: Record<number, number[]> = { 1: [4], 2: [0, 8], 3: [0, 4, 8], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8] };
const wait = (ms: number) => new Promise((r) => setTimeout(r, document.querySelector(".app.still") ? 0 : ms));

function Icon({ sq }: { sq: Square }) {
  if (sq === "heal") return <Heart on />;
  if (sq === "spring")
    return (
      <svg viewBox="0 0 24 24" aria-hidden className="ico">
        <path d="M12 2C8 8 5 11.5 5 15a7 7 0 0 0 14 0c0-3.5-3-7-7-13Z" fill="#4aa8f0" stroke="#1e2638" strokeWidth="1.6" />
        <path d="M9 15.5a3 3 0 0 0 3 3" fill="none" stroke="#fff" strokeWidth="1.8" strokeLinecap="round" />
      </svg>
    );
  if (sq === "jump")
    return (
      <svg viewBox="0 0 24 24" aria-hidden className="ico">
        <path d="M4 6l6 6-6 6M12 6l6 6-6 6" fill="none" stroke="#1e2638" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    );
  if (sq === "battle")
    return (
      <svg viewBox="0 0 24 24" aria-hidden className="ico">
        <path d="M18.5 2.5 21.5 5.5 10 17 7 14Z" fill="#dfe7f2" stroke="#1e2638" strokeWidth="1.6" strokeLinejoin="round" />
        <path d="M5 12l7 7" stroke="#1e2638" strokeWidth="2.6" strokeLinecap="round" />
        <path d="M7.5 16.5 3 21" stroke="#8a5a2b" strokeWidth="3.2" strokeLinecap="round" />
      </svg>
    );
  return null;
}

function Die({ face, rolling }: { face: number; rolling: boolean }) {
  return (
    <div className={`die${rolling ? " rolling" : ""}`} role="img" aria-label={`サイコロ ${face}`}>
      {Array.from({ length: 9 }, (_, i) => (
        <i key={i} className={PIPS[face].includes(i) ? (face === 1 ? "on one" : "on") : ""} />
      ))}
    </div>
  );
}

/** できごとを、メッセージのまどの文にする */
function sayOf(e: MoveEvent, enemy: string): string {
  if (e.kind === "heal") return e.amount > 0 ? `かいふくのマス！ HPが ${e.amount} かいふくした！` : "かいふくのマス！ HPは まんたんだ！";
  if (e.kind === "spring") return e.amount > 0 ? "いずみのマス！ HPが ぜんぶ かいふくした！" : "いずみのマス！ HPは まんたんだ！";
  if (e.kind === "jump") return "ジャンプ！";
  if (e.kind === "boss") return `ゴールに ボスの ${enemy}が まちかまえている！`;
  return "バトルのマス！ モンスターが あらわれた！";
}

/** すごろくのダンジョン。サイコロをふって進み、バトルのマスで止まるとたたかう。ゴールにボス */
export function Sugoroku({ store, monster, myMax, dungeon, onBack, onFight }: { store: Store; monster: Monster; myMax: number; dungeon: string; onBack: () => void; onFight: () => void }) {
  const d = dungeonOf(dungeon);
  const board = boardOf(d);
  const cols = useCols();
  const rows = SQUARES / cols;
  const [run, setRun] = useState<Run | null>(null);
  const [at, setAt] = useState(0);
  const [hp, setHp] = useState(myMax);
  const [face, setFace] = useState(1);
  const [busy, setBusy] = useState(false);
  const [rolling, setRolling] = useState(false);
  const [say, setSay] = useState("");
  const alive = useRef(true);
  useEffect(() => {
    alive.current = true;
    void store.runs().then((rs) => {
      const r = rs[d.id] ?? newRun(d.id);
      const p = placeOf(r);
      setRun(r);
      setAt(p.pos);
      setHp(r.hp ?? myMax);
      setSay(p.fight ? (p.pos >= GOAL ? `ボスの ${ENEMIES[d.boss].name}が まっている！` : "バトルの とちゅうだ！ たたかおう！") : p.pos === 0 ? "サイコロを ふって すすもう！ ゴールに ボスが いるぞ。" : "サイコロを ふって すすもう！");
    });
    return () => {
      alive.current = false;
    };
  }, [store, d.id, d.boss, myMax]);
  if (!run) return <main className="page" aria-busy="true" />;
  const fight = placeOf(run).fight;
  const el = d.element ? ELEMENTS[d.element].color : "#7d6be0";

  const roll = async () => {
    if (busy) return;
    setBusy(true);
    setRolling(true);
    setSay("サイコロを ふった！");
    for (let k = 0; k < 8; k++) {
      setFace(1 + Math.floor(Math.random() * 6));
      await wait(80);
    }
    const r = await store.roll(d.id, myMax);
    setRolling(false);
    if (!r || !alive.current) return setBusy(false);
    setFace(r.roll);
    setSay(`${r.roll} が でた！`);
    await wait(450);
    for (const [k, p] of r.path.entries()) {
      if (!alive.current) return;
      setAt(p);
      // ジャンプのマスで止まった時は、ひと息おいてから跳ぶ
      const jumped = board[p] === "jump" && k < r.path.length - 1 && k >= r.roll - 1;
      if (jumped) setSay("ジャンプのマス！ 2マス すすむ！");
      await wait(jumped ? 700 : 300);
    }
    const lines = r.events.filter((e) => e.kind !== "jump").map((e) => sayOf(e, ENEMIES[d.boss].name));
    setSay(lines.join(" "));
    setHp(r.run.hp ?? myMax);
    setRun(r.run);
    setBusy(false);
  };

  return (
    <main className="page sugoroku" style={{ "--el": el } as CSSProperties}>
      <header className="top">
        <Btn onClick={onBack}>マップへ</Btn>
        <h1>
          {run.medal && <Medal size={30} />}
          <T>{d.name}</T>
        </h1>
      </header>
      <div className="me-bar">
        <MonsterArt species={monster.species} stage={monster.seenStage} branch={monster.branch} size={48} />
        <Bar value={hp} max={myMax} label="HP" />
        <span>
          HP {hp}
          <small>／{myMax}</small>
        </span>
      </div>
      <div className="board" style={{ aspectRatio: `${cols} / ${rows}`, "--cols": cols, "--rows": rows } as CSSProperties}>
        <svg className="road" viewBox={`0 0 ${cols} ${rows}`} aria-hidden>
          <polyline points={board.map((_, i) => spot(i, cols)).map(({ x, y }) => `${x},${y}`).join(" ")} />
        </svg>
        {board.map((sq, i) => {
          const { x, y } = spot(i, cols);
          return (
            <div key={i} className={`sq ${sq}${i < at ? " past" : ""}${i === at ? " here" : ""}`} style={{ left: `${(x / cols) * 100}%`, top: `${(y / rows) * 100}%` }}>
              {sq === "boss" ? (
                <img src={ENEMIES[d.boss].image} alt="" className={run.medal ? "" : "silhouette"} />
              ) : sq === "start" ? null : (
                <Icon sq={sq} />
              )}
              <small>{LABEL[sq]}</small>
            </div>
          );
        })}
        <div className="piece" style={{ left: `${(spot(at, cols).x / cols) * 100}%`, top: `${(spot(at, cols).y / rows) * 100}%` }}>
          <MonsterArt species={monster.species} stage={monster.seenStage} branch={monster.branch} size={56} />
        </div>
      </div>
      <div className="dock">
        <Die face={face} rolling={rolling} />
        <div className="msg" role="status">
          <Typed text={say} />
        </div>
        {fight && !busy ? (
          <Btn kind="main" onClick={onFight}>
            {at >= GOAL ? "ボスとたたかう" : "たたかう"}
          </Btn>
        ) : (
          <Btn kind="main" onClick={() => void roll()} disabled={busy}>
            サイコロをふる
          </Btn>
        )}
      </div>
    </main>
  );
}
