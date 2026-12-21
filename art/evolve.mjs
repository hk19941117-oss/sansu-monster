// 1だんだけだった身近なモンスターの「進化したすがた」。もとの絵を少し小さくして、
// 属性ごとの かざり（つばさ・ほのお・歯車など）を後ろに、王かんを頭に のせる。
import { execFileSync } from "node:child_process";
import { mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

const INK = "#3a3346";
const S = 0.82; // もとの絵の大きさ
const X0 = 200 - 200 * S;
const Y0 = 392 - 400 * S;
const tmp = mkdtempSync(join(tmpdir(), "evo-"));

/** もとの絵の、すきまをのぞいた はんい（400×400のうえで） */
function boxOf(svg, id) {
  const f = join(tmp, `${id}.svg`);
  writeFileSync(f, svg);
  const png = join(tmp, `${id}.png`);
  execFileSync("rsvg-convert", ["-w", "400", "-h", "400", f, "-o", png]);
  const [w, h, x, y] = execFileSync("convert", [png, "-trim", "-format", "%w %h %X %Y", "info:"]).toString().trim().split(/[ +]+/).map(Number);
  return { x: X0 + x * S, y: Y0 + y * S, w: w * S, h: h * S };
}

const o = (d, fill, w = 6) => `<path d="${d}" fill="${fill}" stroke="${INK}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"/>`;
const mirror = (s, cx) => `<g transform="translate(${2 * cx} 0) scale(-1 1)">${s}</g>`;

/** 属性ごとの、後ろのかざり。b：もとの絵のはんい */
const BACK = {
  kaze(b) {
    const cx = b.x + b.w / 2, y = b.y + b.h * 0.42, x = b.x + 12;
    const wing = o(`M${x} ${y}C${x - 40} ${y - 70} ${x - 100} ${y - 70} ${x - 120} ${y - 40}C${x - 96} ${y - 30} ${x - 112} ${y - 8} ${x - 120} ${y + 4}C${x - 96} ${y + 2} ${x - 100} ${y + 26} ${x - 104} ${y + 40}C${x - 70} ${y + 40} ${x - 40} ${y + 30} ${x} ${y + 20}Z`, "#e9fbf6") + o(`M${x - 20} ${y}C${x - 50} ${y - 30} ${x - 80} ${y - 36} ${x - 100} ${y - 30}`, "none", 4);
    return wing + mirror(wing, cx);
  },
  kami(b) {
    const cx = b.x + b.w / 2, y = b.y + b.h * 0.45, x = b.x + 14;
    const w = o(`M${x} ${y}L${x - 110} ${y - 70}L${x - 70} ${y + 10}Z`, "#d9cfff") + o(`M${x} ${y}L${x - 70} ${y + 10}L${x - 96} ${y + 50}Z`, "#b9a8f5");
    return w + mirror(w, cx);
  },
  honoo(b) {
    const cx = b.x + b.w / 2, top = b.y - 30, bot = b.y + b.h * 0.7, r = b.w / 2 + 36;
    const d = `M${cx - r} ${bot}C${cx - r - 20} ${bot - 80} ${cx - r + 10} ${top + 70} ${cx - r * 0.55} ${top + 40}C${cx - r * 0.5} ${top + 70} ${cx - r * 0.35} ${top + 60} ${cx - r * 0.3} ${top + 40}C${cx - r * 0.3} ${top + 10} ${cx - 10} ${top - 10} ${cx} ${top - 30}C${cx + 10} ${top - 10} ${cx + r * 0.3} ${top + 10} ${cx + r * 0.3} ${top + 40}C${cx + r * 0.35} ${top + 60} ${cx + r * 0.5} ${top + 70} ${cx + r * 0.55} ${top + 40}C${cx + r - 10} ${top + 70} ${cx + r + 20} ${bot - 80} ${cx + r} ${bot}Z`;
    return o(d, "#ff9b4a") + `<path d="${d}" fill="#ffd257" transform="translate(${cx} ${bot}) scale(.78 .8) translate(${-cx} ${-bot})"/>`;
  },
  mizu(b) {
    const cx = b.x + b.w / 2, y = b.y + b.h * 0.78, r = b.w / 2 + 40;
    const wave = o(`M${cx - r} ${y + 20}C${cx - r - 10} ${y - 50} ${cx - r + 30} ${y - 100} ${cx - r + 70} ${y - 90}C${cx - r + 40} ${y - 70} ${cx - r + 40} ${y - 30} ${cx - r + 70} ${y - 20}C${cx - r + 60} ${y} ${cx - r + 60} ${y + 20} ${cx - r + 70} ${y + 30}Z`, "#8fd1ff");
    const drops = [0, 1, 2].map((k) => o(`M${cx - r + 10 + k * 22} ${b.y + 30 + k * 34}c-8 12 -12 18 -12 24a12 12 0 0 0 24 0c0-6 -4-12 -12-24z`, "#bfe6ff", 4)).join("");
    return wave + drops + mirror(wave + drops, cx);
  },
  koori(b) {
    const cx = b.x + b.w / 2, y = b.y + b.h * 0.35;
    const shard = (a, len, w) => o(`M${cx} ${y}L${cx + Math.cos(a - w) * 60} ${y + Math.sin(a - w) * 60}L${cx + Math.cos(a) * len} ${y + Math.sin(a) * len}L${cx + Math.cos(a + w) * 60} ${y + Math.sin(a + w) * 60}Z`, "#dff6ff", 5);
    const r = b.w / 2 + 60;
    return [-2.6, -2.1, -1.57, -1.04, -0.54].map((a, i) => shard(a, r + (i % 2 ? 0 : 26), 0.16)).join("");
  },
  denki(b) {
    const cx = b.x + b.w / 2, y = b.y + b.h * 0.3, x = b.x - 6;
    const bolt = o(`M${x} ${y - 30}L${x - 46} ${y + 30}L${x - 20} ${y + 30}L${x - 40} ${y + 90}L${x + 8} ${y + 14}L${x - 18} ${y + 14}Z`, "#ffe15a", 5);
    return bolt + mirror(bolt, cx);
  },
  tetsu(b) {
    const cx = b.x + b.w / 2, cy = b.y + b.h * 0.45, R = Math.max(b.w, b.h) / 2 + 26, n = 12;
    let d = "";
    for (let i = 0; i < n; i++) {
      const a0 = (i / n) * Math.PI * 2, a1 = a0 + Math.PI / n;
      const p = (a, r) => `${cx + Math.cos(a) * r} ${cy + Math.sin(a) * r}`;
      d += (i ? "L" : "M") + p(a0 - 0.08, R) + "L" + p(a0 + 0.1, R + 24) + "L" + p(a1 - 0.1, R + 24) + "L" + p(a1 + 0.08, R);
    }
    return o(d + "Z", "#c9d1dd") + `<circle cx="${cx}" cy="${cy}" r="${R - 20}" fill="#aeb8c7" opacity=".55"/>`;
  },
  tsuchi(b) {
    const cx = b.x + b.w / 2, y = b.y + b.h, x = b.x + 10;
    const rock = o(`M${x} ${y - 10}L${x - 40} ${y - 150}L${x - 70} ${y - 120}L${x - 96} ${y - 40}L${x - 80} ${y}Z`, "#c99a6b") + o(`M${x - 40} ${y - 150}L${x - 50} ${y - 60}`, "none", 4);
    return rock + mirror(rock, cx);
  },
  kusa(b) {
    const cx = b.x + b.w / 2, y = b.y + b.h * 0.55, len = b.h / 2 + 70;
    const leaf = (a) => `<g transform="translate(${cx} ${y}) rotate(${a})">${o(`M0 0C40 ${-len * 0.4} 30 ${-len * 0.85} 0 ${-len}C-30 ${-len * 0.85} -40 ${-len * 0.4} 0 0Z`, "#7fd36a")}${o(`M0 -10L0 ${-len + 20}`, "none", 4)}</g>`;
    return [-64, -32, 0, 32, 64].map(leaf).join("");
  },
};

/** 王かん。gem：属性の色 */
function crown(b, gem) {
  const cx = b.x + b.w / 2, w = Math.max(70, Math.min(116, b.w * 0.45)), h = w * 0.62, y = b.y + 14;
  const l = cx - w / 2, r = cx + w / 2;
  const d = `M${l} ${y}L${l - 6} ${y - h}L${l + w * 0.25} ${y - h * 0.5}L${cx} ${y - h * 1.15}L${r - w * 0.25} ${y - h * 0.5}L${r + 6} ${y - h}L${r} ${y}Z`;
  return o(d, "#ffd84a", 6) + `<path d="M${l + 6} ${y - h * 0.22}H${r - 6}" stroke="#e8a92a" stroke-width="6"/>` + `<circle cx="${cx}" cy="${y - h * 0.52}" r="${w * 0.1}" fill="${gem}" stroke="${INK}" stroke-width="4"/>` + [l - 6, cx, r + 6].map((x, i) => `<circle cx="${x}" cy="${y - (i === 1 ? h * 1.15 : h)}" r="6" fill="#fff3b0" stroke="${INK}" stroke-width="3"/>`).join("");
}

const GEM = { honoo: "#f26b4a", mizu: "#3e9fe6", kusa: "#4fae3e", denki: "#e0a21a", tetsu: "#7d889a", kaze: "#35b4a0", koori: "#56b6dc", tsuchi: "#a8693e", kami: "#8a74dc" };

/** かざりが絵の外にはみ出さないように、ちぢめる。広い画面に描いて、はんいをはかる */
function fit(back, id, cx, cy) {
  const f = join(tmp, `${id}-back.svg`);
  writeFileSync(f, `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-400 -400 1200 1200">${back}</svg>`);
  const png = join(tmp, `${id}-back.png`);
  execFileSync("rsvg-convert", ["-w", "1200", "-h", "1200", f, "-o", png]);
  const [w, h, x, y] = execFileSync("convert", [png, "-trim", "-format", "%w %h %X %Y", "info:"]).toString().trim().split(/[ +]+/).map(Number);
  const [l, t, r, btm] = [x - 400, y - 400, x - 400 + w, y - 400 + h];
  const k = Math.min(1, (cx - 6) / Math.max(1, cx - l), (394 - cx) / Math.max(1, r - cx), (cy - 6) / Math.max(1, cy - t), (394 - cy) / Math.max(1, btm - cy));
  return k >= 1 ? back : `<g transform="translate(${cx} ${cy}) scale(${k.toFixed(3)}) translate(${-cx} ${-cy})">${back}</g>`;
}

/** base：もとの絵（svg の文字）。element：属性 */
export function evolved(id, base, element) {
  const b = boxOf(base, id);
  const inner = base.replace(/^<svg[^>]*>/, "").replace(/<\/svg>\s*$/, "");
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400">${fit(BACK[element](b), id, b.x + b.w / 2, b.y + b.h * 0.5)}<svg x="${X0}" y="${Y0}" width="${400 * S}" height="${400 * S}" viewBox="0 0 400 400">${inner}</svg>${crown(b, GEM[element])}</svg>`;
}
