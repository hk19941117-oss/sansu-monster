import { useEffect, useRef, useState } from "react";
import { ENEMIES } from "../../monsters/catalog";
import type { Monster, Store } from "../../storage/db";
import { jingle, sfx } from "../../audio/sound";
import { Peer, ROOM, peerOptions, type DataConnection, type ToHost, type ToKid } from "../../net/raid";
import { Bar, Btn, Buddy, buddyOf, T } from "../bits";
import { LEVELS, Seat, type Level } from "./Family";

/**
 * みんなでボス（子供の端末）：先生の画面の合言葉を入れて、みんなで同じボスと たたかう。
 * 送るのは「モンスターの見た目」と「正解した」という合図だけ。答えは記録に入らない。
 */
type Step = "code" | "joining" | "in" | "lost" | "missing";
const GOLD_JOIN = 20;
const GOLD_WIN = 30;

export function RaidJoin({ monster, store, onBack, onGold }: { monster: Monster; store: Store; onBack: () => void; onGold: () => void }) {
  const [code, setCode] = useState("");
  const [level, setLevel] = useState<Level>(2);
  const [step, setStep] = useState<Step>("code");
  const [st, setSt] = useState<ToKid | null>(null);
  const [endAt, setEndAt] = useState(0);
  const [now, setNow] = useState(() => Date.now());
  const [got, setGot] = useState<number | null>(null);
  const conn = useRef<DataConnection | null>(null);
  const peer = useRef<Peer | null>(null);
  const round = useRef(0);
  const rewarded = useRef(-1);

  useEffect(() => () => peer.current?.destroy(), []);
  useEffect(() => {
    if (st?.phase !== "fight") return;
    const id = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(id);
  }, [st?.phase]);

  const join = () => {
    if (code.length !== 4) return;
    setStep("joining");
    peer.current?.destroy();
    const p = new Peer(peerOptions());
    peer.current = p;
    const giveUp = setTimeout(() => {
      if (!conn.current?.open) {
        p.destroy();
        setStep("missing");
      }
    }, 12000);
    p.on("error", (e) => {
      clearTimeout(giveUp);
      p.destroy();
      setStep(e.type === "peer-unavailable" ? "missing" : "lost");
    });
    p.on("open", () => {
      const c = p.connect(ROOM(code), { reliable: true });
      conn.current = c;
      c.on("open", () => {
        clearTimeout(giveUp);
        const b = buddyOf(monster);
        const msg: ToHost = { t: "join", look: { species: monster.species, seenStage: monster.seenStage, branch: monster.branch ?? null, partner: b.partner } };
        c.send(msg);
        setStep("in");
      });
      c.on("data", (raw) => {
        const m = raw as ToKid;
        if (m?.t !== "state") return;
        setSt((old) => {
          if (old?.phase !== "fight" && m.phase === "fight") round.current += 1;
          if (old?.phase === "fight" && m.phase === "end") jingle(m.win ? "win" : "lose");
          return m;
        });
        setEndAt(Date.now() + m.left);
        setNow(Date.now());
      });
      c.on("close", () => setStep((s) => (s === "in" ? "lost" : s)));
    });
  };

  // おわったら ごほうびの ゴールド（1回の たたかいに1回）
  useEffect(() => {
    if (st?.phase !== "end" || rewarded.current === round.current || round.current === 0) return;
    rewarded.current = round.current;
    const g = GOLD_JOIN + (st.win ? GOLD_WIN : 0);
    setGot(g);
    void store.addGold(g).then(onGold);
  }, [st?.phase, st?.win, store, onGold]);

  const press = (k: string) => setCode((c) => (k === "del" ? c.slice(0, -1) : c.length < 4 ? c + k : c));

  if (step !== "in" || !st)
    return (
      <main className="page raid-join">
        <header className="top">
          <Btn onClick={onBack}>もどる</Btn>
          <h1>
            <T>{"みんなで ボスに いどむ"}</T>
          </h1>
        </header>
        {step === "in" ? (
          <section className="window raid-wait">
            <p>
              <T>{"つながったよ！"}</T>
            </p>
          </section>
        ) : (
          <>
            <section className="window raid-enter">
              <p>
                <T>{"{先生|せんせい}の {画面|がめん}の {合言葉|あいことば}を {入|い}れてね"}</T>
              </p>
              <div className="code-boxes" aria-label={`合言葉 ${code}`}>
                {[0, 1, 2, 3].map((i) => (
                  <span key={i} className={i === code.length ? "now" : ""}>
                    {code[i] ?? "\u00a0"}
                  </span>
                ))}
              </div>
              <div className="keys">
                {["7", "8", "9", "4", "5", "6", "1", "2", "3", "0"].map((k) => (
                  <button key={k} type="button" className="key" onClick={() => press(k)}>
                    {k}
                  </button>
                ))}
                <button type="button" className="key word" onClick={() => press("del")}>
                  <T>{"{消|け}す"}</T>
                </button>
                <button type="button" className="key word go" onClick={join} disabled={code.length !== 4 || step === "joining"}>
                  つなぐ
                </button>
              </div>
              <p className="raid-status" role="status">
                {step === "joining" ? "さがしています…" : step === "missing" ? <T>{"その{合言葉|あいことば}の ボスが みつからないよ。もう{一度|いちど} たしかめてね。"}</T> : step === "lost" ? <T>{"つながりが きれたよ。もう{一度|いちど} つないでね。"}</T> : "\u00a0"}
              </p>
            </section>
            <section className="window">
              <h2>むずかしさ</h2>
              <div className="chips">
                {LEVELS.map(([lv, label]) => (
                  <button key={lv} type="button" className="chip" aria-pressed={level === lv} onClick={() => setLevel(lv)}>
                    {label}
                  </button>
                ))}
              </div>
              <p className="small">
                <T>{"どの むずかしさでも、{正解|せいかい}1{回|かい}で おなじ ダメージだよ。"}</T>
              </p>
            </section>
          </>
        )}
      </main>
    );

  const boss = ENEMIES[st.boss];
  const left = Math.max(0, endAt - now);
  const head = (
    <header className="raid-mini">
      <img className="monster" src={boss.image} alt={boss.name} />
      <div>
        <b>{boss.name}</b>
        <Bar value={st.hp} max={st.max} label={`${boss.name}のHP`} />
      </div>
      {st.phase === "fight" && <span className="raid-time">
        {Math.floor(left / 60000)}:{String(Math.floor((left % 60000) / 1000)).padStart(2, "0")}
      </span>}
    </header>
  );
  if (st.phase === "lobby")
    return (
      <main className="page raid-join wait">
        <section className="window raid-wait">
          <img className="monster raid-shadow" src={boss.image} alt="" />
          <h2>
            <T>{"つながったよ！"}</T>
          </h2>
          <p>
            <T>{`{先生|せんせい}が はじめるのを まってね（いま ${st.players}{人|にん}）`}</T>
          </p>
          <Buddy monster={monster} size={96} />
        </section>
        <Btn onClick={onBack}>やめる</Btn>
      </main>
    );
  if (st.phase === "end")
    return (
      <main className="page raid-join">
        {head}
        <section className="window raid-wait">
          <h2>
            <T>{st.win ? "みんなで たおした！" : "ボスは にげていった…"}</T>
          </h2>
          <p>
            <T>{`きみの こうげき：${st.mine}{回|かい}`}</T>
            <br />
            <T>{`みんなの こうげき：${st.total}{回|かい}`}</T>
          </p>
          {got !== null && <p className="raid-gold">+{got} G</p>}
          <p className="small">
            <T>{"{先生|せんせい}が「もう一回」を おすと、また たたかえるよ。"}</T>
          </p>
        </section>
        <Btn onClick={onBack}>おわる</Btn>
      </main>
    );
  return (
    <main className="raid-join fight">
      {head}
      <p className="raid-mine">
        <T>{`きみの こうげき ${st.mine}{回|かい}`}</T>
      </p>
      <Seat
        key={round.current}
        unit={st.unit}
        level={level}
        who={buddyOf(monster).name}
        avatar={<Buddy monster={monster} size={48} />}
        active
        reveal
        onRight={() => {
          sfx("slash");
          const msg: ToHost = { t: "hit" };
          if (conn.current?.open) conn.current.send(msg);
        }}
        onWrong={() => undefined}
      />
    </main>
  );
}
