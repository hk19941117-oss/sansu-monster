import { Fragment, createContext, useContext, useEffect, useRef, type ButtonHTMLAttributes, type ReactNode } from "react";
import { SPRITES } from "../monsters/sprites";
import { SPECIES, type SpeciesId } from "../monsters/catalog";
import type { Stage } from "../engine/progress";
import type { DotArray } from "../engine/types";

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
  const ref = useRef<HTMLCanvasElement>(null);
  const sprite = SPRITES[form.sprite];
  useEffect(() => {
    const c = ref.current?.getContext("2d");
    if (!c) return;
    c.clearRect(0, 0, 16, 16);
    if (!sprite) {
      // 絵が見つからない時は影絵を出して、アプリは止めない
      c.fillStyle = "#1d2747";
      c.fillRect(3, 3, 10, 11);
      return;
    }
    sprite.half.forEach((row, y) =>
      [...row, ...[...row].reverse()].forEach((ch, x) => {
        if (ch === ".") return;
        c.fillStyle = sprite.colors[ch] ?? "#1d2747";
        c.fillRect(x, y, 1, 1);
      }),
    );
  }, [sprite]);
  const name = plain(form.name);
  const cls = `monster${idle ? " idle" : ""}`;
  return form.image ? (
    <img className={cls} src={form.image} alt={name} width={size} height={size} />
  ) : (
    <canvas ref={ref} className={cls} width={16} height={16} role="img" aria-label={name} style={{ width: size, height: size }} />
  );
}

export function Bar({ value, max, label }: { value: number; max: number; label: string }) {
  return (
    <div className="bar" role="progressbar" aria-label={label} aria-valuenow={value} aria-valuemin={0} aria-valuemax={max}>
      <i style={{ width: `${Math.min(100, (value / max) * 100)}%` }} />
    </div>
  );
}

/** かけ算の図。たてが1つ分、横がいくつ分 */
export function Dots({ rows, groups, caption }: DotArray & { caption: boolean }) {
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
          <rect key={i} x={x0 + Math.floor(i / rows) * s + 3} y={(i % rows) * s + 3} width={s - 6} height={s - 6} />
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
    <svg className="dots" viewBox={`${-pad} 0 ${w + pad} ${h}`} style={{ maxWidth: w + pad }} role="img" aria-label={cols.map((n) => `${rows}×${n}`).join("と") + "の図"}>
      {parts}
    </svg>
  );
}
