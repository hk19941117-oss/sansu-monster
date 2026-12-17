import { Fragment, createContext, useContext, useState, type ButtonHTMLAttributes, type ReactNode } from "react";
import { SPECIES, type SpeciesId } from "../monsters/catalog";
import type { Stage } from "../engine/progress";
import type { Column, DotArray } from "../engine/types";

export const RubyOn = createContext(true);

/** 「{問題|もんだい}」と書くと、ふりがなになる */
export function T({ children }: { children: string }) {
  const on = useContext(RubyOn);
  return (
    <>
      {children.split(/(\{[^}]+\})/).map((p, i) => {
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
export const plain = (s: string) => s.replace(/\{([^|]+)\|[^}]+\}/g, "$1");

export function Btn({ kind = "plain", children, ...p }: { kind?: "main" | "plain" | "quiet"; children: ReactNode } & ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button type="button" {...p} className={`btn ${kind} ${p.className ?? ""}`}>
      {children}
    </button>
  );
}

export function MonsterArt({ species, stage, size, idle = false }: { species: SpeciesId; stage: Stage; size: number; idle?: boolean }) {
  const form = SPECIES[species].forms[stage];
  const [missing, setMissing] = useState<string | null>(null);
  const cls = `monster${idle ? " idle" : ""}`;
  // 絵が見つからない時は影絵を出して、アプリは止めない
  if (missing === form.image) return <span className={`${cls} shadow`} role="img" aria-label={plain(form.name)} style={{ width: size, height: size }} />;
  return <img className={cls} src={form.image} alt={plain(form.name)} width={size} height={size} draggable={false} onError={() => setMissing(form.image)} />;
}

export function Bar({ value, max, label }: { value: number; max: number; label: string }) {
  return (
    <div className="bar" role="progressbar" aria-label={label} aria-valuenow={value} aria-valuemin={0} aria-valuemax={max}>
      <i style={{ width: `${Math.min(100, (value / max) * 100)}%` }} />
    </div>
  );
}

/** バトルの片側。名前・HP・絵をならべる */
export function Fighter({ side, name, hp, max, act, pop, good = false, children }: { side: "me" | "enemy"; name: string; hp: number; max: number; act: string; pop: string; good?: boolean; children: ReactNode }) {
  return (
    <div className={`fighter ${side}`}>
      <div className={`body ${act}`}>{children}</div>
      <div className="hp">
        <b>
          <T>{name}</T>
        </b>
        <Bar value={hp} max={max} label={`${plain(name)}のHP`} />
        <span>
          HP {hp}
          <small>／{max}</small>
        </span>
      </div>
      {pop && <i className={good ? "pop good" : "pop"}>{pop}</i>}
    </div>
  );
}

/** かけ算の図。たてが1つ分、横がいくつ分 */
export function Dots({ rows, groups, plain }: DotArray) {
  const caption = !plain;
  const s = 22;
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
        {caption && (
          <text x={x0 + (n * s) / 2} y={rows * s + 20} textAnchor="middle">
            {rows}×{n}
          </text>
        )}
      </g>
    );
  });
  // 列が少ない時も、下の式が切れない幅をとる
  const last = cols.at(-1)! * s;
  const w = x - gap + (caption && last < 46 ? (46 - last) / 2 : 0);
  const h = rows * s + (caption ? 28 : 0);
  const pad = caption && cols[0] * s < 46 ? (46 - cols[0] * s) / 2 : 0;
  return (
    <svg className="dots" viewBox={`${-pad} 0 ${w + pad} ${h}`} style={{ maxWidth: w + pad }} role="img" aria-label={caption ? cols.map((n) => `${rows}×${n}`).join("と") + "の図" : `たてに${rows}こずつならべた図`}>
      {parts}
    </svg>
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
