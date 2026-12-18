// 成長期：幼年期の丸さと点の目は残し、頭と体を分けて手足を出す。
// 学び方は形で表す。セラ（精密）＝結晶の模様と細めの体、ガル（克服）＝重なるよろいとどっしりした体、ルカ（探究）＝大きく広がる羽・ひれ・葉。
import { C, O } from "./draw.mjs";

const VIEW = "2 -26 402 402";
let uid = 0;
export function grown(sp, br) {
  const c = C[sp], k = "g" + uid++, sw = 7;
  let defs = "", out = "", n = 0;
  const part = (d, q, t = "", o = {}) => {
    const id = k + n++; defs += `<clipPath id="${id}"><path d="${d}"/></clipPath>`;
    const s = o.flip ? 1 : -1, dx = o.s ?? 7;
    out += `<g transform="${t}"><path d="${d}" fill="${q[1]}"/><g clip-path="url(#${id})"><path d="${d}" fill="${q[0]}" transform="translate(${s * dx} ${-dx * 1.25})"/></g><path d="${d}" fill="none" stroke="${c.ink}" stroke-width="${sw / (o.k ?? 1)}" stroke-linejoin="round"/></g>`;
  };
  const line = (d, col, w) => (out += `<path d="${d}" fill="none" stroke="${col}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`);
  const ell = (x, y, rx, ry) => `M${x - rx} ${y}A${rx} ${ry} 0 1 1 ${x + rx} ${y}A${rx} ${ry} 0 1 1 ${x - rx} ${y}Z`;
  const both = (d, q, x, y, r, s, o = {}) => { part(d, q, `translate(${x} ${y}) rotate(${r}) scale(${s})`, { k: s, ...o }); part(d, q, `translate(${400 - x} ${y}) rotate(${-r}) scale(${-s} ${s})`, { k: s, ...o, flip: 1 }); };
  const tube = (d, w) => { line(d, c.ink, w + sw); line(d, c.m[1], w); };
  const gem = (x, y, s, col = c.w) => {
    const d = `M0 -22L17 0L0 24L-17 0Z`;
    part(d, col, `translate(${x} ${y}) scale(${s})`, { k: s, s: 4 });
    out += `<g transform="translate(${x} ${y}) scale(${s})" stroke="#fff" stroke-width="${3 / s}" stroke-linecap="round" opacity=".85"><path d="M-8 -4L-2 -13"/></g>`;
  };
  const wide = br === "ruka", W = br === "garu" ? 80 : br === "sera" ? 60 : 68;
  // うしろ：しっぽ・羽・ひれ
  const tx = 236, ty = 340;
  if (sp === "hidamo") {
    both(O.wing, c.w, wide ? 132 : 142, wide ? 222 : 248, wide ? 20 : 12, wide ? 1.2 : .82);
    tube(`M${tx - 20} ${ty}C${tx + 22} ${ty + 12} ${tx + 54} ${ty + 4} ${tx + 66} ${ty - 16}`, br === "garu" ? 22 : 17);
    part(O.tip, c.h, `translate(${tx + 76} ${ty - 34}) rotate(30) scale(.85)`);
  }
  if (sp === "shizumo") {
    part(O.tailfin, c.w, `translate(${tx - 8} ${ty - 6}) scale(${wide ? 1.25 : 1})`);
    if (wide) both(O.fin, c.w, 140, 262, 26, .66);
  }
  if (sp === "mebumo") {
    tube(`M${tx - 20} ${ty}C${tx + 16} ${ty + 10} ${tx + 42} ${ty} ${tx + 52} ${ty - 20}`, br === "garu" ? 20 : 16);
    part(O.drop, c.h, `translate(${tx + 58} ${ty - 46}) rotate(12) scale(${wide ? 1.4 : 1.1})`);
    part("M-26 2C-18 0 -14 4 -10 10C-8 2 -4 -2 0 -6C4 -2 8 2 10 10C14 4 18 0 26 2C26 22 14 32 0 32C-14 32 -26 22 -26 2Z", c.w, `translate(${tx + 56} ${ty - 32}) rotate(12)`, { s: 4 });
    if (wide) both(O.sprout, c.w, 148, 244, 44, 1.05);
  }
  // 足・体・おなか
  const fx = br === "garu" ? 44 : 36, frx = br === "garu" ? 32 : 26;
  both(ell(0, 0, frx, 15), c.m, 200 - fx, 352, 0, 1, { s: 4 });
  const body = `M200 196C${200 + W + 4} 196 ${200 + W + 14} 280 ${200 + W + 4} 320C${200 + W - 4} 348 ${200 + W - 36} 354 200 354C${200 - W + 36} 354 ${200 - W + 4} 348 ${200 - W - 4} 320C${200 - W - 14} 280 ${200 - W - 4} 196 200 196Z`;
  part(body, c.m, "", { s: 9 });
  const bid = k + "b"; defs += `<clipPath id="${bid}"><path d="${body}"/></clipPath>`;
  out += `<g clip-path="url(#${bid})"><ellipse cx="200" cy="318" rx="${W - 10}" ry="62" fill="${c.l[0]}"/>`;
  out += `</g>`;
  out += `<path d="${body}" fill="none" stroke="${c.ink}" stroke-width="${sw}"/>`;
  if (br === "sera") gem(200, 300, 1.1);
  // うで
  both(ell(0, 0, br === "garu" ? 27 : 23, 15), c.m, 200 - W - 6, 268, -50, 1, { s: 4 });
  if (br === "garu") {
    // 首に、重なるえり（2まい）。ふちは丸い波
    const collar = (w, y, d) => {
      const n = 5, step = (2 * w) / n;
      let p = `M${200 - w} ${y}C${200 - w} ${y - 40} ${200 + w} ${y - 40} ${200 + w} ${y}`;
      for (let i = n - 1; i >= 0; i--) p += `Q${200 - w + step * (i + .5)} ${y + d} ${200 - w + step * i} ${y}`;
      return p + "Z";
    };
    part(collar(W + 22, 246, 30), c.l, "", { s: 4 });
    part(collar(W + 6, 232, 24), [c.l[1], c.l[1]], "", { s: 3 });
  }
  // 頭のうしろの、横に出る形
  if (sp === "hidamo") both(O.horn, c.h, 134, 84, -24, .9);
  if (sp === "shizumo") both(O.fin, c.w, wide ? 104 : 96, 150, wide ? -22 : 0, wide ? 1.02 : .78);
  if (sp === "mebumo") both(O.ear, c.w, 144, 88, wide ? -22 : -6, wide ? 1.16 : .95);
  // 頭
  const head = `M200 64C276 64 316 106 316 152C316 202 272 226 200 226C128 226 84 202 84 152C84 106 124 64 200 64Z`;
  part(head, c.m, "", { s: 12 });
  const top = 68;
  if (sp === "hidamo") { part(O.flame, ["#ffb938", "#ff9326"], `translate(200 ${top + 18}) scale(.82)`, { s: 6 }); out += `<path d="${O.flameIn}" fill="#ffec8f" transform="translate(200 ${top + 18}) scale(.82)"/>`; }
  if (sp === "shizumo") { tube(`M200 ${top + 2}C198 ${top - 12} 203 ${top - 22} 212 ${top - 28}`, 9); part(O.drop, c.h, `translate(222 ${top - 44}) rotate(28) scale(.95)`, { s: 5 }); out += `<ellipse cx="215" cy="${top - 42}" rx="4" ry="7" fill="#fff" opacity=".9" transform="rotate(28 215 ${top - 42})"/>`; }
  if (sp === "mebumo") both(O.sprout, c.w, 201, top + 6, 6, wide ? 1.05 : .85, { s: 5 });
  if (br === "sera") { gem(146, 104, .46, c.h); gem(254, 104, .46, c.h); }
  // 顔：幼年期と同じ点の目
  const ex = 48, ey = 158, L = 200 - ex, R = 200 + ex;
  out += [L - 26, R + 26].map((x) => `<ellipse cx="${x}" cy="${ey + 28}" rx="18" ry="10.5" fill="${c.k}" opacity=".5"/>`).join("");
  out += [L, R].map((x) => `<ellipse cx="${x}" cy="${ey}" rx="11.5" ry="15" fill="${c.e}"/><circle cx="${x - 3.5}" cy="${ey - 5.5}" r="4.6" fill="#fff"/>`).join("");
  const my = ey + 14;
  if (sp === "mebumo") out += `<ellipse cx="200" cy="${my - 7}" rx="7" ry="4.8" fill="${c.e}"/>`;
  line(`M187 ${my}Q193.5 ${my + 9} 200 ${my + 1}Q206.5 ${my + 9} 213 ${my}`, c.e, 5);
  if (sp === "hidamo") out += `<path d="M206 ${my + 5}L210 ${my + 13}L214 ${my + 3}Z" fill="#fff" stroke="${c.e}" stroke-width="2" stroke-linejoin="round"/>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${VIEW}"><defs>${defs}</defs>${out}</svg>`;
}
