/**
 * 主人公（ホームの絵）の そうびを かく。座標は heroHome と同じ（はば140）。
 * けんは 右手（絵の左）に下向きに持ち、たては 左手（絵の右）に持つ。かぶとは 頭の上。
 */
import type { HelmLook, ShieldLook, WeaponLook } from "../engine/gear";

const INK = "#1c1219";
const hex = (c: string) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
const mix = (c: string, to: string, t: number) => {
  const a = hex(c), b = hex(to);
  return "#" + a.map((v, i) => Math.round(v + (b[i] - v) * t).toString(16).padStart(2, "0")).join("");
};
const f = (n: number) => +n.toFixed(2);
const path = (d: string, fill: string, w = 1.8, extra = "") => `<path d="${d}" fill="${fill}" stroke="${INK}" stroke-width="${w}" stroke-linejoin="round"${extra}/>`;

/** 右手（絵の左）の けん。hx, hy は手のまん中 */
export function weaponSvg(l: WeaponLook, hx = 36.5, hy = 122): string {
  const len = Math.hypot(-0.34, 1);
  const d = [-0.34 / len, 1 / len];
  const n = [d[1], -d[0]];
  const at = (t: number, s = 0) => [hx + d[0] * t + n[0] * s, hy + d[1] * t + n[1] * s];
  const P = (t: number, s = 0) => at(t, s).map(f).join(" ");
  const L = l.shape === "wide" ? 64 : 60;
  const hw = l.shape === "wide" ? 5.2 : l.shape === "crystal" ? 4.6 : 3.8;
  const g0 = 9; // つばの位置
  let blade: string;
  if (l.shape === "flame" || l.shape === "wave" || l.shape === "bolt") {
    const k = 10;
    const left: string[] = [], right: string[] = [];
    for (let i = 0; i <= k; i++) {
      const t = g0 + ((L - 10) * i) / k;
      const amp = l.shape === "bolt" ? (i % 2 ? 2.4 : -2.4) : Math.sin(i * 1.4) * (l.shape === "flame" ? 1.8 : 1.2);
      left.push(P(t, hw + amp));
      right.unshift(P(t, -hw + (l.shape === "bolt" ? amp : -amp)));
    }
    blade = `M${left.join("L")}L${P(g0 + L)}L${right.join("L")}Z`;
  } else blade = `M${P(g0, hw)}L${P(g0 + L - 9, hw)}L${P(g0 + L)}L${P(g0 + L - 9, -hw)}L${P(g0, -hw)}Z`;
  let s = "";
  // つか（手の上に少し見える）と かざり
  s += path(`M${P(-12, 2)}L${P(g0, 2)}L${P(g0, -2)}L${P(-12, -2)}Z`, l.grip, 1.5);
  s += `<circle cx="${f(at(-13)[0])}" cy="${f(at(-13)[1])}" r="3.2" fill="${l.guard}" stroke="${INK}" stroke-width="1.5"/>`;
  // は
  s += path(blade, l.blade, 1.8);
  if (l.shape === "candy") for (let t = g0 + 6; t < g0 + L - 8; t += 9) s += `<path d="M${P(t, hw)}L${P(t + 4, -hw)}" stroke="#ff6fa0" stroke-width="2.6"/>`;
  if (l.shape === "crystal") s += `<path d="M${P(g0, 0)}L${P(g0 + L - 9, 0)}L${P(g0 + L)}L${P(g0 + L - 9, -hw)}L${P(g0, -hw)}Z" fill="${mix(l.blade, "#3e8fd8", 0.25)}"/>`;
  s += `<path d="M${P(g0 + 4, hw * 0.35)}L${P(g0 + L - 12, hw * 0.35)}" stroke="${mix(l.blade, "#ffffff", 0.6)}" stroke-width="1.6" stroke-linecap="round"/>`;
  // つば
  s += path(`M${P(g0 - 2.4, 9)}L${P(g0 + 2.4, 9)}L${P(g0 + 2.4, -9)}L${P(g0 - 2.4, -9)}Z`, l.guard, 1.6);
  if (l.gem) s += `<circle cx="${f(at(g0)[0])}" cy="${f(at(g0)[1])}" r="2.4" fill="${l.gem}" stroke="${INK}" stroke-width="1.2"/>`;
  return s;
}

const SHAPE = {
  round: (cx: number, cy: number) => `M${cx - 17} ${cy}A17 17 0 1 1 ${cx + 17} ${cy}A17 17 0 1 1 ${cx - 17} ${cy}Z`,
  pot: (cx: number, cy: number) => `M${cx - 18} ${cy}A18 16 0 1 1 ${cx + 18} ${cy}A18 16 0 1 1 ${cx - 18} ${cy}Z`,
  kite: (cx: number, cy: number) => `M${cx - 15} ${cy - 16}H${cx + 15}C${cx + 17} ${cy + 2} ${cx + 9} ${cy + 14} ${cx} ${cy + 23}C${cx - 9} ${cy + 14} ${cx - 17} ${cy + 2} ${cx - 15} ${cy - 16}Z`,
  heater: (cx: number, cy: number) => `M${cx - 16} ${cy - 15}H${cx + 16}V${cy}C${cx + 16} ${cy + 12} ${cx + 6} ${cy + 19} ${cx} ${cy + 22}C${cx - 6} ${cy + 19} ${cx - 16} ${cy + 12} ${cx - 16} ${cy}Z`,
  heart: (cx: number, cy: number) => `M${cx} ${cy + 19}C${cx - 10} ${cy + 11} ${cx - 19} ${cy + 3} ${cx - 19} ${cy - 6}C${cx - 19} ${cy - 15} ${cx - 8} ${cy - 18} ${cx} ${cy - 9}C${cx + 8} ${cy - 18} ${cx + 19} ${cy - 15} ${cx + 19} ${cy - 6}C${cx + 19} ${cy + 3} ${cx + 10} ${cy + 11} ${cx} ${cy + 19}Z`,
  gear: (cx: number, cy: number) => {
    let d = "";
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      const r = i % 2 ? 14.5 : 18;
      const b = a + Math.PI / 16;
      d += `${i ? "L" : "M"}${f(cx + Math.cos(a) * r)} ${f(cy + Math.sin(a) * r)}L${f(cx + Math.cos(b) * r)} ${f(cy + Math.sin(b) * r)}`;
    }
    return d + "Z";
  },
};

function markSvg(m: NonNullable<ShieldLook["mark"]>, cx: number, cy: number, c: string): string {
  switch (m) {
    case "star": {
      let d = "";
      for (let i = 0; i < 10; i++) {
        const a = -Math.PI / 2 + (i * Math.PI) / 5;
        const r = i % 2 ? 3.6 : 8.4;
        d += `${i ? "L" : "M"}${f(cx + Math.cos(a) * r)} ${f(cy + Math.sin(a) * r)}`;
      }
      return path(d + "Z", c, 1.3);
    }
    case "moon":
      return path(`M${cx + 2} ${cy - 9}A9 9 0 1 0 ${cx + 2} ${cy + 9}A7 7 0 1 1 ${cx + 2} ${cy - 9}Z`, c, 1.3);
    case "sun": {
      let r = "";
      for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI) / 4;
        r += `M${f(cx + Math.cos(a) * 8)} ${f(cy + Math.sin(a) * 8)}L${f(cx + Math.cos(a) * 12)} ${f(cy + Math.sin(a) * 12)}`;
      }
      return `<path d="${r}" stroke="${c}" stroke-width="2.6" stroke-linecap="round"/>` + `<circle cx="${cx}" cy="${cy}" r="6" fill="${c}" stroke="${INK}" stroke-width="1.3"/>`;
    }
    case "wave":
      return `<path d="M${cx - 10} ${cy - 3}q5 -5 10 0t10 0M${cx - 10} ${cy + 4}q5 -5 10 0t10 0" fill="none" stroke="${c}" stroke-width="2.6" stroke-linecap="round"/>`;
    case "leaf":
      return path(`M${cx} ${cy - 11}C${cx + 9} ${cy - 4} ${cx + 7} ${cy + 7} ${cx} ${cy + 11}C${cx - 7} ${cy + 7} ${cx - 9} ${cy - 4} ${cx} ${cy - 11}Z`, c, 1.3) + `<path d="M${cx} ${cy - 8}V${cy + 9}" stroke="${INK}" stroke-width="1.1"/>`;
    case "cross":
      return path(`M${cx - 2.6} ${cy - 10}H${cx + 2.6}V${cy - 2.6}H${cx + 10}V${cy + 2.6}H${cx + 2.6}V${cy + 10}H${cx - 2.6}V${cy + 2.6}H${cx - 10}V${cy - 2.6}H${cx - 2.6}Z`, c, 1.3);
    case "heart":
      return path(SHAPE.heart(cx, cy), c, 2.6, ` transform="translate(${cx} ${cy}) scale(.45) translate(${-cx} ${-cy})"`);
  }
}

/** 左手（絵の右）の たて */
export function shieldSvg(l: ShieldLook, cx = 104, cy = 124): string {
  const d = SHAPE[l.shape](cx, cy);
  let s = path(d, l.rim, 2);
  s += `<path d="${d}" fill="${l.face}" transform="translate(${cx} ${cy}) scale(.78) translate(${-cx} ${-cy})"/>`;
  // ひかり
  s += `<path d="M${cx - 9} ${cy - 9}q4 -4 9 -4" fill="none" stroke="#ffffff" stroke-width="2.4" stroke-linecap="round" opacity=".7"/>`;
  if (l.shape === "pot") s += path(`M${cx - 4} ${cy - 3}h8v5h-8Z`, l.rim, 1.4) + `<circle cx="${cx}" cy="${cy - 4}" r="3" fill="${l.rim}" stroke="${INK}" stroke-width="1.3"/>`;
  if (l.mark) s += markSvg(l.mark, cx, cy + 1, l.rim === "#e8f6ff" ? "#ffffff" : l.shape === "heater" && l.mark === "sun" ? "#ffe45c" : l.rim);
  return s;
}

/** 頭の上の かぶと（heroHome の 頭の座標） */
export function helmSvg(l: HelmLook): string {
  const c = l.color, a = l.accent;
  const dome = (top = 16) => path(`M45 46C43 ${top} 97 ${top} 95 46L95 47H45Z`, c, 2) + `<path d="M52 30C58 ${top + 8} 70 ${top + 4} 78 ${top + 5}" fill="none" stroke="#ffffff" stroke-width="2.4" stroke-linecap="round" opacity=".6"/>`;
  switch (l.kind) {
    case "band":
      return path("M46 40C56 33 84 33 94 40L93 47C84 41 56 41 47 47Z", c, 1.8) + path("M93 41L104 50L100 54L91 46Z", c, 1.6) + path("M92 44L101 57L96 59L90 47Z", c, 1.6) + `<path d="M50 42C58 38 82 38 90 42" stroke="${a}" stroke-width="1.4" fill="none" opacity=".7"/>`;
    case "ribbon":
      return path("M82 24C74 12 66 18 70 26C74 30 80 28 84 26Z", c, 1.8) + path("M86 26C96 18 104 26 98 32C94 36 88 32 85 29Z", c, 1.8) + `<circle cx="84" cy="27" r="3.6" fill="${a}" stroke="${INK}" stroke-width="1.6"/>`;
    case "cap":
      return path("M46 42C46 16 94 16 94 42Z", c, 2) + path("M41 41C56 46 84 46 99 41L98 46C84 51 56 51 42 46Z", a, 1.8) + `<circle cx="70" cy="18" r="3" fill="${a}" stroke="${INK}" stroke-width="1.5"/>`;
    case "pirate":
      return path("M34 36C42 22 56 28 70 12C84 28 98 22 106 36C92 43 48 43 34 36Z", c, 2) + path("M46 36C58 40 82 40 94 36", "none", 1.4) + markSvg("star", 70, 28, a);
    case "wizard":
      return path("M50 40L80 8L102 2L90 14L92 40Z", c, 2) + path("M38 40C54 46 86 46 102 40C98 48 42 48 38 40Z", mix(c, "#000000", 0.2), 1.8) + markSvg("star", 78, 26, a);
    case "iron":
      return dome() + `<path d="M45 41H95" stroke="${a}" stroke-width="3"/>` + [52, 61, 70, 79, 88].map((x) => `<circle cx="${x}" cy="41" r="1.4" fill="${a}"/>`).join("");
    case "wing":
      return path("M44 34C30 26 24 14 28 6C34 14 40 16 46 24Z", a, 1.8) + path("M96 34C110 26 116 14 112 6C106 14 100 16 94 24Z", a, 1.8) + dome(18) + `<path d="M45 41H95" stroke="#9aa6ba" stroke-width="3"/>`;
    case "knight":
      return path("M72 16C74 2 92 -2 102 6C92 8 84 12 78 22Z", a, 1.8) + dome(15) + path("M45 46V58L52 60V46Z", c, 1.6) + path("M95 46V58L88 60V46Z", c, 1.6) + `<path d="M45 40H95" stroke="#8a93a8" stroke-width="3"/>`;
    case "flower":
      return [[48, 34], [56, 27], [65, 24], [75, 24], [84, 27], [92, 34]]
        .map(([x, y], i) => [0, 1, 2, 3, 4].map((k) => `<circle cx="${f(x + Math.cos((k * 2 * Math.PI) / 5) * 3.2)}" cy="${f(y + Math.sin((k * 2 * Math.PI) / 5) * 3.2)}" r="2.6" fill="${i % 2 ? "#ffffff" : c}" stroke="${INK}" stroke-width="1"/>`).join("") + `<circle cx="${x}" cy="${y}" r="1.8" fill="${a}"/>`)
        .join("");
    case "cat":
      return path("M44 60C36 30 48 14 70 14S104 30 96 60C94 48 90 38 70 34C50 38 46 48 44 60Z", c, 2) + path("M48 24L46 4L62 16Z", c, 1.8) + path("M92 24L94 4L78 16Z", c, 1.8) + path("M50 20L49 9L58 16Z", a, 1) + path("M90 20L91 9L82 16Z", a, 1);
    case "crown":
      return path("M52 28L55 10L63 20L70 4L77 20L85 10L88 28Z", c, 2) + path("M51 27H89V33H51Z", mix(c, "#000000", 0.15), 1.8) + `<circle cx="70" cy="30" r="2.4" fill="${a}" stroke="${INK}" stroke-width="1.1"/><circle cx="60" cy="30" r="1.8" fill="#5ac8ff"/><circle cx="80" cy="30" r="1.8" fill="#5ac8ff"/>`;
  }
}

/** 一覧に出す、そうびの小さな絵（svg まるごと） */
export function gearIcon(g: { slot: "weapon" | "shield" | "helm"; look: unknown }): string {
  if (g.slot === "weapon") return `<svg viewBox="-6 104 86 86" aria-hidden="true">${weaponSvg(g.look as WeaponLook)}</svg>`;
  if (g.slot === "shield") return `<svg viewBox="78 98 52 52" aria-hidden="true">${shieldSvg(g.look as ShieldLook)}</svg>`;
  return `<svg viewBox="26 -6 88 72" aria-hidden="true"><ellipse cx="70" cy="50" rx="22" ry="20" fill="#ffe6d2" stroke="${INK}" stroke-width="1.8"/>${helmSvg(g.look as HelmLook)}</svg>`;
}
