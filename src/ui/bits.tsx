import { Fragment, createContext, useContext, useState, type ButtonHTMLAttributes, type ReactNode } from "react";
import { ENEMIES, formOf, SPECIES, type EnemyId, type SpeciesId } from "../monsters/catalog";
import type { Branch } from "../engine/evolve";
import { ELEMENTS, type ElementId } from "../monsters/elements";
import type { Stage } from "../engine/progress";
import type { Column, DotArray, Tape } from "../engine/types";
import { MIKATA, type Mikata, type MikataId } from "../engine/mikata";

export const RubyOn = createContext(true);

/** 「{問題|もんだい}」と書くと、ふりがなになる */
export function T({ children }: { children: string }) {
  const on = useContext(RubyOn);
  return (
    <>
      {children.split(/(\{[^}]*\})/).map((p, i) => {
        if (p === "{}") return <wbr key={i} />;
        const m = /^\{([^|]+)\|([^}]+)\}$/.exec(p);
        if (!m) return <Fragment key={i}>{p}</Fragment>;
        return on ? (
          <ruby key={i}>
            {m[1]}
            <rt>{m[2]}</rt>
          </ruby>
        ) : (
          <Fragment key={i}>{m[1]}</Fragment>
        );
      })}
    </>
  );
}
/** ふりがなと改行の印を取った文字。{} は、改行してよい場所 */
export const plain = (s: string) => s.replaceAll("{}", "").replace(/\{([^|]+)\|[^}]+\}/g, "$1");

export function Btn({ kind = "plain", children, ...p }: { kind?: "main" | "plain" | "quiet" | "adv"; children: ReactNode } & ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button type="button" {...p} className={`btn ${kind} ${p.className ?? ""}`}>
      {children}
    </button>
  );
}

export function MonsterArt({ species, stage, branch, size, idle = false, hidden = false }: { species: SpeciesId; stage: Stage; branch?: Branch | null; size: number; idle?: boolean; hidden?: boolean }) {
  const form = formOf(species, stage, branch);
  const [missing, setMissing] = useState<string | null>(null);
  const cls = `monster${idle ? " idle" : ""}${hidden ? " silhouette" : ""}`;
  // 絵が見つからない時は影絵を出して、アプリは止めない
  if (missing === form.image) return <span className={`${cls} shadow`} role="img" aria-label={plain(form.name)} style={{ width: size, height: size }} />;
  return <img className={cls} src={form.image} alt={hidden ? "まだ見ぬ姿" : plain(form.name)} width={size} height={size} draggable={false} onError={() => setMissing(form.image)} />;
}

export function Bar({ value, max, label }: { value: number; max: number; label: string }) {
  return (
    <div className="bar" role="progressbar" aria-label={label} aria-valuenow={value} aria-valuemin={0} aria-valuemax={max}>
      <i style={{ width: `${Math.min(100, (value / max) * 100)}%` }} />
    </div>
  );
}

/** バトルの片側。名前・HP・絵をならべる */
export function Fighter({ side, name, type, hp, max, act, pop, good = false, cls = "", noHp = false, children }: { side: "me" | "enemy"; name: string; type?: ElementId; cls?: string; noHp?: boolean; hp: number; max: number; act: string; pop: string; good?: boolean; children: ReactNode }) {
  return (
    <div className={`fighter ${side} ${cls}`}>
      <div className={`body ${act}`}>
        {children}
        {(act === "hurt" || act === "beaten") && <i className="burst" aria-hidden />}
      </div>
      <div className="hp">
        <b>
          {type && (
            <em className="type" style={{ background: ELEMENTS[type].color }}>
              <T>{ELEMENTS[type].name}</T>
            </em>
          )}
          <T>{name}</T>
        </b>
        {!noHp && (
          <>
            <Bar value={hp} max={max} label={`${plain(name)}のHP`} />
            <span>
              HP {hp}
              <small>／{max}</small>
            </span>
          </>
        )}
      </div>
      {pop && <i className={good ? "pop good" : "pop"}>{pop}</i>}
    </div>
  );
}

/** かけ算の図。たてが1つ分、横がいくつ分 */
export function Dots({ rows, groups, plain, extra = 0, note, label }: DotArray) {
  const caption = !plain;
  const s = label ? (label.length > 2 ? 36 : 28) : 22;
  const gap = 14;
  let x = 0;
  const cols = groups.filter((n) => n > 0);
  const parts = cols.map((n, gi) => {
    const x0 = x;
    x += n * s + gap;
    return (
      <g key={gi} className={gi ? "dots-b" : "dots-a"}>
        {Array.from({ length: n * rows }, (_, i) => (
          <rect key={i} x={x0 + Math.floor(i / rows) * s + 3} y={(i % rows) * s + 3} width={s - 6} height={s - 6} rx={(s - 6) / 2} />
        ))}
        {label &&
          Array.from({ length: n * rows }, (_, i) => (
            <text key={`t${i}`} className="dots-label" x={x0 + Math.floor(i / rows) * s + s / 2} y={(i % rows) * s + s / 2 + 3.5} textAnchor="middle">
              {label}
            </text>
          ))}
        {caption && (
          <text x={x0 + (n * s) / 2} y={rows * s + 20} textAnchor="middle">
            {rows}×{n}
          </text>
        )}
      </g>
    );
  });
  if (extra) {
    const x0 = x;
    x += s + gap;
    parts.push(
      <g key="extra" className="dots-b">
        {Array.from({ length: extra }, (_, i) => (
          <rect key={i} x={x0 + 3} y={i * s + 3} width={s - 6} height={s - 6} rx={(s - 6) / 2} />
        ))}
        <text x={x0} y={rows * s + 20}>
          あまり{extra}
        </text>
      </g>,
    );
  }
  // 列が少ない時も、下の式が切れない幅をとる
  const last = cols.at(-1)! * s;
  const w = Math.max(x - gap + (caption && last < 46 ? (46 - last) / 2 : 0) + (extra ? 44 : 0), note ? note.length * 13 : 0);
  const h = rows * s + (caption ? 28 : 0) + (note ? 22 : 0);
  const pad = caption && cols[0] * s < 46 ? (46 - cols[0] * s) / 2 : 0;
  return (
    <svg className="dots" viewBox={`${-pad} 0 ${w + pad} ${h}`} style={{ maxWidth: w + pad }} role="img" aria-label={caption ? cols.map((n) => `${rows}×${n}`).join("と") + "の図" : `たてに${rows}こずつならべた図`}>
      {parts}
      {note && (
        <text className="dots-note" x={0} y={h - 4}>
          {note}
        </text>
      )}
    </svg>
  );
}

/** テープ図：「1m＝100cm」が いくつ分と、のこり */
export function TapeFig({ cell, n, rest, total, sub }: Tape) {
  return (
    <figure className="tape" aria-label={`${total}の テープ図`}>
      <div className="tape-row">
        {Array.from({ length: n }, (_, i) => (
          <span key={i} className="tape-cell">
            {cell}
          </span>
        ))}
        {rest && <span className="tape-cell rest">{rest}</span>}
      </div>
      <figcaption>
        <span className="tape-brace" aria-hidden />
        <b>{total}</b>
        {sub && <small>{sub}</small>}
      </figcaption>
    </figure>
  );
}

/** 筆算の図。done けた分だけ、一の位から答えを見せる */
export function Hissan({ a, b, op, done }: Column) {
  const all = done > 4;
  const size = Math.max(String(a).length, String(b).length);
  const value = String(op === "＋" ? a + b : a - b);
  const r = all ? value : value.padStart(size, "0").slice(-size);
  const n = Math.max(size, r.length);
  const row = (v: string, cls = "") => (
    <tr className={cls}>
      <td>{cls === "two" ? op : ""}</td>
      {[...v.padStart(n, " ")].map((c, i) => (
        <td key={i}>{c.trim()}</td>
      ))}
    </tr>
  );
  const open = [...r].map((c, i) => (all || r.length - i <= done ? c : "□")).join("");
  return (
    <table className="hissan" role="img" aria-label={`${a}${op}${b}の筆算`}>
      <tbody>
        {row(String(a))}
        {row(String(b), "two")}
        {row(open, "sum")}
      </tbody>
    </table>
  );
}

/** 時計の図 */
export function Clock({ h, m }: { h: number; m: number }) {
  const at = (deg: number, r: number) => [50 + r * Math.sin((deg * Math.PI) / 180), 50 - r * Math.cos((deg * Math.PI) / 180)];
  const hand = (deg: number, r: number, cls: string) => {
    const [x, y] = at(deg, r);
    return <line className={cls} x1="50" y1="50" x2={x} y2={y} />;
  };
  return (
    <svg className="clock" viewBox="0 0 100 100" role="img" aria-label={`${h}時${m}分の時計`}>
      <circle cx="50" cy="50" r="47" />
      {Array.from({ length: 60 }, (_, i) => {
        const [x1, y1] = at(i * 6, 45);
        const [x2, y2] = at(i * 6, i % 5 ? 43 : 40.5);
        return <line key={i} className={i % 5 ? "tick" : "tick big"} x1={x1} y1={y1} x2={x2} y2={y2} />;
      })}
      {hand((h % 12) * 30 + m / 2, 20, "hour")}
      {hand(m * 6, 41, "min")}
      {/* 数字は、はりの上に重ねて、いつも読めるようにする */}
      {Array.from({ length: 12 }, (_, i) => {
        const [x, y] = at((i + 1) * 30, 33.5);
        return (
          <text key={i} x={x} y={y + 3.6} textAnchor="middle">
            {i + 1}
          </text>
        );
      })}
      <circle className="pin" cx="50" cy="50" r="3" />
    </svg>
  );
}

/** ハート（仲良し度）。文字の絵にたよらず、どの端末でも同じ形にする */
export function Heart({ on }: { on: boolean }) {
  return (
    <svg className={on ? "heart on" : "heart"} viewBox="0 0 24 22" aria-hidden>
      <path d="M12 21C5 15.5 1 11.6 1 7.2 1 3.8 3.6 1.2 6.8 1.2c2.1 0 3.9 1.1 5.2 3 1.3-1.9 3.1-3 5.2-3 3.2 0 5.8 2.6 5.8 6 0 4.4-4 8.3-11 13.8Z" />
    </svg>
  );
}

/** 冒険のメダル */
/** メダル。true は「真のメダル」（ボスの真の姿をたおした時）。むらさきのリボンと、にじ色の光 */
export function Medal({ size, off = false, true: real = false }: { size: number; off?: boolean; true?: boolean }) {
  return (
    <svg className={`medal${off ? " off" : ""}${real ? " true" : ""}`} width={size} height={size} viewBox="0 0 48 48" aria-hidden>
      <path d="M14 2h8l4 12h-8zM34 2h-8l-4 12h8z" fill={off ? "#d6dce5" : real ? "#6a3ac0" : "#e05a5a"} />
      {real && !off && <circle cx="24" cy="30" r="18" fill="none" stroke="#b98cff" strokeWidth="2" opacity=".8" />}
      <circle cx="24" cy="30" r="15" fill={off ? "#e3e8ef" : real ? "#e9ddff" : "#ffcf3a"} stroke={off ? "#c4ccd8" : real ? "#6a3ac0" : "#c98a12"} strokeWidth="3" />
      <path d="M24 21l2.8 5.6 6.2.9-4.5 4.4 1 6.2-5.5-2.9-5.5 2.9 1-6.2-4.5-4.4 6.2-.9z" fill={off ? "#d6dce5" : real ? "#8a4cff" : "#fff6c8"} />
    </svg>
  );
}

/** バトルと洞くつに出るモンスター。仲間を選んでいればその仲間、そうでなければ自分のモンスター */
type BuddySource = { species: SpeciesId; seenStage: Stage; branch?: Branch | null; partner?: EnemyId | null; friends?: EnemyId[] };
export function buddyOf(m: BuddySource): { name: string; element: ElementId; partner: EnemyId | null } {
  const p = m.partner && (m.friends ?? []).includes(m.partner) ? m.partner : null;
  if (p) return { name: ENEMIES[p].name, element: ENEMIES[p].element, partner: p };
  return { name: formOf(m.species, m.seenStage, m.branch).name, element: SPECIES[m.species].type, partner: null };
}
export function Buddy({ monster, size }: { monster: BuddySource; size: number }) {
  const b = buddyOf(monster);
  if (b.partner) return <img className="monster" src={ENEMIES[b.partner].image} alt={b.name} width={size} height={size} draggable={false} />;
  return <MonsterArt species={monster.species} stage={monster.seenStage} branch={monster.branch} size={size} />;
}

/** 見方・考え方の しるし */
export function MikataIcon({ id }: { id: MikataId }) {
  const st = { fill: "none", stroke: "currentColor", strokeWidth: 2.4, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
  return (
    <svg className={`mk-icon mk-${id}`} viewBox="0 0 24 24" aria-hidden="true">
      {id === "matomari" && (
        <>
          <rect x="3" y="4" width="8" height="16" rx="2" {...st} />
          <path d="M3 8h8M3 12h8M3 16h8" {...st} />
          <circle cx="17" cy="9" r="2.4" fill="currentColor" />
          <circle cx="17" cy="16" r="2.4" fill="currentColor" />
        </>
      )}
      {id === "ikutsu" && (
        <>
          {[4, 10, 16].map((x) => (
            <g key={x}>
              <circle cx={x + 2} cy="8" r="2" fill="currentColor" />
              <circle cx={x + 2} cy="15" r="2" fill="currentColor" />
            </g>
          ))}
          <path d="M3 20h18" {...st} />
        </>
      )}
      {id === "wakeru" && (
        <>
          <rect x="3" y="6" width="18" height="12" rx="2" {...st} />
          <path d="M13 3v18" {...st} strokeDasharray="2.5 2.5" />
        </>
      )}
      {id === "gyaku" && <path d="M4 8h14l-3-3M20 16H6l3 3" {...st} />}
      {id === "kimari" && <path d="M12 3l2.6 5.6 6 .7-4.5 4.1 1.2 6L12 16.5 6.7 19.4l1.2-6L3.4 9.3l6-.7z" {...st} />}
      {id === "kurai" && <path d="M6 4v16M12 4v16M18 4v16M3 15h18" {...st} />}
    </svg>
  );
}

/** 見方・考え方の 札。big：解説の いちばん上に出す大きい札 */
export function MikataTag({ m, big, lead }: { m: Mikata; big?: boolean; lead?: string }) {
  return (
    <div className={`mikata mk-${m.id}${big ? " big" : ""}`}>
      <span className="mk-head">
        <MikataIcon id={m.id} />
        <b>{lead ?? ""}{MIKATA[m.id].name}</b>
      </span>
      {big && <span className="mk-say">{m.say}</span>}
    </div>
  );
}
