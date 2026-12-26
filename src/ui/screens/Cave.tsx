import { useCallback, useEffect, useRef, useState, type CSSProperties } from "react";
import { jingle, sfx } from "../../audio/sound";
import { caveOf, dungeonOf, isUra, newRun, placeOf, rankOf, type Dir, type Run, type StepEvent } from "../../engine/adventure";
import { ENEMIES } from "../../monsters/catalog";
import { ELEMENTS } from "../../monsters/elements";
import { teamOf, type Monster, type Store } from "../../storage/db";
import { Bar, Btn, Buddy, Medal, T } from "../bits";
import { Hero, type HeroLook } from "../Hero";
import { Typed } from "../Typed";

/** 見える広さ（マスの数）。せまい画面では 7×7、広い画面では 11×7 */
function useView() {
  const q = "(max-width: 640px)";
  const [narrow, setNarrow] = useState(() => window.matchMedia(q).matches);
  useEffect(() => {
    const m = window.matchMedia(q);
    const f = () => setNarrow(m.matches);
    m.addEventListener("change", f);
    return () => m.removeEventListener("change", f);
  }, []);
  return narrow ? { vc: 7, vr: 7 } : { vc: 11, vr: 7 };
}
const still = () => !!document.querySelector(".app.still");
const wait = (ms: number) => new Promise((r) => setTimeout(r, still() ? 0 : ms));
const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

function Chest({ open }: { open: boolean }) {
  return (
    <svg viewBox="0 0 32 32" className="thing" aria-hidden>
      {open ? (
        <>
          <path d="M5 13h22v13H5z" fill="#a8622b" stroke="#2b1a10" strokeWidth="2" />
          <path d="M6 13 9 6h14l3 7z" fill="#5a3416" stroke="#2b1a10" strokeWidth="2" strokeLinejoin="round" />
          <path d="M5 18h22" stroke="#f2c14a" strokeWidth="3" />
        </>
      ) : (
        <>
          <path d="M5 14h22v12H5z" fill="#b86a2e" stroke="#2b1a10" strokeWidth="2" />
          <path d="M5 14c0-6 3-8 11-8s11 2 11 8z" fill="#d07d38" stroke="#2b1a10" strokeWidth="2" />
          <path d="M5 15h22M16 6v20" stroke="#f2c14a" strokeWidth="3" />
          <rect x="13" y="13" width="6" height="6" rx="1" fill="#f2c14a" stroke="#2b1a10" strokeWidth="1.5" />
        </>
      )}
    </svg>
  );
}
function Spring() {
  return (
    <svg viewBox="0 0 32 32" className="thing" aria-hidden>
      <ellipse cx="16" cy="19" rx="13" ry="8" fill="#8d8aa0" stroke="#2b2a38" strokeWidth="2" />
      <ellipse cx="16" cy="18" rx="10" ry="5.5" fill="#56b9f5" />
      <path className="ripple" d="M10 18c2-1.5 4-1.5 6 0s4 1.5 6 0" fill="none" stroke="#fff" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}
function Door({ open }: { open: boolean }) {
  return (
    <svg viewBox="0 0 32 32" className="thing door" aria-hidden>
      <path d="M4 30V10a12 10 0 0 1 24 0v20z" fill={open ? "#1b1422" : "#8a5428"} stroke="#2b1a10" strokeWidth="2" />
      {!open && (
        <>
          <path d="M16 3v27M4 16h24" stroke="#5a3416" strokeWidth="2" />
          <circle cx="16" cy="19" r="3" fill="#f2c14a" stroke="#2b1a10" strokeWidth="1.5" />
          <path d="M16 20v4" stroke="#2b1a10" strokeWidth="2" />
        </>
      )}
    </svg>
  );
}
function Stairs() {
  return (
    <svg viewBox="0 0 32 32" className="thing" aria-hidden>
      <path d="M4 28h24V22h-6v-6h-6v-6h-6v-6H4z" fill="#d8d2c4" stroke="#3a3348" strokeWidth="2" strokeLinejoin="round" />
    </svg>
  );
}

const PAD: { dir: Dir; label: string; d: string }[] = [
  { dir: "up", label: "うえ", d: "M12 5 4 16h16z" },
  { dir: "left", label: "ひだり", d: "M5 12 16 4v16z" },
  { dir: "right", label: "みぎ", d: "M19 12 8 4v16z" },
  { dir: "down", label: "した", d: "M12 19 4 8h16z" },
];

/** 洞くつのダンジョン。十字ボタンで1マスずつ歩き、ときどきモンスターに出会う。かぎを見つけて、おくのボスへ */
export function Cave({ store, monster, hero, myMax, dungeon, onBack, onFight }: { store: Store; monster: Monster; hero?: HeroLook; myMax: number; dungeon: string; onBack: () => void; onFight: () => void }) {
  const d = dungeonOf(dungeon);
  const cave = caveOf(d);
  const { vc, vr } = useView();
  const [run, setRun] = useState<Run | null>(null);
  const [say, setSay] = useState("");
  const [bump, setBump] = useState(0);
  const [flash, setFlash] = useState<"" | "enemy" | "boss">("");
  const busy = useRef(false);
  const alive = useRef(true);
  const hold = useRef<number | null>(null);
  const boss = ENEMIES[d.boss].name;

  useEffect(() => {
    alive.current = true;
    void store.runs().then((rs) => {
      const r = rs[d.id] ?? newRun(d.id);
      const p = placeOf(r, d);
      setRun(r);
      setSay(p.fight === "boss" ? `ボスの ${boss}が まちかまえている！` : p.fight ? "バトルの とちゅうだ！ たたかおう！" : p.key ? "かぎを もっている。おくの ボスの へやへ 行こう！" : "十字ボタンで 歩こう。かぎを 見つけて、ボスの へやへ！");
    });
    return () => {
      alive.current = false;
      if (hold.current) clearInterval(hold.current);
    };
  }, [store, d, boss]);

  const stop = () => {
    if (hold.current) clearInterval(hold.current);
    hold.current = null;
  };

  const meet = useCallback(
    async (kind: "enemy" | "boss") => {
      stop();
      busy.current = true;
      setFlash(kind);
      await wait(kind === "boss" ? 1300 : 900);
      if (alive.current) onFight();
    },
    [onFight],
  );

  const walk = useCallback(
    async (dir: Dir) => {
      if (busy.current) return;
      busy.current = true;
      const r = await store.step(d.id, dir, myMax);
      busy.current = false;
      if (!alive.current) return;
      setRun(r.run);
      const e: StepEvent = r.event;
      const heal = (n: number) => (n > 0 ? `HPが ${n} かいふくした！` : "HPは まんたんだ。");
      // 効果音
      if (e === "key" || e === "chest") jingle("treasure");
      else if (e === "unlock") sfx("door");
      else if (e === "spring") sfx("hint");
      else if (e === "wall") sfx("cancel");
      else if (e === "boss" || e === "encounter") sfx("hit");
      else sfx("step");
      if (e === "wall") setBump((b) => b + 1);
      else if (e === "locked") (stop(), setSay("とびらに かぎが かかっている。どこかで かぎを 見つけよう！"));
      else if (e === "unlock") (stop(), setSay("かぎで とびらを あけた！ この先に ボスが いる…"));
      else if (e === "key") (stop(), setSay("たからばこを あけた！ ボスの へやの かぎを 見つけた！"));
      else if (e === "chest") (stop(), setSay(`たからばこを あけた！ やくそうを 見つけた。${heal(r.heal)}`));
      else if (e === "spring") (stop(), setSay(`いずみの 水を のんだ。${heal(r.heal)}`));
      else if (e === "boss") {
        setSay(`ボスの ${boss}が あらわれた！`);
        void meet("boss");
      } else if (e === "encounter") {
        setSay("モンスターが あらわれた！");
        void meet("enemy");
      } else if (e === "move" && cave.tiles[r.run.at ?? cave.start] === "start") setSay("ここは 入口だ。");
    },
    [store, d, myMax, boss, cave, meet],
  );

  const trail = useRef({ at: -1, prev: -1, face: 1 });

  // 矢印キーでも歩ける
  useEffect(() => {
    const keys: Record<string, Dir> = { ArrowUp: "up", ArrowDown: "down", ArrowLeft: "left", ArrowRight: "right" };
    const f = (ev: KeyboardEvent) => {
      const dir = keys[ev.key];
      if (!dir) return;
      ev.preventDefault();
      void walk(dir);
    };
    window.addEventListener("keydown", f);
    return () => window.removeEventListener("keydown", f);
  }, [walk]);

  if (!run) return <main className="page" aria-busy="true" />;
  const p = placeOf(run, d);
  const hx = p.at % cave.w;
  const hy = Math.floor(p.at / cave.w);
  // つれているモンスターは、主人公が1つ前にいたマスについてくる。入口にもどった時などは、となりにならぶ
  const t = trail.current;
  if (t.at !== p.at) {
    const ox = t.at % cave.w, oy = Math.floor(t.at / cave.w);
    const near = t.at >= 0 && Math.abs(ox - hx) + Math.abs(oy - hy) === 1;
    trail.current = { at: p.at, prev: near ? t.at : p.at, face: near && ox !== hx ? (ox > hx ? -1 : 1) : t.face };
  }
  const { prev, face } = trail.current;
  const fx = prev % cave.w;
  const fy = Math.floor(prev / cave.w);
  const cx = clamp(hx - Math.floor(vc / 2), 0, cave.w - vc);
  const cy = clamp(hy - Math.floor(vr / 2), 0, cave.h - vr);
  // 手持ち（3体）の HP。洞くつの中では、うけた ダメージを 持ちこす
  const team = teamOf(monster).map((m) => ({ ...m, hp: Math.max(0, m.max - (run.hp === null ? 0 : (run.teamDmg?.[m.id] ?? 0))) }));
  const hp = team[0].hp;
  void myMax;
  const el = d.element ? ELEMENTS[d.element].color : "#7d6be0";
  const press = (dir: Dir) => {
    stop();
    void walk(dir);
    // おしっぱなしで歩きつづける
    hold.current = window.setInterval(() => void walk(dir), 190);
  };

  return (
    <main className="page cave" data-ura={isUra(d) || undefined} style={{ "--el": el } as CSSProperties}>
      <header className="top">
        <Btn onClick={onBack}>マップへ</Btn>
        <h1>
          {run.medal && <Medal size={28} />}
          <T>{d.name}</T>
          {rankOf(d, run) > 0 && <span className="stars">{"★".repeat(rankOf(d, run) + 1)}</span>}
        </h1>
      </header>
      <div className="cave-hud">
        <b>
          <T>{monster.seenStage === "egg" ? "たまご" : "HP"}</T>
        </b>
        <Bar value={hp} max={team[0].max} label="HP" />
        <span>
          {hp}
          <small>／{team[0].max}</small>
        </span>
        {team.length > 1 && (
          <span className="team-mini" aria-label="てもちの HP">
            {team.slice(1).map((m) => (
              <span key={m.id} className={`tm${m.hp <= 0 ? " down" : ""}`}>
                <Buddy monster={{ ...monster, partner: m.id as never }} size={26} />
                <i>
                  <i style={{ width: `${Math.round((100 * m.hp) / m.max)}%` }} />
                </i>
              </span>
            ))}
          </span>
        )}
        <em className={`key-badge${p.key ? " got" : ""}`} title="かぎ">
          <svg viewBox="0 0 24 24" aria-hidden>
            <circle cx="7" cy="12" r="4.5" fill="none" stroke="currentColor" strokeWidth="2.6" />
            <path d="M11.5 12H22M18 12v4M21 12v3" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" />
          </svg>
          {p.key ? "かぎ" : "かぎ なし"}
        </em>
      </div>
      <div className={`cave-view${flash ? ` meet ${flash}` : ""}`} style={{ "--vc": vc, "--vr": vr } as CSSProperties}>
        <div className="cave-map" style={{ "--w": cave.w, transform: `translate(calc(var(--t) * ${-cx}), calc(var(--t) * ${-cy}))` } as CSSProperties}>
          {cave.tiles.map((t, i) => {
            const below = cave.tiles[i + cave.w];
            const cls = t === "wall" ? (below && below !== "wall" ? "wall face" : "wall") : "floor";
            return (
              <div key={i} className={`tile ${cls}`} data-k={t}>
                {t === "start" && <Stairs />}
                {(t === "chest" || t === "key") && <Chest open={p.opened.includes(i)} />}
                {t === "spring" && <Spring />}
                {t === "door" && <Door open={p.door} />}
                {t === "boss" && <img className="boss-sprite" src={ENEMIES[d.boss].image} alt={boss} />}
              </div>
            );
          })}
          <div className={`follower${fx === hx && fy === hy ? " beside" : ""}${face < 0 ? " left" : ""}`} style={{ left: `calc(var(--t) * ${fx})`, top: `calc(var(--t) * ${fy})` }}>
            <Buddy monster={monster} size={64} />
          </div>
          <div key={bump} className={`hero${bump ? " bump" : ""}${face < 0 ? " left" : ""}`} data-at={p.at} style={{ left: `calc(var(--t) * ${hx})`, top: `calc(var(--t) * ${hy})` }}>
            <Hero look={hero} size={64} />
          </div>
        </div>
        <div className="torch" style={{ "--sx": hx - cx + 0.5, "--sy": hy - cy + 0.5 } as CSSProperties} />
        {flash && <div className="swirl" style={{ "--sx": hx - cx + 0.5, "--sy": hy - cy + 0.5 } as CSSProperties} />}
      </div>
      <div className="cave-dock">
        <div className="msg" role="status">
          <Typed text={say} />
        </div>
        {p.fight && !flash ? (
          <Btn kind="main" onClick={onFight}>
            {p.fight === "boss" ? "ボスとたたかう" : "たたかう"}
          </Btn>
        ) : (
          <div className="pad" aria-label="十字ボタン">
            {PAD.map((b) => (
              <button
                key={b.dir}
                type="button"
                className={`pad-${b.dir}`}
                aria-label={b.label}
                disabled={!!flash}
                onPointerDown={(e) => {
                  e.preventDefault();
                  press(b.dir);
                }}
                onPointerUp={stop}
                onPointerLeave={stop}
                onPointerCancel={stop}
                onContextMenu={(e) => e.preventDefault()}
                onClick={(e) => {
                  // キーボードで押した時（タッチやマウスはおした時にもう歩いている）
                  if (e.detail === 0) void walk(b.dir);
                }}
              >
                <svg viewBox="0 0 24 24" aria-hidden>
                  <path d={b.d} />
                </svg>
              </button>
            ))}
          </div>
        )}
      </div>
    </main>
  );
}
