import { useCallback, useEffect, useRef, useState } from "react";
import { BRANCHES, type Branch } from "../../engine/evolve";
import type { Stage } from "../../engine/progress";
import type { UnitId } from "../../engine/types";
import { UNITS } from "../../engine/units";
import { DUNGEONS } from "../../engine/adventure";
import { ENEMIES } from "../../monsters/catalog";
import { SPECIES, type SpeciesId } from "../../monsters/catalog";
import { bgm, jingle, sfx, unlock } from "../../audio/sound";
import { Peer, ROOM, newCode, peerOptions, type DataConnection, type Look, type Phase, type ToHost, type ToKid } from "../../net/raid";
import { Bar, Btn, Buddy, T } from "../bits";
import { UNIT_IDS } from "./Family";

/**
 * 先生の大画面：合言葉を出して、子供たちの端末とつなぐ。みんなの正解で、大きなボスをたおす。
 * 子供の名前や答えは受け取らない（モンスターの見た目と、正解の回数だけ）。
 */
type Kid = { id: string; conn: DataConnection; look: Look | null; hits: number; last: number };
type Status = "connecting" | "ready" | "error";

const MINUTES = [3, 5, 10];
const POWER: [number, string][] = [
  [0.7, "よわい"],
  [1, "ふつう"],
  [1.4, "つよい"],
];
/** 1人が1分に だいたい何回 正解するか（ボスのHPを決める目安） */
const PER_MIN = 5;
const HIT = 10;
const BOSSES = [...new Set(DUNGEONS.filter((d) => !d.land).map((d) => d.boss))];
const STAGES: Stage[] = ["egg", "baby", "growth", "legend"];

/** 子供から来た見た目を たしかめる（おかしなものは使わない） */
function cleanLook(x: unknown): Look | null {
  if (!x || typeof x !== "object") return null;
  const l = x as Record<string, unknown>;
  if (typeof l.species !== "string" || !(l.species in SPECIES)) return null;
  if (typeof l.seenStage !== "string" || !STAGES.includes(l.seenStage as Stage)) return null;
  const branch = typeof l.branch === "string" && BRANCHES.includes(l.branch as Branch) ? l.branch : null;
  const partner = typeof l.partner === "string" && l.partner in ENEMIES ? l.partner : null;
  return { species: l.species, seenStage: l.seenStage, branch, partner };
}

function Mon({ look, size }: { look: Look; size: number }) {
  const m = { species: look.species as SpeciesId, seenStage: look.seenStage as Stage, branch: (look.branch ?? null) as Branch | null, partner: look.partner ?? null, friends: look.partner ? [look.partner] : [] };
  return <Buddy monster={m} size={size} />;
}

export function RaidHost() {
  const q = new URLSearchParams(location.search);
  const [code, setCode] = useState(newCode);
  const [status, setStatus] = useState<Status>("connecting");
  const [kids, setKids] = useState<Kid[]>([]);
  const [phase, setPhase] = useState<Phase>("lobby");
  const [unit, setUnit] = useState<UnitId>("kuku");
  const [minutes, setMinutes] = useState(5);
  const [power, setPower] = useState(1);
  const [boss, setBoss] = useState(BOSSES[0]);
  const [max, setMax] = useState(100);
  const [hp, setHp] = useState(100);
  const [endAt, setEndAt] = useState(0);
  const [now, setNow] = useState(() => Date.now());
  const [pops, setPops] = useState<{ id: number; x: number; look: Look | null }[]>([]);
  const [hurt, setHurt] = useState(0);
  const kidsRef = useRef<Kid[]>([]);
  const state = useRef({ phase, boss, unit, hp, max, endAt });
  state.current = { phase, boss, unit, hp, max, endAt };
  const total = kids.reduce((n, k) => n + k.hits, 0);
  const left = Math.max(0, endAt - now);

  const update = useCallback((f: (ks: Kid[]) => Kid[]) => {
    kidsRef.current = f(kidsRef.current);
    setKids(kidsRef.current);
  }, []);

  /** みんなに、今の様子を送る */
  const send = useCallback(() => {
    const s = state.current;
    const sum = kidsRef.current.reduce((n, k) => n + k.hits, 0);
    for (const k of kidsRef.current) {
      const msg: ToKid = { t: "state", phase: s.phase, boss: s.boss, unit: s.unit, hp: s.hp, max: s.max, left: Math.max(0, s.endAt - Date.now()), players: kidsRef.current.length, mine: k.hits, total: sum, win: s.phase === "end" ? s.hp <= 0 : undefined };
      if (k.conn.open) k.conn.send(msg);
    }
  }, []);

  // つなぎ役のサーバーに、合言葉の部屋を作る
  useEffect(() => {
    setStatus("connecting");
    const peer = new Peer(ROOM(code), peerOptions());
    peer.on("open", () => setStatus("ready"));
    peer.on("error", (e) => {
      if (e.type === "unavailable-id") setCode(newCode());
      else if (e.type !== "peer-unavailable") setStatus("error");
    });
    peer.on("disconnected", () => {
      if (!peer.destroyed) peer.reconnect();
    });
    peer.on("connection", (conn) => {
      conn.on("open", () => {
        update((ks) => [...ks.filter((k) => k.id !== conn.peer), { id: conn.peer, conn, look: null, hits: 0, last: 0 }]);
        send();
      });
      conn.on("data", (raw) => {
        const m = raw as ToHost;
        if (m?.t === "join") {
          const look = cleanLook(m.look);
          update((ks) => ks.map((k) => (k.id === conn.peer ? { ...k, look } : k)));
          send();
        } else if (m?.t === "hit") {
          const s = state.current;
          const t = Date.now();
          const k = kidsRef.current.find((x) => x.id === conn.peer);
          // たたかい中だけ。あまりに速い連打は数えない
          if (!k || s.phase !== "fight" || t - k.last < 400) return;
          update((ks) => ks.map((x) => (x.id === conn.peer ? { ...x, hits: x.hits + 1, last: t } : x)));
          setHp((h) => Math.max(0, h - HIT));
          setHurt((n) => n + 1);
          const id = t + Math.random();
          setPops((ps) => [...ps.slice(-14), { id, x: 15 + Math.random() * 70, look: k.look }]);
          setTimeout(() => setPops((ps) => ps.filter((p) => p.id !== id)), 1100);
          sfx("slash");
        }
      });
      conn.on("close", () => {
        update((ks) => ks.filter((k) => k.id !== conn.peer));
        send();
      });
    });
    return () => peer.destroy();
  }, [code, send, update]);

  // 時計
  useEffect(() => {
    if (phase !== "fight") return;
    const id = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(id);
  }, [phase]);
  // HP0 か 時間切れで おわり
  useEffect(() => {
    if (phase === "fight" && (hp <= 0 || left <= 0)) {
      setPhase("end");
      bgm(null);
      jingle(hp <= 0 ? "win" : "lose");
    }
  }, [phase, hp, left]);
  // 様子が変わったら送る（まとめて 0.3秒ごと）
  useEffect(() => {
    const id = setTimeout(send, 300);
    return () => clearTimeout(id);
  }, [phase, hp, kids, unit, boss, send]);
  useEffect(() => {
    const down = () => unlock();
    const ev = ["pointerdown", "pointerup", "touchend", "keydown", "click"] as const;
    for (const e of ev) window.addEventListener(e, down, true);
    return () => {
      for (const e of ev) window.removeEventListener(e, down, true);
    };
  }, []);

  const start = () => {
    unlock();
    const players = Math.max(1, kidsRef.current.length);
    const test = Number(q.get("bosshp"));
    const m = test > 0 ? test : Math.max(5, Math.round(players * minutes * PER_MIN * power)) * HIT;
    update((ks) => ks.map((k) => ({ ...k, hits: 0, last: 0 })));
    setMax(m);
    setHp(m);
    const end = Date.now() + minutes * 60_000;
    setEndAt(end);
    setNow(Date.now());
    state.current = { ...state.current, phase: "fight", hp: m, max: m, endAt: end };
    setPhase("fight");
    bgm("boss");
  };
  const lobby = () => {
    setPhase("lobby");
    bgm(null);
  };

  const parade = (size: number) => (
    <div className="raid-parade">
      {kids.map((k) => (
        <span key={k.id} className="raid-kid">
          {k.look ? <Mon look={k.look} size={size} /> : <span className="raid-dot" />}
        </span>
      ))}
    </div>
  );
  const mm = Math.floor(left / 60000);
  const ss = String(Math.floor((left % 60000) / 1000)).padStart(2, "0");

  if (phase === "lobby")
    return (
      <main className="page raid-host lobby">
        <header className="top">
          <h1>
            <T>{"みんなで ボスに いどむ（{先生用|せんせいよう}）"}</T>
          </h1>
        </header>
        <section className="window raid-code">
          <p>
            <T>{"ホームの「みんなで」を おして、この{合言葉|あいことば}を {入|い}れてね"}</T>
          </p>
          <b className="code" aria-label={`合言葉 ${code}`}>
            {status === "ready" ? code.split("").map((c, i) => <span key={i}>{c}</span>) : "----"}
          </b>
          <p className="raid-status" role="status">
            {status === "connecting" ? "つないでいます…" : status === "error" ? <T>{"つなぎ{役|やく}のサーバーに つながりません。ネットワークを たしかめてください。"}</T> : <T>{`いま ${kids.length}{人|にん} つながっているよ`}</T>}
          </p>
          {parade(54)}
        </section>
        <section className="window raid-rule">
          <h2>
            <T>{"{問題|もんだい}"}</T>
          </h2>
          <div className="chips">
            {UNIT_IDS.map((u) => (
              <button key={u} type="button" className="chip" aria-pressed={unit === u} onClick={() => setUnit(u)}>
                <T>{u === "mix" ? "いろいろ" : UNITS[u].name}</T>
              </button>
            ))}
          </div>
          <h2>
            <T>{"{時間|じかん}"}</T>
          </h2>
          <div className="chips">
            {MINUTES.map((m) => (
              <button key={m} type="button" className="chip" aria-pressed={minutes === m} onClick={() => setMinutes(m)}>
                {m}分
              </button>
            ))}
          </div>
          <h2>
            <T>{"ボスの {強|つよ}さ"}</T>
          </h2>
          <div className="chips">
            {POWER.map(([v, name]) => (
              <button key={v} type="button" className="chip" aria-pressed={power === v} onClick={() => setPower(v)}>
                {name}
              </button>
            ))}
          </div>
          <h2>ボス</h2>
          <div className="mon-pick">
            {BOSSES.map((id) => (
              <button key={id} type="button" aria-pressed={boss === id} onClick={() => setBoss(id)} aria-label={ENEMIES[id].name}>
                <img src={ENEMIES[id].image} alt="" width={64} height={64} />
              </button>
            ))}
          </div>
          <p className="small">
            <T>{`HPは、つながっている{人数|にんずう}と {時間|じかん}で きまるよ（1{人|り} 1{分|ぷん}に {約|やく}${PER_MIN}{回|かい} {正解|せいかい}で たおせる くらい）。`}</T>
          </p>
        </section>
        <Btn kind="main" onClick={start} disabled={status !== "ready"}>
          たたかい はじめる
        </Btn>
      </main>
    );

  const win = hp <= 0;
  return (
    <main className={`raid-host fight${phase === "end" ? " over" : ""}`}>
      <header className="raid-top">
        <span className="raid-time" role="timer" aria-label="のこり時間">
          {mm}:{ss}
        </span>
        <b className="raid-name">{ENEMIES[boss].name}</b>
        <span className="raid-count">
          <T>{`{正解|せいかい} ${total}{回|かい}`}</T>
        </span>
      </header>
      <div className="raid-hp">
        <Bar value={hp} max={max} label={`${ENEMIES[boss].name}のHP`} />
        <small>
          {hp} / {max}
        </small>
      </div>
      <div className="raid-stage">
        <img key={hurt} className={`raid-boss${hurt ? " hurt" : ""}${win ? " down" : ""}`} src={ENEMIES[boss].image} alt={ENEMIES[boss].name} />
        {hurt > 0 && !win && (
          <svg key={`s${hurt}`} className="raid-slash" viewBox="0 0 100 100" aria-hidden="true">
            <path d={hurt % 2 ? "M18 22 L82 78" : "M82 20 L20 80"} />
          </svg>
        )}
        {pops.map((p) => (
          <span key={p.id} className="raid-pop" style={{ left: `${p.x}%` }}>
            {p.look && <Mon look={p.look} size={44} />}
            <b>-{HIT}</b>
          </span>
        ))}
      </div>
      {parade(46)}
      {phase === "end" && (
        <div className="family-end" role="dialog" aria-label={win ? "たおした" : "おわり"}>
          <section className="window">
            <h2>
              <T>{win ? "みんなで たおした！" : `あと ${hp}！ ボスは にげていった…`}</T>
            </h2>
            <p>
              <T>{`みんなの {正解|せいかい}：${total}{回|かい}`}</T>
            </p>
            <div className="row two">
              <Btn kind="main" onClick={lobby}>
                もう一回
              </Btn>
            </div>
          </section>
        </div>
      )}
    </main>
  );
}
