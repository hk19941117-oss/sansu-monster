// 身近なもののモンスター。どれも同じ顔（点の目・ほっぺ・小さな口）で、形でもとのものが分かるようにする。
const VIEW = "0 0 400 400";
let uid = 0;
/** 描く道具。shade：左上を明るく、右下をこくする（ほかのモンスターと同じぬり方） */
function pen(ink) {
  const k = "t" + uid++;
  let defs = "", out = "", n = 0;
  const shape = (d, [light, dark], o = {}) => {
    const id = k + n++;
    const dx = o.s ?? 8;
    defs += `<clipPath id="${id}"><path d="${d}"/></clipPath>`;
    out += `<g transform="${o.t ?? ""}"><path d="${d}" fill="${dark}"/><g clip-path="url(#${id})"><path d="${d}" fill="${light}" transform="translate(${-dx} ${-dx * 1.2})"/></g>${o.noline ? "" : `<path d="${d}" fill="none" stroke="${ink}" stroke-width="${o.w ?? 7}" stroke-linejoin="round"/>`}</g>`;
  };
  const flat = (d, fill, o = {}) => (out += `<path d="${d}" fill="${fill}" ${o.line ? `stroke="${ink}" stroke-width="${o.w ?? 5}" stroke-linejoin="round" stroke-linecap="round"` : ""} transform="${o.t ?? ""}" opacity="${o.op ?? 1}"/>`);
  const line = (d, w = 6, col = ink, o = {}) => (out += `<path d="${d}" fill="none" stroke="${col}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" opacity="${o.op ?? 1}"/>`);
  const raw = (s) => (out += s);
  const svg = () => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${VIEW}"><defs>${defs}</defs>${out}</svg>`;
  return { shape, flat, line, raw, svg };
}
const ell = (x, y, rx, ry = rx) => `M${x - rx} ${y}A${rx} ${ry} 0 1 1 ${x + rx} ${y}A${rx} ${ry} 0 1 1 ${x - rx} ${y}Z`;
const rect = (x, y, w, h, r = 0) => `M${x + r} ${y}H${x + w - r}Q${x + w} ${y} ${x + w} ${y + r}V${y + h - r}Q${x + w} ${y + h} ${x + w - r} ${y + h}H${x + r}Q${x} ${y + h} ${x} ${y + h - r}V${y + r}Q${x} ${y} ${x + r} ${y}Z`;
const poly = (...p) => "M" + p.map((q) => q.join(" ")).join("L") + "Z";

/** 顔。eye：目の色。cheek：ほっぺの色。size：顔の大きさ */
function face(p, x, y, { gap = 46, eye = "#2b2233", cheek = "#ff8a8a", size = 1, mouth = "smile" } = {}) {
  const r = 11 * size, ry = 14.5 * size;
  p.raw([x - gap, x + gap].map((cx) => `<ellipse cx="${cx - gap * 0.55 * Math.sign(cx - x) * 0}" cy="${y + 26 * size}" rx="${17 * size}" ry="${10 * size}" fill="${cheek}" opacity=".5" transform="translate(${Math.sign(cx - x) * 22 * size} 0)"/>`).join(""));
  p.raw([x - gap, x + gap].map((cx) => `<ellipse cx="${cx}" cy="${y}" rx="${r}" ry="${ry}" fill="${eye}"/><circle cx="${cx - 3.5 * size}" cy="${y - 5.5 * size}" r="${4.4 * size}" fill="#fff"/>`).join(""));
  const my = y + 13 * size;
  if (mouth === "o") p.raw(`<ellipse cx="${x}" cy="${my + 4 * size}" rx="${6 * size}" ry="${7 * size}" fill="${eye}"/>`);
  else p.line(`M${x - 13 * size} ${my}Q${x - 6.5 * size} ${my + 9 * size} ${x} ${my + 1}Q${x + 6.5 * size} ${my + 9 * size} ${x + 13 * size} ${my}`, 5 * size, eye);
}
const feet = (p, x, y, gap, col, rx = 24) => {
  p.shape(ell(x - gap, y, rx, 14), col, { s: 4 });
  p.shape(ell(x + gap, y, rx, 14), col, { s: 4 });
};
const arms = (p, x, y, gap, col, ang = 40, rx = 20) => {
  p.shape(ell(0, 0, rx, 12), col, { t: `translate(${x - gap} ${y}) rotate(${-ang})`, s: 3 });
  p.shape(ell(0, 0, rx, 12), col, { t: `translate(${x + gap} ${y}) rotate(${ang})`, s: 3 });
};

/** 1体ずつの描き方。名前と属性は src/monsters/things.ts */
export const DRAW = {
  /** ねじのロボット */
  nejineji() {
    const ink = "#4a5361", M = ["#e3e8ef", "#aab4c3"], D = ["#c8d0dc", "#8e99ab"];
    const p = pen(ink);
    feet(p, 200, 352, 34, D);
    p.shape(rect(160, 196, 80, 150, 18), D);
    for (let y = 214; y < 340; y += 24) p.line(`M164 ${y}L236 ${y + 12}`, 6, ink, { op: 0.6 });
    arms(p, 200, 250, 58, D, 30);
    p.shape(`M84 186C84 104 316 104 316 186C316 212 84 212 84 186Z`, M);
    p.line("M176 132H224", 9); p.line("M200 114V150", 9);
    p.line("M200 70V100", 6); p.shape(ell(200, 64, 11), ["#ffd84a", "#f2b632"], { s: 3, w: 5 });
    face(p, 200, 170, { gap: 50, cheek: "#ff9a9a" });
    return p.svg();
  },
  /** えんぴつ */
  enpitsun() {
    const ink = "#5b4022", p = pen(ink);
    feet(p, 200, 354, 30, ["#ffd36b", "#e8ae3a"]);
    p.shape(rect(146, 96, 108, 32, 12), ["#ffb3c7", "#f287a6"]);
    p.shape(rect(146, 122, 108, 24, 4), ["#d9dde3", "#aab1bb"]);
    p.shape(poly([146, 142], [254, 142], [254, 300], [146, 300]), ["#ffd36b", "#e8ae3a"]);
    p.line("M182 146V298", 5, ink, { op: 0.35 }); p.line("M218 146V298", 5, ink, { op: 0.35 });
    p.shape(poly([146, 296], [254, 296], [200, 350]), ["#ffe7c2", "#f2c98d"]);
    p.shape(poly([186, 336], [214, 336], [200, 352]), ["#4a4a55", "#2c2c33"], { s: 2, w: 5 });
    arms(p, 200, 236, 68, ["#ffd36b", "#e8ae3a"], 35);
    face(p, 200, 200, { gap: 30, size: 0.9 });
    return p.svg();
  },
  /** けしゴム */
  keshikeshi() {
    const ink = "#4a5361", p = pen(ink);
    feet(p, 200, 354, 52, ["#ffffff", "#dfe4ea"]);
    p.shape(rect(96, 150, 208, 200, 30), ["#ffffff", "#e5e9ef"]);
    p.shape(rect(90, 214, 220, 104, 8), ["#7cc4ff", "#4a9de6"]);
    p.raw(`<path d="M90 252H310" stroke="#fff" stroke-width="10" opacity=".9"/>`);
    p.line("M110 286H290", 5, ink, { op: 0.4 });
    arms(p, 200, 260, 120, ["#ffffff", "#dfe4ea"], 45);
    face(p, 200, 176, { gap: 48 });
    return p.svg();
  },
  /** でんきゅう */
  pikaryu() {
    const ink = "#7a5a12", p = pen(ink);
    p.raw([0, 1, 2, 3, 4].map((i) => { const a = -150 + i * 30; return `<path d="M${200 + 128 * Math.cos(a * Math.PI / 180)} ${168 + 128 * Math.sin(a * Math.PI / 180)}L${200 + 156 * Math.cos(a * Math.PI / 180)} ${168 + 156 * Math.sin(a * Math.PI / 180)}" stroke="#ffcf3a" stroke-width="12" stroke-linecap="round"/>`; }).join(""));
    feet(p, 200, 354, 30, ["#c8d0dc", "#8e99ab"]);
    p.shape(rect(160, 270, 80, 74, 10), ["#d6dce5", "#9aa5b6"]);
    for (let y = 286; y < 340; y += 16) p.line(`M164 ${y}H236`, 5, ink, { op: 0.45 });
    p.shape(`M200 60C270 60 306 112 306 166C306 214 270 236 256 274H144C130 236 94 214 94 166C94 112 130 60 200 60Z`, ["#fff6b8", "#ffd94a"]);
    p.line("M180 230Q190 210 200 232Q210 210 220 230", 5, ink, { op: 0.5 });
    arms(p, 200, 230, 112, ["#fff6b8", "#ffd94a"], 40);
    face(p, 200, 158, { gap: 46 });
    return p.svg();
  },
  /** やかん */
  yakanta() {
    const ink = "#7a3326", p = pen(ink);
    p.raw(`<g fill="none" stroke="#ffffff" stroke-width="12" stroke-linecap="round" opacity=".95"><path d="M338 120Q326 100 340 84Q354 68 342 50"/><path d="M362 132Q352 116 364 102"/></g>`);
    p.shape(`M286 236C306 220 318 194 330 150L346 156C340 200 326 246 298 268Z`, ["#ff8b6b", "#e6614a"]);
    feet(p, 200, 352, 56, ["#ff8b6b", "#e6614a"]);
    p.shape(`M200 128C286 128 316 200 316 270C316 332 276 350 200 350C124 350 84 332 84 270C84 200 114 128 200 128Z`, ["#ff8b6b", "#e6614a"]);
    p.shape(`M150 132C150 72 250 72 250 132`, ["#ff8b6b00", "#ff8b6b00"], { noline: true });
    p.line("M146 132C146 66 254 66 254 132", 16, ink); p.line("M146 132C146 66 254 66 254 132", 7, "#ffcf8a");
    p.shape(ell(200, 132, 36, 14), ["#ffcf8a", "#f0a650"], { s: 3 });
    face(p, 200, 238, { gap: 52 });
    return p.svg();
  },
  /** かさ */
  kasappa() {
    const ink = "#264f7a", p = pen(ink);
    p.line("M200 260V330Q200 356 226 356Q248 356 248 334", 14, ink); p.line("M200 260V330Q200 356 226 356Q248 356 248 334", 6, "#ffd36b");
    p.shape(`M40 236C48 126 120 70 200 70C280 70 352 126 360 236Q330 214 300 236Q270 214 240 236Q220 216 200 236Q180 216 160 236Q130 214 100 236Q70 214 40 236Z`, ["#7fd0ff", "#3e9fe6"]);
    p.line("M200 76Q150 140 160 234", 5, ink, { op: 0.35 }); p.line("M200 76Q250 140 240 234", 5, ink, { op: 0.35 });
    p.line("M200 70V48", 9);
    p.raw(`<path d="M86 300C90 290 96 284 96 278C96 284 102 290 106 300C106 310 86 310 86 300Z" fill="#7fd0ff"/><path d="M300 314C304 304 310 298 310 292C310 298 316 304 320 314C320 324 300 324 300 314Z" fill="#7fd0ff"/>`);
    face(p, 200, 168, { gap: 52 });
    return p.svg();
  },
  /** せんぷうき */
  puuwan() {
    const ink = "#3d5a66", p = pen(ink);
    p.shape(rect(130, 330, 140, 30, 14), ["#e8f3f6", "#bcd5dc"]);
    p.shape(rect(186, 250, 28, 88, 8), ["#e8f3f6", "#bcd5dc"]);
    p.shape(ell(200, 160, 132), ["#e8fbff", "#bfe7f0"]);
    for (let i = 0; i < 3; i++) p.shape(`M200 160C180 120 196 70 236 64C250 96 236 136 200 160Z`, ["#9be4d6", "#5cc8b6"], { t: `rotate(${i * 120} 200 160)`, w: 5 });
    p.raw(`<circle cx="200" cy="160" r="132" fill="none" stroke="${ink}" stroke-width="7"/><circle cx="200" cy="160" r="112" fill="none" stroke="${ink}" stroke-width="3" opacity=".4"/>`);
    p.shape(ell(200, 164, 58), ["#ffffff", "#e3eef2"], { s: 4 });
    face(p, 200, 154, { gap: 24, size: 0.75 });
    p.raw(`<g fill="none" stroke="#9be4d6" stroke-width="9" stroke-linecap="round"><path d="M42 120Q24 140 40 160"/><path d="M358 200Q376 220 360 240"/></g>`);
    return p.svg();
  },
  /** こおり */
  kooritto() {
    const ink = "#2f6a8f", p = pen(ink);
    feet(p, 200, 354, 50, ["#dff6ff", "#a8dcf2"]);
    p.shape(`M110 140L290 140L320 170L320 330L290 350L110 350L80 330L80 170Z`, ["#eefbff", "#b6e3f5"]);
    p.raw(`<path d="M100 164L292 160" stroke="#fff" stroke-width="10" stroke-linecap="round" opacity=".9"/><path d="M296 190V300" stroke="#fff" stroke-width="8" stroke-linecap="round" opacity=".8"/>`);
    p.line("M80 170L110 160L290 160L320 170", 4, ink, { op: 0.35 });
    arms(p, 200, 270, 136, ["#dff6ff", "#a8dcf2"], 40);
    p.raw(`<g stroke="#ffffff" stroke-width="6" stroke-linecap="round"><path d="M314 110V80M300 95H328M304 85L324 105M324 85L304 105"/></g>`);
    face(p, 200, 236, { gap: 50, eye: "#1f3c55", cheek: "#ff9fb8" });
    return p.svg();
  },
  /** はさみ */
  chokin() {
    const ink = "#3a4250", p = pen(ink);
    p.shape(`M196 170L150 58C146 48 158 42 164 50L212 166Z`, ["#eef2f7", "#b3bdcb"]);
    p.shape(`M204 170L250 58C254 48 242 42 236 50L188 166Z`, ["#eef2f7", "#b3bdcb"]);
    p.shape(`M200 176C120 176 96 230 110 280C124 330 186 330 196 284L200 250L204 284C214 330 276 330 290 280C304 230 280 176 200 176Z`, ["#ffb066", "#f2862e"]);
    p.raw(`<ellipse cx="152" cy="274" rx="26" ry="22" fill="#fff4e6" stroke="${ink}" stroke-width="5"/><ellipse cx="248" cy="274" rx="26" ry="22" fill="#fff4e6" stroke="${ink}" stroke-width="5"/>`);
    p.shape(ell(200, 172, 12), ["#ffd84a", "#f2b632"], { s: 3, w: 5 });
    feet(p, 200, 346, 44, ["#ffb066", "#f2862e"]);
    face(p, 200, 210, { gap: 40, size: 0.9 });
    return p.svg();
  },
  /** じしゃく */
  jishakku() {
    const ink = "#5a2430", p = pen(ink);
    p.shape(`M96 340V190C96 110 150 66 200 66C250 66 304 110 304 190V340H236V196C236 168 222 150 200 150C178 150 164 168 164 196V340Z`, ["#ff7a7a", "#e0454f"]);
    p.shape(rect(96, 292, 68, 52, 6), ["#eef2f7", "#b3bdcb"]);
    p.shape(rect(236, 292, 68, 52, 6), ["#eef2f7", "#b3bdcb"]);
    p.raw(`<g fill="none" stroke="#ffcf3a" stroke-width="8" stroke-linecap="round"><path d="M70 350Q56 336 70 322"/><path d="M330 350Q344 336 330 322"/></g>`);
    face(p, 200, 104, { gap: 40, size: 0.85 });
    return p.svg();
  },
  /** 本 */
  hondoku() {
    const ink = "#3a2f5a", p = pen(ink);
    feet(p, 200, 354, 52, ["#b9a6ff", "#8b72e6"]);
    p.shape(rect(92, 90, 216, 258, 16), ["#b9a6ff", "#8b72e6"]);
    p.shape(rect(116, 108, 192, 222, 6), ["#fffdf5", "#ece6d4"], { w: 5 });
    p.shape(rect(92, 90, 36, 258, 12), ["#9d86f6", "#7258d6"]);
    p.line("M150 250H280M150 270H260M150 290H274", 5, ink, { op: 0.3 });
    p.shape(`M262 90V150L276 138L290 150V90Z`, ["#ff7a9a", "#e2507a"], { w: 5 });
    arms(p, 200, 240, 120, ["#b9a6ff", "#8b72e6"], 45);
    face(p, 214, 182, { gap: 40 });
    return p.svg();
  },
  /** うえきばち */
  hachiuemon() {
    const ink = "#6a3a22", p = pen(ink);
    p.shape(`M200 120C196 92 176 70 146 68C140 92 160 118 200 120Z`, ["#9be36b", "#62b649"], { w: 5 });
    p.shape(`M200 120C204 88 230 66 262 66C266 94 240 118 200 120Z`, ["#9be36b", "#62b649"], { w: 5 });
    p.line("M200 150V118", 8, "#62b649");
    feet(p, 200, 354, 44, ["#e9875a", "#c9643a"]);
    p.shape(`M110 190H290L268 346H132Z`, ["#e9875a", "#c9643a"]);
    p.shape(rect(96, 150, 208, 48, 14), ["#f39a6a", "#d97446"]);
    p.raw(`<ellipse cx="200" cy="158" rx="92" ry="10" fill="#7a4a2a"/>`);
    face(p, 200, 248, { gap: 44 });
    return p.svg();
  },

  // ---- てつ ----
  /** ボルトとナット */
  boruton() {
    const ink = "#3f4856", M = ["#e3e8ef", "#aab4c3"], D = ["#c8d0dc", "#8e99ab"], p = pen(ink);
    feet(p, 200, 354, 36, D);
    p.shape(rect(164, 220, 72, 124, 14), D);
    for (let y = 236; y < 336; y += 22) p.line(`M168 ${y}L232 ${y + 10}`, 6, ink, { op: 0.5 });
    p.shape(poly([108, 276], [134, 232], [266, 232], [292, 276], [266, 320], [134, 320]), ["#ffd36b", "#e8ae3a"]);
    p.raw(`<ellipse cx="200" cy="276" rx="38" ry="22" fill="#8e99ab" stroke="${ink}" stroke-width="5"/>`);
    p.shape(poly([90, 160], [124, 92], [276, 92], [310, 160], [276, 220], [124, 220]), M);
    p.line("M124 92L150 160L124 220M276 92L250 160L276 220", 4, ink, { op: 0.3 });
    face(p, 200, 150, { gap: 46 });
    return p.svg();
  },
  /** はぐるま */
  gearon() {
    const ink = "#3f4856", p = pen(ink);
    const teeth = Array.from({ length: 10 }, (_, i) => { const a = (i / 10) * Math.PI * 2, b = a + 0.2, c = a + 0.42, d = a + 0.62; const r1 = 128, r2 = 160;
      return `${i ? "L" : "M"}${200 + r1 * Math.cos(a)} ${190 + r1 * Math.sin(a)}L${200 + r2 * Math.cos(b)} ${190 + r2 * Math.sin(b)}L${200 + r2 * Math.cos(c)} ${190 + r2 * Math.sin(c)}L${200 + r1 * Math.cos(d)} ${190 + r1 * Math.sin(d)}`; }).join("") + "Z";
    feet(p, 200, 356, 52, ["#c8d0dc", "#8e99ab"]);
    p.shape(teeth, ["#ffd36b", "#e0a52e"]);
    p.raw(`<circle cx="200" cy="190" r="96" fill="none" stroke="${ink}" stroke-width="4" opacity=".3"/>`);
    p.shape(ell(320, 74, 34), ["#e3e8ef", "#aab4c3"], { s: 4 });
    p.raw(`<circle cx="320" cy="74" r="12" fill="#fff" stroke="${ink}" stroke-width="5"/>`);
    face(p, 200, 182, { gap: 48 });
    return p.svg();
  },
  /** クリップ */
  kuripin() {
    const ink = "#2f5d86", p = pen(ink);
    feet(p, 200, 354, 34, ["#bfe2ff", "#7fb8e6"]);
    const d = "M156 330V120C156 76 244 76 244 120V300C244 330 196 330 196 300V140";
    p.line(d, 34, ink); p.line(d, 22, "#9fd2ff"); p.line(d, 8, "#e6f4ff", { op: 0.9 });
    p.shape(rect(120, 150, 160, 120, 40), ["#bfe2ff", "#7fb8e6"]);
    arms(p, 200, 230, 96, ["#bfe2ff", "#7fb8e6"], 40);
    face(p, 200, 200, { gap: 40, size: 0.95 });
    return p.svg();
  },
  /** ホチキス */
  hochikkisu() {
    const ink = "#3a2a4a", p = pen(ink);
    feet(p, 200, 354, 70, ["#5c5f6a", "#3c3f48"]);
    p.shape(rect(64, 290, 272, 52, 20), ["#6c707c", "#454852"]);
    p.shape(`M76 290C70 210 110 170 200 168C290 166 336 196 336 236V290Z`, ["#ff8fb3", "#e85d8c"]);
    p.raw(`<path d="M100 214C140 192 220 186 300 206" stroke="#fff" stroke-width="10" stroke-linecap="round" opacity=".7" fill="none"/>`);
    p.shape(rect(286, 272, 50, 22, 8), ["#e3e8ef", "#aab4c3"], { w: 5 });
    face(p, 196, 240, { gap: 46 });
    return p.svg();
  },
  /** スプーン */
  supuunya() {
    const ink = "#4a5361", p = pen(ink);
    p.shape(rect(186, 226, 28, 118, 14), ["#e3e8ef", "#aab4c3"]);
    feet(p, 200, 354, 30, ["#e3e8ef", "#aab4c3"]);
    p.shape(ell(200, 150, 108, 124), ["#f2f5f9", "#bcc6d4"]);
    p.raw(`<ellipse cx="166" cy="100" rx="22" ry="34" fill="#fff" opacity=".9" transform="rotate(-20 166 100)"/>`);
    arms(p, 200, 250, 46, ["#e3e8ef", "#aab4c3"], 30, 16);
    face(p, 200, 160, { gap: 44 });
    return p.svg();
  },
  /** フォーク */
  fookun() {
    const ink = "#4a5361", M = ["#f2f5f9", "#bcc6d4"], p = pen(ink);
    for (const x of [126, 172, 218, 264]) p.shape(rect(x, 44, 22, 110, 11), M, { w: 6 });
    p.shape(`M116 140H294V200C294 264 248 286 200 286C152 286 116 264 116 200Z`, M);
    p.shape(rect(186, 280, 28, 64, 12), M);
    feet(p, 200, 354, 30, M);
    face(p, 205, 204, { gap: 42 });
    return p.svg();
  },
  /** なべ */
  nabezou() {
    const ink = "#3f4856", p = pen(ink);
    feet(p, 200, 354, 70, ["#c8d0dc", "#8e99ab"]);
    p.shape(rect(30, 178, 66, 26, 12), ["#5c5f6a", "#3c3f48"]); p.shape(rect(304, 178, 66, 26, 12), ["#5c5f6a", "#3c3f48"]);
    p.shape(`M84 170H316V300C316 336 290 346 200 346C110 346 84 336 84 300Z`, ["#e3e8ef", "#aab4c3"]);
    p.shape(`M70 170C70 116 330 116 330 170Z`, ["#9fd2ff", "#5ea9e0"]);
    p.shape(ell(200, 108, 22, 14), ["#5c5f6a", "#3c3f48"], { s: 3 });
    p.raw(`<g fill="none" stroke="#fff" stroke-width="9" stroke-linecap="round" opacity=".9"><path d="M150 74Q138 58 150 42"/><path d="M250 74Q238 58 250 42"/></g>`);
    face(p, 200, 238, { gap: 56 });
    return p.svg();
  },
  /** かぎ */
  kagikko() {
    const ink = "#7a5a12", M = ["#ffe08a", "#e9b638"], p = pen(ink);
    p.shape(`M176 236H224V300H252V322H224V340H252V356H176Z`, M);
    p.shape(ell(200, 150, 104, 98), M);
    p.raw(`<circle cx="200" cy="82" r="18" fill="#fff" stroke="${ink}" stroke-width="6"/>`);
    arms(p, 200, 196, 110, M, 40);
    face(p, 200, 160, { gap: 44 });
    return p.svg();
  },
  // ---- でんき ----
  /** でんち */
  denchii() {
    const ink = "#3a3a3a", p = pen(ink);
    feet(p, 200, 354, 36, ["#5c5f6a", "#3c3f48"]);
    p.shape(rect(180, 52, 40, 30, 8), ["#e3e8ef", "#aab4c3"], { w: 6 });
    p.shape(rect(130, 76, 140, 270, 26), ["#5c5f6a", "#33363f"]);
    p.shape(rect(130, 76, 140, 120, 26), ["#ffcf3a", "#eaa61a"]);
    p.raw(`<path d="M130 180H270V196H130Z" fill="#ffcf3a"/><path d="M130 196H270" stroke="${ink}" stroke-width="6"/>`);
    p.raw(`<g stroke="#fff" stroke-width="9" stroke-linecap="round"><path d="M200 108V140M184 124H216"/><path d="M184 318H216"/></g>`);
    arms(p, 200, 250, 82, ["#5c5f6a", "#3c3f48"], 40);
    face(p, 200, 236, { gap: 34, size: 0.9, eye: "#fff", cheek: "#ff9aa8" });
    return p.svg();
  },
  /** じゅうでんき */
  juudenta() {
    const ink = "#2f3540", p = pen(ink);
    p.line("M300 220Q360 230 350 300Q340 356 280 350", 12, ink);
    feet(p, 190, 354, 56, ["#e9edf2", "#b9c2ce"]);
    p.shape(rect(80, 110, 220, 236, 30), ["#f4f6f9", "#c9d0da"]);
    p.shape(rect(118, 66, 22, 50, 6), ["#e3e8ef", "#aab4c3"], { w: 5 }); p.shape(rect(240, 66, 22, 50, 6), ["#e3e8ef", "#aab4c3"], { w: 5 });
    p.shape(rect(120, 262, 140, 40, 18), ["#c9f7c0", "#7fd96b"], { w: 5 });
    p.raw(`<path d="M196 268L182 284H200L192 298L214 278H196L204 268Z" fill="#2f8a3a"/>`);
    face(p, 190, 196, { gap: 50 });
    return p.svg();
  },
  /** かいちゅうでんとう */
  pikatou() {
    const ink = "#3a2a1a", p = pen(ink);
    p.raw(`<path d="M120 112L20 60V230L120 182Z" fill="#fff6b8" opacity=".9"/>`);
    feet(p, 280, 196, 50, ["#ff9a6b", "#e8704a"]);
    p.shape(`M108 98H170L190 120V176L170 198H108Z`, ["#e3e8ef", "#aab4c3"]);
    p.raw(`<ellipse cx="110" cy="148" rx="14" ry="48" fill="#fff6b8" stroke="${ink}" stroke-width="6"/>`);
    p.shape(rect(184, 112, 186, 74, 30), ["#ff9a6b", "#e8704a"]);
    p.shape(rect(240, 100, 34, 18, 6), ["#5c5f6a", "#3c3f48"], { w: 5 });
    face(p, 286, 150, { gap: 34, size: 0.85 });
    return p.svg();
  },
  /** リモコン */
  pochipochi() {
    const ink = "#2b2e36", p = pen(ink);
    feet(p, 200, 356, 40, ["#5c5f6a", "#3c3f48"]);
    p.shape(rect(132, 48, 136, 302, 46), ["#6c707c", "#3c3f48"]);
    p.raw(`<circle cx="200" cy="86" r="14" fill="#ff5f5f" stroke="${ink}" stroke-width="5"/>`);
    p.raw([[170, 236], [200, 236], [230, 236], [170, 270], [200, 270], [230, 270], [170, 304], [200, 304], [230, 304]].map(([x, y], i) => `<rect x="${x - 11}" y="${y - 9}" width="22" height="18" rx="6" fill="${["#8fd3ff", "#ffd36b", "#9be36b"][i % 3]}" stroke="${ink}" stroke-width="3"/>`).join(""));
    arms(p, 200, 200, 80, ["#6c707c", "#3c3f48"], 35);
    face(p, 200, 150, { gap: 34, size: 0.85, eye: "#fff", cheek: "#ff9aa8" });
    return p.svg();
  },
  /** でんたく */
  dentakun() {
    const ink = "#2b2e36", p = pen(ink);
    feet(p, 200, 356, 52, ["#7cc4ff", "#4a9de6"]);
    p.shape(rect(96, 60, 208, 290, 26), ["#7cc4ff", "#4a9de6"]);
    p.shape(rect(118, 82, 164, 86, 12), ["#e9f7d9", "#c5e3a8"], { w: 5 });
    p.raw(Array.from({ length: 12 }, (_, i) => { const x = 136 + (i % 4) * 43, y = 196 + Math.floor(i / 4) * 44; return `<rect x="${x - 15}" y="${y - 13}" width="30" height="26" rx="8" fill="${i === 11 ? "#ff8a8a" : "#fff"}" stroke="${ink}" stroke-width="3"/>`; }).join(""));
    face(p, 200, 116, { gap: 40, size: 0.8 });
    return p.svg();
  },
  /** テレビ */
  uturun() {
    const ink = "#2b2e36", p = pen(ink);
    p.line("M170 70L140 30M230 70L262 30", 7);
    p.raw(`<circle cx="140" cy="30" r="9" fill="#ffd84a" stroke="${ink}" stroke-width="5"/><circle cx="262" cy="30" r="9" fill="#ffd84a" stroke="${ink}" stroke-width="5"/>`);
    feet(p, 200, 352, 80, ["#ffb066", "#f2862e"]);
    p.shape(rect(56, 72, 288, 262, 40), ["#ffb066", "#f2862e"]);
    p.shape(rect(84, 100, 196, 206, 28), ["#d9f3ff", "#9fd2ee"], { w: 6 });
    p.raw(`<circle cx="312" cy="140" r="12" fill="#fff" stroke="${ink}" stroke-width="5"/><circle cx="312" cy="190" r="12" fill="#fff" stroke="${ink}" stroke-width="5"/>`);
    face(p, 182, 194, { gap: 46 });
    return p.svg();
  },
  /** スタンドライト */
  ranpun() {
    const ink = "#3a3a3a", p = pen(ink);
    p.raw(`<path d="M160 210L80 330H260L210 210Z" fill="#fff6b8" opacity=".6"/>`);
    p.shape(rect(118, 330, 164, 26, 12), ["#9be36b", "#62b649"]);
    p.line("M200 336L250 250L190 160", 18, ink); p.line("M200 336L250 250L190 160", 8, "#9be36b");
    p.shape(`M100 210C100 120 170 92 230 112L260 200C210 214 150 222 100 210Z`, ["#9be36b", "#62b649"]);
    p.raw(`<ellipse cx="180" cy="214" rx="30" ry="12" fill="#fff6b8" stroke="${ink}" stroke-width="5"/>`);
    face(p, 182, 156, { gap: 34, size: 0.8 });
    return p.svg();
  },
  // ---- ほのお ----
  /** マッチ */
  shubotto() {
    const ink = "#6a3a12", p = pen(ink);
    p.shape(`M200 40C226 70 250 92 240 130C234 154 166 154 160 130C150 92 176 70 200 40Z`, ["#ffcf3a", "#ff8a26"], { w: 6 });
    p.shape(rect(176, 210, 48, 136, 12), ["#ffe2a8", "#efbf6a"]);
    feet(p, 200, 356, 30, ["#ffe2a8", "#efbf6a"]);
    p.shape(ell(200, 180, 74, 66), ["#ff6b5a", "#d9433a"]);
    arms(p, 200, 260, 44, ["#ffe2a8", "#efbf6a"], 35, 16);
    face(p, 200, 182, { gap: 34, size: 0.85 });
    return p.svg();
  },
  /** ろうそく */
  rousokku() {
    const ink = "#6a3a3a", p = pen(ink);
    p.shape(`M200 30C222 56 236 80 226 106C220 122 180 122 174 106C164 80 178 56 200 30Z`, ["#ffcf3a", "#ff8a26"], { w: 6 });
    p.line("M200 128V112", 6);
    feet(p, 200, 354, 52, ["#ff9fbd", "#f37a9f"]);
    p.shape(`M120 132H280V344H120Z`, ["#fff1f5", "#f5c9d6"]);
    p.raw(`<path d="M120 132H280V154C268 170 262 154 250 172C238 188 230 160 214 168C202 176 190 158 176 168C160 180 152 156 134 170C126 176 122 168 120 162Z" fill="#fff" stroke="${ink}" stroke-width="5" stroke-linejoin="round"/>`);
    arms(p, 200, 248, 96, ["#fff1f5", "#f5c9d6"], 40);
    face(p, 200, 226, { gap: 40 });
    return p.svg();
  },
  /** ランタン */
  rantanta() {
    const ink = "#3a2a1a", p = pen(ink);
    p.line("M150 70C150 20 250 20 250 70", 12, ink);
    p.shape(rect(118, 60, 164, 40, 14), ["#5c5f6a", "#3c3f48"]);
    p.shape(rect(132, 96, 136, 200, 20), ["#fff1b8", "#ffd060"]);
    p.raw(`<path d="M200 150C214 168 222 182 214 200C208 212 192 212 186 200C178 182 186 168 200 150Z" fill="#ff8a26" opacity=".85"/>`);
    p.line("M132 196H268", 4, ink, { op: 0.4 });
    p.shape(rect(110, 290, 180, 42, 14), ["#5c5f6a", "#3c3f48"]);
    feet(p, 200, 350, 52, ["#5c5f6a", "#3c3f48"]);
    face(p, 200, 238, { gap: 38, size: 0.85 });
    return p.svg();
  },
  /** トースター */
  panpon() {
    const ink = "#3f4856", p = pen(ink);
    p.shape(rect(132, 64, 64, 90, 18), ["#ffd99a", "#e8aa52"], { w: 6 }); p.shape(rect(206, 52, 64, 100, 18), ["#ffd99a", "#e8aa52"], { w: 6 });
    feet(p, 200, 356, 72, ["#c8d0dc", "#8e99ab"]);
    p.shape(rect(82, 128, 236, 218, 44), ["#e3e8ef", "#aab4c3"]);
    p.raw(`<rect x="120" y="134" width="70" height="14" rx="7" fill="#3c3f48"/><rect x="210" y="134" width="70" height="14" rx="7" fill="#3c3f48"/>`);
    p.shape(rect(308, 220, 34, 22, 8), ["#ff8a8a", "#e05a5a"], { w: 5 });
    face(p, 200, 238, { gap: 52 });
    return p.svg();
  },
  /** フライパン */
  juwapan() {
    const ink = "#2b2e36", p = pen(ink);
    p.shape(rect(290, 186, 104, 28, 14), ["#a5714a", "#7a4f30"]);
    feet(p, 176, 340, 60, ["#5c5f6a", "#3c3f48"]);
    p.shape(ell(176, 200, 150, 132), ["#6c707c", "#3c3f48"]);
    p.shape(ell(176, 196, 124, 106), ["#4a4d57", "#2f3138"], { s: 4, w: 4 });
    p.raw(`<ellipse cx="236" cy="134" rx="40" ry="30" fill="#fff"/><circle cx="236" cy="134" r="18" fill="#ffc83a"/>`);
    face(p, 160, 214, { gap: 44, eye: "#fff", cheek: "#ff9aa8" });
    return p.svg();
  },
  /** カイロ */
  pokaro() {
    const ink = "#6a3a3a", p = pen(ink);
    p.raw(`<g fill="none" stroke="#ff9a6b" stroke-width="10" stroke-linecap="round" opacity=".8"><path d="M150 70Q138 54 150 38"/><path d="M200 60Q188 44 200 28"/><path d="M250 70Q238 54 250 38"/></g>`);
    feet(p, 200, 354, 56, ["#ffcfb8", "#f2a07a"]);
    p.shape(rect(90, 92, 220, 254, 46), ["#fff3ea", "#f5d2bd"]);
    p.raw(`<path d="M120 300H280" stroke="#ff8a6b" stroke-width="10" stroke-linecap="round"/><path d="M200 120C220 140 230 156 222 172C216 184 184 184 178 172C170 156 180 140 200 120Z" fill="#ff8a6b" opacity=".8"/>`);
    arms(p, 200, 240, 116, ["#fff3ea", "#f5d2bd"], 40);
    face(p, 200, 220, { gap: 46 });
    return p.svg();
  },
  /** こたつ */
  kotatsun() {
    const ink = "#6a3a22", p = pen(ink);
    p.raw(`<circle cx="200" cy="70" r="30" fill="#ffa63a" stroke="${ink}" stroke-width="6"/><path d="M200 40C196 32 204 26 210 30" stroke="#4fae3e" stroke-width="6" fill="none" stroke-linecap="round"/>`);
    p.shape(rect(64, 104, 272, 36, 10), ["#e0a46a", "#b8783e"]);
    p.shape(`M80 140H320C340 220 346 300 330 340H70C54 300 60 220 80 140Z`, ["#ff8fa6", "#e8637e"]);
    p.raw(`<g stroke="#fff" stroke-width="8" opacity=".6"><path d="M96 180H304"/><path d="M90 300H310"/></g>`);
    feet(p, 200, 352, 90, ["#e0a46a", "#b8783e"]);
    face(p, 200, 230, { gap: 50 });
    return p.svg();
  },

  // ---- みず ----
  /** 長ぐつ */
  nagagutsu() {
    const ink = "#7a5a12", M = ["#ffe066", "#f0b52a"], p = pen(ink);
    p.shape(`M110 60H250V250C250 260 256 266 266 268L318 280C340 286 346 300 346 314V350H110Z`, M);
    p.shape(rect(100, 50, 160, 34, 14), ["#fff1a8", "#f0cf5a"]);
    p.line("M110 326H346", 6, ink, { op: 0.4 });
    p.raw(`<path d="M60 250C64 240 70 234 70 228C70 234 76 240 80 250C80 260 60 260 60 250Z" fill="#7fd0ff"/>`);
    face(p, 180, 170, { gap: 40 });
    return p.svg();
  },
  /** じょうろ */
  jouron() {
    const ink = "#2a6a4a", M = ["#8fe3b8", "#4fbf8a"], p = pen(ink);
    p.shape(`M280 220L350 120L372 136L304 250Z`, M);
    p.shape(rect(338, 98, 50, 34, 10), M, { w: 5, t: "rotate(-35 362 115)" });
    p.raw(`<g fill="#7fd0ff"><circle cx="372" cy="160" r="6"/><circle cx="384" cy="184" r="6"/><circle cx="364" cy="196" r="5"/></g>`);
    p.line("M110 170C60 170 60 280 110 280", 18, ink); p.line("M110 170C60 170 60 280 110 280", 8, "#8fe3b8");
    feet(p, 196, 352, 62, M);
    p.shape(rect(100, 130, 196, 214, 38), M);
    face(p, 198, 232, { gap: 46 });
    return p.svg();
  },
  /** コップ */
  koppun() {
    const ink = "#2f6a8f", p = pen(ink);
    feet(p, 200, 354, 46, ["#dff6ff", "#a8dcf2"]);
    p.shape(`M110 90H290L272 344H128Z`, ["#f2fbff", "#c6e9f7"]);
    const id = "kp"; p.raw(`<defs><clipPath id="${id}"><path d="M110 90H290L272 344H128Z"/></clipPath></defs><g clip-path="url(#${id})"><path d="M100 220Q150 206 200 220T300 220V350H100Z" fill="#7fd0ff" opacity=".7"/></g>`);
    p.raw(`<path d="M126 110L140 320" stroke="#fff" stroke-width="10" stroke-linecap="round" opacity=".9"/>`);
    face(p, 200, 168, { gap: 44 });
    return p.svg();
  },
  /** 水とう */
  mizuton() {
    const ink = "#2a4a7a", p = pen(ink);
    p.line("M130 130C60 160 60 300 130 330", 10, "#5a7ab8");
    feet(p, 200, 354, 44, ["#5a8ef0", "#2f66c8"]);
    p.shape(rect(128, 92, 144, 256, 40), ["#6aa0ff", "#3a72d8"]);
    p.shape(rect(140, 46, 120, 60, 18), ["#ffffff", "#d6dce5"]);
    p.raw(`<path d="M150 260H250" stroke="#fff" stroke-width="10" stroke-linecap="round" opacity=".6"/>`);
    face(p, 200, 186, { gap: 38, eye: "#1a2a4a", cheek: "#ffb0c0" });
    return p.svg();
  },
  /** せっけん */
  awawan() {
    const ink = "#2f6a8f", p = pen(ink);
    p.raw([[104, 110, 26], [150, 80, 18], [290, 96, 22], [320, 140, 14], [250, 60, 12]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#e8f7ff" stroke="#7fc6ea" stroke-width="4"/><circle cx="${x - r / 3}" cy="${y - r / 3}" r="${r / 4}" fill="#fff"/>`).join(""));
    feet(p, 200, 352, 60, ["#ffd6e8", "#f2a6c6"]);
    p.shape(rect(80, 170, 240, 172, 70), ["#ffe6f1", "#f7b8d3"]);
    p.raw(`<ellipse cx="200" cy="200" rx="80" ry="14" fill="#fff" opacity=".8"/>`);
    face(p, 200, 256, { gap: 52 });
    return p.svg();
  },
  /** じゃぐち */
  jagucchi() {
    const ink = "#3f4856", M = ["#e3e8ef", "#aab4c3"], p = pen(ink);
    p.shape(rect(40, 150, 90, 60, 12), M);
    p.shape(`M110 140H270C310 140 320 170 320 200V260H270V210H110Z`, M);
    p.shape(rect(180, 92, 40, 54, 8), M, { w: 6 });
    p.shape(rect(140, 72, 120, 28, 12), ["#ff8a8a", "#e05a5a"]);
    p.raw(`<path d="M284 270C290 290 300 300 296 318C292 332 272 332 268 318C264 300 278 290 284 270Z" fill="#7fd0ff" stroke="#3e9fe6" stroke-width="4"/>`);
    feet(p, 190, 236, 50, M);
    face(p, 200, 168, { gap: 40, size: 0.85 });
    return p.svg();
  },
  /** バケツ */
  bakettsu() {
    const ink = "#2a4a7a", p = pen(ink);
    p.line("M96 140C96 40 304 40 304 140", 10, ink);
    feet(p, 200, 352, 60, ["#6aa0ff", "#3a72d8"]);
    p.shape(`M84 140H316L292 344H108Z`, ["#6aa0ff", "#3a72d8"]);
    p.shape(ell(200, 140, 116, 22), ["#9fd2ff", "#7fc0f0"], { s: 3 });
    p.line("M96 200H304", 6, ink, { op: 0.3 });
    face(p, 200, 250, { gap: 50, eye: "#1a2a4a", cheek: "#ffb0c0" });
    return p.svg();
  },
  /** はブラシ */
  haburasshu() {
    const ink = "#2a6a8a", p = pen(ink);
    p.raw(Array.from({ length: 6 }, (_, i) => `<rect x="${130 + i * 24}" y="34" width="14" height="70" rx="7" fill="${i % 2 ? "#ffffff" : "#bfe8ff"}" stroke="${ink}" stroke-width="4"/>`).join(""));
    p.shape(rect(116, 96, 168, 40, 14), ["#8fe0ff", "#4ab8e6"]);
    p.shape(rect(160, 130, 80, 216, 34), ["#8fe0ff", "#4ab8e6"]);
    feet(p, 200, 356, 32, ["#8fe0ff", "#4ab8e6"]);
    arms(p, 200, 250, 58, ["#8fe0ff", "#4ab8e6"], 35, 16);
    face(p, 200, 200, { gap: 24, size: 0.8 });
    return p.svg();
  },
  // ---- くさ ----
  /** 色えんぴつ */
  karapen() {
    const ink = "#4a3a22", p = pen(ink);
    const pencil = (x, col, h) => {
      p.shape(rect(x, 120 - h, 60, 200 + h, 6), col, { w: 5 });
      p.shape(poly([x, 120 - h], [x + 60, 120 - h], [x + 30, 70 - h]), ["#ffe7c2", "#f2c98d"], { w: 5 });
      p.shape(poly([x + 20, 86 - h], [x + 40, 86 - h], [x + 30, 70 - h]), col, { s: 2, w: 4 });
    };
    pencil(90, ["#ff8a8a", "#e05a5a"], 10); pencil(250, ["#7cc4ff", "#4a9de6"], 10);
    pencil(170, ["#9be36b", "#62b649"], 30);
    feet(p, 200, 352, 64, ["#9be36b", "#62b649"]);
    p.shape(rect(76, 222, 248, 120, 24), ["#fff3c4", "#f2d98a"]);
    face(p, 200, 268, { gap: 50 });
    return p.svg();
  },
  /** どんぐり */
  dongurin() {
    const ink = "#5a3a1a", p = pen(ink);
    feet(p, 200, 354, 40, ["#c9864a", "#9a5f2e"]);
    p.shape(`M200 120C290 120 302 210 290 260C276 320 236 346 200 346C164 346 124 320 110 260C98 210 110 120 200 120Z`, ["#d99a5a", "#a8692e"]);
    p.shape(`M96 160C96 90 304 90 304 160C276 176 124 176 96 160Z`, ["#9a7a4a", "#6e5230"]);
    p.raw(`<g stroke="${ink}" stroke-width="3" opacity=".4"><path d="M120 130L280 150M120 150L280 130"/></g>`);
    p.line("M200 96V64", 10);
    face(p, 200, 236, { gap: 44 });
    return p.svg();
  },
  /** まつぼっくり */
  matsubokkuru() {
    const ink = "#5a3a1a", p = pen(ink);
    feet(p, 200, 354, 44, ["#c9864a", "#9a5f2e"]);
    const body = `M200 60C270 60 300 150 296 220C292 300 250 344 200 344C150 344 108 300 104 220C100 150 130 60 200 60Z`;
    p.shape(body, ["#d99a5a", "#a8692e"]);
    // かさのもよう（体の中だけ）
    p.raw(`<defs><clipPath id="mb"><path d="${body}"/></clipPath></defs><g clip-path="url(#mb)" fill="none" stroke="${ink}" stroke-width="5" opacity=".45">${Array.from({ length: 7 }, (_, r) => Array.from({ length: 6 }, (_, c) => { const x = 90 + c * 46 + (r % 2) * 23, y = 96 + r * 40; return `<path d="M${x - 22} ${y}Q${x} ${y + 26} ${x + 22} ${y}"/>`; }).join("")).join("")}</g>`);
    p.raw(`<path d="${body}" fill="none" stroke="${ink}" stroke-width="7"/>`);
    p.shape(ell(200, 214, 66, 50), ["#f2c08a", "#d99a5a"], { s: 4, w: 5 });
    face(p, 200, 208, { gap: 30, size: 0.85 });
    return p.svg();
  },
  /** はっぱ */
  happappa() {
    const ink = "#2e6a22", p = pen(ink);
    p.line("M200 340V300", 10, ink); p.line("M200 340V300", 4, "#9be36b");
    p.shape(`M200 310C90 300 60 200 80 110C150 70 300 60 330 110C350 210 300 300 200 310Z`, ["#9be36b", "#5cb84a"]);
    p.line("M200 300V100", 6, ink, { op: 0.35 }); p.line("M200 220L130 160M200 180L270 120M200 260L270 210", 5, ink, { op: 0.3 });
    feet(p, 200, 352, 40, ["#9be36b", "#5cb84a"]);
    face(p, 200, 200, { gap: 50 });
    return p.svg();
  },
  /** あさがお */
  asagaon() {
    const ink = "#4a2a6a", p = pen(ink);
    p.line("M200 236V340", 12, "#4fae3e");
    p.shape(`M200 300C160 300 140 270 150 250C180 254 200 270 200 300Z`, ["#9be36b", "#5cb84a"], { w: 5 });
    p.shape(`M200 290C240 290 260 260 250 240C220 244 200 260 200 290Z`, ["#9be36b", "#5cb84a"], { w: 5 });
    feet(p, 200, 352, 36, ["#9be36b", "#5cb84a"]);
    const petals = Array.from({ length: 5 }, (_, i) => { const t = (i / 5) * Math.PI * 2 - Math.PI / 2; return ell(200 + 78 * Math.cos(t), 150 + 78 * Math.sin(t), 66); });
    for (const d of petals) p.shape(d, ["#b38bff", "#7d55e6"], { w: 6 });
    p.raw(petals.map(() => "").join(""));
    p.shape(ell(200, 150, 62), ["#ffffff", "#e9e0ff"], { s: 4, w: 5 });
    face(p, 200, 142, { gap: 28, size: 0.8 });
    return p.svg();
  },
  /** わりばし */
  waribasshi() {
    const ink = "#6a4a22", M = ["#ffe2b0", "#e8b870"], p = pen(ink);
    p.shape(`M150 40H196L190 346H160Z`, M); p.shape(`M204 40H250L240 346H210Z`, M);
    p.shape(rect(120, 120, 160, 120, 20), ["#ffffff", "#e3e8ef"]);
    p.raw(`<path d="M120 140H280" stroke="#ff8a8a" stroke-width="8"/>`);
    feet(p, 200, 356, 30, M);
    arms(p, 200, 196, 98, M, 40);
    face(p, 200, 186, { gap: 40, size: 0.9 });
    return p.svg();
  },
  /** つみき */
  tsumikid() {
    const ink = "#4a3a22", p = pen(ink);
    p.shape(poly([200, 40], [276, 130], [124, 130]), ["#ff8a8a", "#e05a5a"]);
    p.shape(rect(110, 130, 180, 110, 12), ["#ffd36b", "#e8ae3a"]);
    p.shape(rect(80, 240, 100, 100, 12), ["#7cc4ff", "#4a9de6"]); p.shape(rect(220, 240, 100, 100, 12), ["#9be36b", "#62b649"]);
    p.shape(rect(176, 260, 48, 80, 8), ["#ffffff", "#e3e8ef"]);
    feet(p, 200, 352, 90, ["#e0a46a", "#b8783e"]);
    face(p, 200, 182, { gap: 44 });
    return p.svg();
  },
  // ---- かぜ ----
  /** ふうせん */
  fuwasen() {
    const ink = "#2a6a5a", p = pen(ink);
    p.line("M200 270Q170 300 200 320Q230 340 200 370", 5, ink);
    p.shape(`M200 40C280 40 316 100 316 160C316 230 250 270 200 270C150 270 84 230 84 160C84 100 120 40 200 40Z`, ["#7fe6d4", "#3fc4ae"]);
    p.shape(poly([190, 268], [210, 268], [200, 284]), ["#3fc4ae", "#2fa08c"], { w: 5, s: 2 });
    p.raw(`<ellipse cx="146" cy="104" rx="20" ry="32" fill="#fff" opacity=".85" transform="rotate(-25 146 104)"/>`);
    face(p, 200, 160, { gap: 46 });
    return p.svg();
  },
  /** かざぐるま */
  kurukuruma() {
    const ink = "#2a4a5a", p = pen(ink);
    p.shape(rect(190, 200, 20, 150, 8), ["#e0a46a", "#b8783e"], { w: 5 });
    feet(p, 200, 356, 30, ["#e0a46a", "#b8783e"]);
    const cols = [["#ff8a8a", "#e05a5a"], ["#ffd36b", "#e8ae3a"], ["#7cc4ff", "#4a9de6"], ["#9be36b", "#62b649"]];
    for (let i = 0; i < 4; i++) p.shape(`M200 170L200 50C270 50 290 120 200 170Z`, cols[i], { t: `rotate(${i * 90} 200 170)`, w: 5 });
    p.shape(ell(200, 170, 52), ["#ffffff", "#e3e8ef"], { s: 4 });
    face(p, 200, 162, { gap: 22, size: 0.7 });
    return p.svg();
  },
  /** たこ */
  hiratako() {
    const ink = "#6a2a3a", p = pen(ink);
    p.line("M200 300Q160 330 190 350Q220 370 180 390", 6, ink);
    p.raw(`<g fill="#ff8a8a" stroke="${ink}" stroke-width="3"><path d="M186 330L170 320L174 340Z"/><path d="M196 362L212 352L210 372Z"/></g>`);
    p.shape(poly([200, 30], [330, 160], [200, 300], [70, 160]), ["#fff1d6", "#f2cf9a"]);
    p.line("M200 30V300M70 160H330", 5, ink, { op: 0.35 });
    p.raw(`<path d="M200 60L300 160L200 270L100 160Z" fill="#ff8a8a" opacity=".5"/>`);
    face(p, 200, 152, { gap: 40 });
    return p.svg();
  },
  /** うちわ */
  patawa() {
    const ink = "#2a5a6a", p = pen(ink);
    p.shape(rect(186, 250, 28, 104, 12), ["#e0a46a", "#b8783e"]);
    p.shape(`M200 260C110 260 70 200 70 140C70 80 120 40 200 40C280 40 330 80 330 140C330 200 290 260 200 260Z`, ["#bff3ea", "#7fdccc"]);
    p.line("M200 250L120 90M200 250L160 60M200 250L240 60M200 250L280 90M200 250V50", 4, ink, { op: 0.25 });
    p.raw(`<circle cx="270" cy="96" r="22" fill="#ff8a8a" opacity=".8"/>`);
    feet(p, 200, 358, 30, ["#e0a46a", "#b8783e"]);
    face(p, 200, 150, { gap: 46 });
    return p.svg();
  },
  /** リコーダー */
  piikooda() {
    const ink = "#5a3a1a", M = ["#fff1d6", "#ecc995"], p = pen(ink);
    p.raw(`<g fill="none" stroke="#7fe6d4" stroke-width="7" stroke-linecap="round"><path d="M276 60Q300 50 300 74"/><path d="M296 30Q330 20 330 50"/></g>`);
    p.shape(rect(170, 40, 60, 54, 18), M);
    p.shape(rect(176, 90, 48, 210, 10), M);
    p.shape(`M168 296H232L246 344H154Z`, M);
    p.raw([130, 158, 186, 214, 242].map((y) => `<circle cx="200" cy="${y}" r="7" fill="${ink}"/>`).join(""));
    feet(p, 200, 354, 36, M);
    arms(p, 200, 210, 44, M, 35, 16);
    face(p, 200, 60, { gap: 18, size: 0.55 });
    return p.svg();
  },
  /** しゃぼん玉 */
  shabonbo() {
    const ink = "#3a6a8a", p = pen(ink);
    p.raw([[80, 300, 30], [330, 90, 24], [320, 300, 18], [66, 110, 16]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#e8fbff" stroke="#9adcf0" stroke-width="4" opacity=".9"/>`).join(""));
    p.raw(`<defs><linearGradient id="sb" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#e2f7ff"/><stop offset=".5" stop-color="#f5e6ff"/><stop offset="1" stop-color="#d8fff0"/></linearGradient></defs><circle cx="200" cy="196" r="130" fill="url(#sb)" stroke="${ink}" stroke-width="6"/>`);
    p.raw(`<ellipse cx="146" cy="130" rx="26" ry="40" fill="#fff" opacity=".9" transform="rotate(-30 146 130)"/>`);
    face(p, 200, 196, { gap: 48 });
    return p.svg();
  },
  /** そうじき */
  zugogon() {
    const ink = "#3a2a5a", p = pen(ink);
    p.line("M290 180C340 180 340 100 300 70L230 40", 16, ink); p.line("M290 180C340 180 340 100 300 70L230 40", 6, "#b8a6ff");
    feet(p, 190, 344, 70, ["#5c5f6a", "#3c3f48"]);
    p.shape(rect(70, 150, 240, 190, 60), ["#b8a6ff", "#8a72e6"]);
    p.shape(rect(100, 260, 180, 40, 18), ["#e9e3ff", "#c9bcf5"], { w: 5 });
    p.shape(rect(200, 26, 60, 30, 10), ["#5c5f6a", "#3c3f48"], { w: 5 });
    face(p, 190, 210, { gap: 46 });
    return p.svg();
  },

  // ---- こおり ----
  /** れいぞうこ */
  hiezou() {
    const ink = "#2f5a7a", M = ["#f2fbff", "#c3e2f2"], p = pen(ink);
    feet(p, 200, 356, 52, M);
    p.shape(rect(104, 40, 192, 310, 30), M);
    p.line("M104 140H296", 6, ink);
    p.shape(rect(260, 70, 14, 50, 7), ["#9fd2ff", "#5ea9e0"], { w: 4 }); p.shape(rect(260, 160, 14, 70, 7), ["#9fd2ff", "#5ea9e0"], { w: 4 });
    p.raw(`<g stroke="#fff" stroke-width="5" stroke-linecap="round"><path d="M150 70V104M134 87H166"/></g>`);
    face(p, 196, 230, { gap: 40 });
    return p.svg();
  },
  /** ソフトクリーム */
  peroriimu() {
    const ink = "#6a3a3a", p = pen(ink);
    p.shape(`M140 200H260L200 350Z`, ["#ffcf8a", "#e8a24a"]);
    p.line("M150 220L240 300M250 220L170 300M200 210L200 330", 4, ink, { op: 0.3 });
    p.shape(`M200 30C214 50 236 60 232 80C270 84 284 120 266 140C300 150 300 196 270 206H130C100 196 100 150 134 140C116 120 130 84 168 80C164 60 186 50 200 30Z`, ["#ffffff", "#ffd6e5"]);
    p.raw(`<path d="M140 164Q200 178 262 164M150 112Q200 124 252 112" stroke="#f5b8cf" stroke-width="6" fill="none" stroke-linecap="round"/>`);
    face(p, 200, 150, { gap: 36, size: 0.85 });
    return p.svg();
  },
  /** ゆきだるま */
  yukidarun() {
    const ink = "#2f5a7a", W = ["#ffffff", "#d8ecf7"], p = pen(ink);
    p.shape(ell(200, 278, 104, 80), W);
    p.shape(ell(200, 150, 82, 74), W);
    p.shape(`M118 110C118 56 282 56 282 110Z`, ["#ff8a8a", "#e05a5a"]);
    p.shape(rect(108, 104, 184, 18, 9), ["#ff8a8a", "#e05a5a"], { w: 5 });
    p.raw(`<path d="M120 216Q200 236 280 216" stroke="#7cc4ff" stroke-width="18" fill="none" stroke-linecap="round"/>`);
    p.raw(`<g fill="${ink}"><circle cx="200" cy="268" r="7"/><circle cx="200" cy="300" r="7"/></g>`);
    p.line("M104 260L48 220M296 260L352 220", 7, "#8a5a30");
    face(p, 200, 154, { gap: 34, size: 0.85 });
    return p.svg();
  },
  /** かき氷 */
  sharishan() {
    const ink = "#3a4a7a", p = pen(ink);
    feet(p, 200, 356, 46, ["#cfe6ff", "#9fc6ef"]);
    p.shape(`M80 230H320L290 344H110Z`, ["#e8f2ff", "#b8d2f2"]);
    p.raw(`<path d="M80 260H320" stroke="#7cc4ff" stroke-width="6"/>`);
    p.shape(`M90 232C80 120 150 70 200 70C250 70 320 120 310 232Z`, ["#ffffff", "#e6eef7"]);
    p.raw(`<path d="M118 140C150 90 250 90 282 140C276 190 260 226 250 232H150C140 226 124 190 118 140Z" fill="#ff8aa8" opacity=".75"/>`);
    p.raw(`<path d="M256 60L300 30" stroke="${ink}" stroke-width="10" stroke-linecap="round"/><rect x="290" y="18" width="34" height="22" rx="8" fill="#ffd36b" stroke="${ink}" stroke-width="5" transform="rotate(-35 307 29)"/>`);
    face(p, 200, 166, { gap: 42 });
    return p.svg();
  },
  /** てぶくろ */
  mitonnu() {
    const ink = "#7a2a3a", M = ["#ff9ab0", "#e6667f"], p = pen(ink);
    p.shape(`M78 180C58 150 70 110 100 118L140 170Z`, M);
    p.shape(`M130 300V120C130 70 290 70 290 120V300Z`, M);
    p.shape(rect(116, 290, 188, 60, 18), ["#ffffff", "#e3e8ef"]);
    p.raw(`<g stroke="#ff6f91" stroke-width="6" stroke-linecap="round" opacity=".6"><path d="M150 140H270M150 170H270"/></g>`);
    face(p, 210, 220, { gap: 40 });
    return p.svg();
  },
  /** マフラー */
  mafuran() {
    const ink = "#2a4a6a", M = ["#8fc6ff", "#4f92e0"], p = pen(ink);
    feet(p, 200, 354, 50, ["#fff3d6", "#f2d3a0"]);
    p.shape(ell(200, 210, 124, 132), ["#fff3d6", "#f2d3a0"]);
    p.shape(`M240 250L284 250L296 350L248 350Z`, M);
    p.raw(`<g stroke="${ink}" stroke-width="5" stroke-linecap="round"><path d="M256 350V370M272 350V370M288 350V370"/></g>`);
    p.shape(`M80 240C120 270 280 270 320 240L316 290C280 316 120 316 84 290Z`, M);
    p.raw(`<g stroke="#ffffff" stroke-width="8" opacity=".75"><path d="M130 280L130 300M180 286L180 306M230 286L230 306M280 280L280 300"/></g>`);
    face(p, 200, 170, { gap: 46 });
    return p.svg();
  },
  /** つらら */
  tsuraran() {
    const ink = "#2f6a8f", p = pen(ink);
    p.shape(rect(60, 40, 280, 40, 16), ["#ffffff", "#d8ecf7"]);
    p.shape(`M120 76L160 76L140 200Z`, ["#e8f8ff", "#a8dcf2"], { w: 5 }); p.shape(`M240 76L280 76L260 180Z`, ["#e8f8ff", "#a8dcf2"], { w: 5 });
    p.shape(`M128 76H272L200 350Z`, ["#eefbff", "#a8dcf2"]);
    p.raw(`<path d="M172 100L196 280" stroke="#fff" stroke-width="8" stroke-linecap="round" opacity=".9"/>`);
    face(p, 200, 150, { gap: 26, size: 0.75, eye: "#1f3c55", cheek: "#ff9fb8" });
    return p.svg();
  },
  // ---- つち ----
  /** スコップ */
  zakusuko() {
    const ink = "#3a3a3a", p = pen(ink);
    p.shape(rect(170, 30, 60, 40, 16), ["#ff8a8a", "#e05a5a"]);
    p.shape(rect(186, 60, 28, 120, 10), ["#e0a46a", "#b8783e"]);
    p.shape(`M120 170H280V250C280 320 236 350 200 350C164 350 120 320 120 250Z`, ["#e3e8ef", "#aab4c3"]);
    p.raw(`<path d="M164 326C176 306 224 306 236 326C226 340 174 340 164 326Z" fill="#a8693e"/>`);
    arms(p, 200, 230, 100, ["#e3e8ef", "#aab4c3"], 40);
    face(p, 200, 236, { gap: 40 });
    return p.svg();
  },
  /** 石 */
  koroishi() {
    const ink = "#4a4a52", p = pen(ink);
    feet(p, 200, 354, 64, ["#b8b8c2", "#8a8a96"]);
    p.shape(`M90 260C70 190 110 120 190 110C270 100 330 150 320 230C312 300 260 346 190 344C130 342 104 310 90 260Z`, ["#c9c9d2", "#9a9aa6"]);
    p.raw(`<g fill="#8a8a96" opacity=".6"><circle cx="270" cy="160" r="10"/><circle cx="130" cy="300" r="8"/><circle cx="290" cy="290" r="6"/></g>`);
    face(p, 200, 220, { gap: 46 });
    return p.svg();
  },
  /** れんが */
  rengan() {
    const ink = "#6a2a1a", M = ["#e9875a", "#c55a32"], p = pen(ink);
    feet(p, 200, 356, 80, M);
    p.shape(rect(60, 130, 280, 210, 16), M);
    p.raw(`<g stroke="#f7d8c4" stroke-width="8"><path d="M60 200H340M60 270H340M150 130V200M250 200V270M150 270V340"/></g>`);
    p.raw(`<rect x="60" y="130" width="280" height="210" rx="16" fill="none" stroke="${ink}" stroke-width="7"/>`);
    face(p, 200, 228, { gap: 48 });
    return p.svg();
  },
  /** ねんど */
  konekone() {
    const ink = "#3a5a2a", p = pen(ink);
    feet(p, 200, 354, 60, ["#b8e38a", "#86c058"]);
    p.shape(`M80 300C60 250 90 210 110 200C100 160 140 120 180 130C200 100 260 100 280 140C320 140 340 190 320 220C350 250 340 320 300 340H110C96 330 86 318 80 300Z`, ["#c9ef9b", "#8fcc5e"]);
    p.raw(`<path d="M130 290C170 280 230 300 270 286" stroke="#86c058" stroke-width="8" fill="none" stroke-linecap="round"/>`);
    face(p, 206, 224, { gap: 46 });
    return p.svg();
  },
  /** どろだんご */
  pikadango() {
    const ink = "#4a2a12", p = pen(ink);
    p.shape(rect(90, 300, 220, 40, 20), ["#e0a46a", "#b8783e"]);
    p.shape(ell(200, 200, 120), ["#b07a4a", "#7a4a26"]);
    p.raw(`<ellipse cx="150" cy="140" rx="34" ry="22" fill="#fff" opacity=".7" transform="rotate(-30 150 140)"/><circle cx="270" cy="120" r="8" fill="#fff" opacity=".8"/>`);
    face(p, 200, 210, { gap: 48, eye: "#2a160a" });
    return p.svg();
  },
  /** かびん */
  kabinnu() {
    const ink = "#2a3a6a", p = pen(ink);
    p.raw(`<g><path d="M180 120L150 50M220 120L260 50M200 120V40" stroke="#4fae3e" stroke-width="7" stroke-linecap="round"/><circle cx="150" cy="44" r="18" fill="#ff8aa8" stroke="${ink}" stroke-width="4"/><circle cx="262" cy="44" r="18" fill="#ffd36b" stroke="${ink}" stroke-width="4"/><circle cx="200" cy="32" r="18" fill="#fff" stroke="${ink}" stroke-width="4"/></g>`);
    feet(p, 200, 354, 46, ["#7c9cff", "#4a6ae0"]);
    p.shape(`M166 110H234V150C300 170 320 230 300 290C286 330 250 346 200 346C150 346 114 330 100 290C80 230 100 170 166 150Z`, ["#9cb4ff", "#5a78e6"]);
    p.raw(`<path d="M110 250Q200 280 290 250" stroke="#fff" stroke-width="8" fill="none" opacity=".6"/>`);
    face(p, 200, 216, { gap: 42 });
    return p.svg();
  },
  /** ちゃわん */
  chawawan() {
    const ink = "#3a3a5a", p = pen(ink);
    p.shape(`M88 150C100 110 300 110 312 150C306 126 94 126 88 150Z`, ["#ffffff", "#e9edf2"], { noline: true });
    p.shape(`M84 150C70 116 120 80 160 96C170 60 230 60 240 96C280 80 330 116 316 150Z`, ["#ffffff", "#eef1f5"]);
    p.shape(`M70 150H330C330 270 270 320 200 320C130 320 70 270 70 150Z`, ["#ffffff", "#dde3ec"]);
    p.raw(`<path d="M86 190Q200 220 314 190" stroke="#7c9cff" stroke-width="10" fill="none"/>`);
    p.shape(rect(150, 316, 100, 30, 10), ["#e9edf2", "#c4ccd8"]);
    face(p, 200, 242, { gap: 50 });
    return p.svg();
  },
  /** すなどけい */
  sunadokke() {
    const ink = "#5a3a1a", W = ["#e0a46a", "#b8783e"], p = pen(ink);
    p.shape(rect(96, 40, 208, 30, 12), W); p.shape(rect(96, 320, 208, 30, 12), W);
    p.shape(`M120 70H280C280 150 230 170 212 195C230 220 280 240 280 320H120C120 240 170 220 188 195C170 170 120 150 120 70Z`, ["#eefbff", "#cdeaf5"]);
    p.raw(`<path d="M150 260C170 240 230 240 250 260L268 316H132Z" fill="#ffd36b" stroke="${ink}" stroke-width="4"/><path d="M200 195V250" stroke="#ffd36b" stroke-width="5"/><path d="M150 100H250C246 130 230 140 214 150H186C170 140 154 130 150 100Z" fill="#ffd36b" opacity=".9"/>`);
    face(p, 200, 108, { gap: 30, size: 0.7 });
    return p.svg();
  },
  // ---- かみ ----
  /** じしょ */
  jishooru() {
    const ink = "#2a2a5a", p = pen(ink);
    feet(p, 200, 356, 60, ["#3a5ad8", "#2a3ea8"]);
    p.shape(rect(70, 70, 260, 280, 18), ["#4a6ae8", "#2a46b8"]);
    p.shape(rect(90, 86, 230, 248, 6), ["#fffdf5", "#ece6d4"], { w: 5 });
    p.shape(rect(70, 70, 48, 280, 14), ["#3a5ad8", "#2a3ea8"]);
    p.raw(`<g fill="#fff" stroke="${ink}" stroke-width="3">${[110, 150, 190, 230, 270].map((y, i) => `<rect x="318" y="${y}" width="22" height="26" rx="5" fill="${["#ff8a8a", "#ffd36b", "#9be36b", "#7cc4ff", "#c9a6ff"][i]}"/>`).join("")}</g>`);
    p.raw(`<text x="210" y="300" font-size="42" font-weight="800" text-anchor="middle" fill="#2a46b8" font-family="sans-serif">あ</text>`);
    face(p, 214, 186, { gap: 44 });
    return p.svg();
  },
  /** ノート */
  notottto() {
    const ink = "#3a3a5a", p = pen(ink);
    feet(p, 200, 356, 56, ["#7fd6a0", "#4fb87a"]);
    p.shape(rect(90, 60, 220, 290, 14), ["#9be8b8", "#5cc68a"]);
    p.shape(rect(116, 100, 168, 90, 8), ["#ffffff", "#e8eef2"], { w: 5 });
    p.line("M134 128H266M134 160H240", 4, ink, { op: 0.35 });
    p.raw(Array.from({ length: 8 }, (_, i) => `<circle cx="90" cy="${82 + i * 36}" r="8" fill="#fff" stroke="${ink}" stroke-width="4"/>`).join(""));
    face(p, 206, 262, { gap: 44 });
    return p.svg();
  },
  /** おりづる */
  oriduru() {
    const ink = "#7a2a4a", M = ["#ff9ab8", "#e8678f"], p = pen(ink);
    p.shape(poly([200, 170], [40, 110], [160, 230]), ["#ffc2d6", "#f28aab"]);
    p.shape(poly([200, 170], [360, 110], [240, 230]), ["#ffc2d6", "#f28aab"]);
    p.shape(poly([120, 250], [200, 160], [280, 250], [200, 300]), M);
    p.shape(poly([272, 236], [330, 120], [344, 126], [300, 250]), M, { w: 5 });
    p.shape(poly([128, 236], [80, 180], [100, 176], [150, 240]), M, { w: 5 });
    p.shape(poly([330, 120], [358, 132], [344, 126]), M, { w: 4 });
    feet(p, 200, 318, 30, M, 18);
    face(p, 200, 232, { gap: 30, size: 0.8 });
    return p.svg();
  },
  /** だんボール */
  hakorin() {
    const ink = "#6a4a22", M = ["#e8bf86", "#c99552"], p = pen(ink);
    p.shape(poly([80, 130], [40, 80], [170, 80], [200, 130]), ["#f2d2a0", "#d9a868"]);
    p.shape(poly([320, 130], [360, 80], [230, 80], [200, 130]), ["#f2d2a0", "#d9a868"]);
    feet(p, 200, 356, 74, M);
    p.shape(rect(80, 128, 240, 220, 10), M);
    p.raw(`<path d="M80 150H320" stroke="#c99552" stroke-width="8"/><rect x="170" y="128" width="60" height="70" fill="#f7e2c0" opacity=".9"/>`);
    face(p, 200, 254, { gap: 48 });
    return p.svg();
  },
  /** ふうとう */
  futoon() {
    const ink = "#7a3a3a", p = pen(ink);
    feet(p, 200, 330, 70, ["#ffe2b8", "#efbf7a"]);
    p.shape(rect(60, 110, 280, 210, 18), ["#fff3e0", "#f3d6ad"]);
    p.raw(`<path d="M64 116L200 220L336 116" fill="none" stroke="${ink}" stroke-width="6" stroke-linejoin="round"/>`);
    p.raw(`<path d="M200 214C194 202 176 200 176 214C176 226 200 240 200 240C200 240 224 226 224 214C224 200 206 202 200 214Z" fill="#ff6f91" stroke="${ink}" stroke-width="4"/>`);
    p.raw(`<rect x="278" y="128" width="40" height="46" rx="4" fill="#7cc4ff" stroke="${ink}" stroke-width="4"/>`);
    face(p, 200, 270, { gap: 64, size: 0.9 });
    return p.svg();
  },
  /** カレンダー */
  mekurin() {
    const ink = "#3a3a4a", p = pen(ink);
    feet(p, 200, 356, 60, ["#ff8a8a", "#e05a5a"]);
    p.shape(rect(80, 70, 240, 280, 18), ["#ffffff", "#e6eaf0"]);
    p.shape(rect(80, 70, 240, 70, 18), ["#ff8a8a", "#e05a5a"]);
    p.raw(`<g stroke="${ink}" stroke-width="7" stroke-linecap="round"><path d="M130 54V88M270 54V88"/></g>`);
    p.raw(`<text x="200" y="134" font-size="40" font-weight="800" text-anchor="middle" fill="#fff" font-family="sans-serif">12</text>`);
    p.raw(Array.from({ length: 14 }, (_, i) => `<rect x="${100 + (i % 7) * 30}" y="${290 + Math.floor(i / 7) * 26}" width="20" height="16" rx="4" fill="${i === 3 ? "#ffd36b" : "#e6eaf0"}"/>`).join(""));
    face(p, 200, 206, { gap: 46 });
    return p.svg();
  },
  /** ティッシュ */
  tisshun() {
    const ink = "#3a5a7a", p = pen(ink);
    p.shape(`M150 140C140 90 170 50 200 40C230 50 260 90 250 140Z`, ["#ffffff", "#e6eef5"], { w: 6 });
    feet(p, 200, 354, 74, ["#a8e0ff", "#6fbfe6"]);
    p.shape(rect(70, 130, 260, 210, 24), ["#bfe8ff", "#80c6ec"]);
    p.raw(`<ellipse cx="200" cy="146" rx="70" ry="12" fill="#fff" stroke="${ink}" stroke-width="4"/>`);
    p.raw(`<g fill="#ffffff" opacity=".8"><circle cx="110" cy="300" r="14"/><circle cx="300" cy="190" r="10"/></g>`);
    face(p, 200, 242, { gap: 50 });
    return p.svg();
  },
  /** しおり */
  shiorin() {
    const ink = "#4a2a6a", p = pen(ink);
    p.line("M200 50Q250 20 270 60Q250 90 214 70", 6, "#ff6f91");
    p.shape(`M140 64H260V340L200 300L140 340Z`, ["#e9dcff", "#bfa6f2"]);
    p.raw(`<circle cx="200" cy="78" r="10" fill="#fff" stroke="${ink}" stroke-width="5"/>`);
    p.raw(`<g fill="#ff9ab8">${[0, 72, 144, 216, 288].map((a) => `<circle cx="${200 + 14 * Math.cos((a * Math.PI) / 180)}" cy="${256 + 14 * Math.sin((a * Math.PI) / 180)}" r="10"/>`).join("")}</g><circle cx="200" cy="256" r="8" fill="#ffd36b"/>`);
    face(p, 200, 170, { gap: 30, size: 0.85 });
    return p.svg();
  },

  // ---- 100体目まで ----
  /** ストーブ */
  sutoobun() {
    const ink = "#6a2a1a", p = pen(ink);
    feet(p, 200, 356, 60, ["#5c5f6a", "#3c3f48"]);
    p.shape(rect(90, 70, 220, 280, 40), ["#ff8a6b", "#e05a3a"]);
    p.shape(rect(120, 200, 160, 110, 26), ["#5c5f6a", "#33363f"]);
    p.raw(`<path d="M200 214C220 236 232 256 222 278C216 292 184 292 178 278C168 256 180 236 200 214Z" fill="#ffcf3a"/><path d="M200 246C208 256 212 264 208 272C204 278 196 278 192 272C188 264 192 256 200 246Z" fill="#fff6b8"/>`);
    p.shape(rect(160, 40, 80, 36, 12), ["#c8d0dc", "#8e99ab"], { w: 5 });
    face(p, 200, 136, { gap: 46 });
    return p.svg();
  },
  /** すいはんき */
  gohanta() {
    const ink = "#3a3a4a", p = pen(ink);
    p.raw(`<g fill="none" stroke="#fff" stroke-width="10" stroke-linecap="round"><path d="M200 70Q186 50 200 30"/></g>`);
    feet(p, 200, 354, 70, ["#e3e8ef", "#aab4c3"]);
    p.shape(rect(76, 150, 248, 196, 54), ["#ffffff", "#dfe4ea"]);
    p.shape(`M70 166C70 90 330 90 330 166Z`, ["#f4f6f9", "#c9d0da"]);
    p.shape(rect(176, 84, 48, 18, 8), ["#5c5f6a", "#3c3f48"], { w: 4 });
    p.shape(rect(150, 276, 100, 36, 14), ["#ffcf8a", "#e8a24a"], { w: 4 });
    face(p, 200, 216, { gap: 52 });
    return p.svg();
  },
  /** やきいも */
  yakiimon() {
    const ink = "#4a1a3a", p = pen(ink);
    p.raw(`<g fill="none" stroke="#fff" stroke-width="9" stroke-linecap="round" opacity=".9"><path d="M170 60Q158 44 170 28"/><path d="M230 60Q218 44 230 28"/></g>`);
    feet(p, 200, 330, 70, ["#b04a8a", "#7a2a5e"]);
    p.shape(`M60 220C60 130 160 90 220 96C300 104 350 160 340 230C332 290 270 320 200 320C120 320 60 290 60 220Z`, ["#c45a9a", "#8a2e66"]);
    p.raw(`<path d="M300 130C330 150 344 186 338 214C320 190 304 170 300 130Z" fill="#ffd36b" stroke="${ink}" stroke-width="5" stroke-linejoin="round"/>`);
    face(p, 196, 210, { gap: 50, eye: "#2a0a1a", cheek: "#ff9ab8" });
    return p.svg();
  },
  /** けんだま */
  kendaman() {
    const ink = "#5a2a1a", W = ["#f2c08a", "#d9944e"], p = pen(ink);
    p.line("M200 190Q120 150 120 80", 4, ink);
    p.shape(ell(120, 70, 44), ["#ff6b6b", "#d9433a"], { s: 5 });
    p.raw(`<ellipse cx="106" cy="56" rx="10" ry="14" fill="#fff" opacity=".85"/>`);
    p.shape(`M96 190H304C304 230 260 240 200 240C140 240 96 230 96 190Z`, W);
    p.shape(rect(170, 236, 60, 110, 14), W);
    p.shape(rect(182, 120, 36, 76, 10), W, { w: 5 });
    feet(p, 200, 356, 34, W);
    face(p, 200, 270, { gap: 20, size: 0.65 });
    return p.svg();
  },
  /** こま */
  mawarikoma() {
    const ink = "#4a2a1a", p = pen(ink);
    p.raw(`<g fill="none" stroke="#9be36b" stroke-width="7" stroke-linecap="round"><path d="M60 240Q40 210 60 180"/><path d="M340 180Q360 210 340 240"/></g>`);
    p.shape(rect(188, 40, 24, 60, 10), ["#e0a46a", "#b8783e"], { w: 5 });
    p.shape(`M70 170C70 120 330 120 330 170C330 230 260 300 200 350C140 300 70 230 70 170Z`, ["#ffd36b", "#e8ae3a"]);
    p.raw(`<path d="M76 190Q200 230 324 190" stroke="#ff6b6b" stroke-width="16" fill="none"/><path d="M110 250Q200 280 290 250" stroke="#4a9de6" stroke-width="14" fill="none"/>`);
    p.raw(`<path d="M70 170C70 120 330 120 330 170C330 230 260 300 200 350C140 300 70 230 70 170Z" fill="none" stroke="${ink}" stroke-width="7"/>`);
    face(p, 200, 150, { gap: 46, size: 0.85 });
    return p.svg();
  },
  /** カスタネット */
  kasutan() {
    const ink = "#2a2a5a", p = pen(ink);
    p.line("M200 70V40", 6, "#ff6b6b");
    p.shape(`M80 200C80 120 140 70 200 70C260 70 320 120 320 200Z`, ["#ff7a7a", "#e04a4a"]);
    p.shape(`M80 214C80 294 140 344 200 344C260 344 320 294 320 214Z`, ["#6a8aff", "#3a5ae0"]);
    p.shape(rect(76, 196, 248, 22, 10), ["#ffffff", "#dfe4ea"], { w: 5 });
    p.raw(`<g fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round"><path d="M40 160Q28 180 40 200"/><path d="M360 160Q372 180 360 200"/></g>`);
    face(p, 200, 140, { gap: 44, size: 0.9 });
    return p.svg();
  },
  /** ボール */
  ponbooru() {
    const ink = "#2a3a5a", p = pen(ink);
    p.raw(`<ellipse cx="200" cy="356" rx="80" ry="12" fill="#000" opacity=".1"/>`);
    p.shape(ell(200, 200, 134), ["#ffffff", "#dfe4ea"]);
    p.raw(`<defs><clipPath id="pb"><circle cx="200" cy="200" r="134"/></clipPath></defs><g clip-path="url(#pb)"><path d="M60 120Q200 70 340 120V60H60Z" fill="#ff7a7a"/><path d="M60 290Q200 340 340 290V350H60Z" fill="#7cc4ff"/><path d="M60 120Q200 72 340 120M60 290Q200 338 340 290" stroke="${ink}" stroke-width="5" fill="none" opacity=".6"/></g><circle cx="200" cy="200" r="134" fill="none" stroke="${ink}" stroke-width="7"/>`);
    face(p, 200, 196, { gap: 50 });
    return p.svg();
  },
  /** ハーモニカ */
  hamonin() {
    const ink = "#2a3a4a", p = pen(ink);
    p.raw(`<g fill="none" stroke="#7fe6d4" stroke-width="7" stroke-linecap="round"><path d="M80 80Q100 60 120 80"/><path d="M280 70Q300 50 320 70"/><path d="M190 60Q200 40 214 54"/></g>`);
    feet(p, 200, 330, 90, ["#c8d0dc", "#8e99ab"]);
    p.shape(rect(40, 130, 320, 186, 30), ["#e3e8ef", "#aab4c3"]);
    p.shape(rect(56, 236, 288, 56, 12), ["#ff8aa8", "#e0607f"], { w: 5 });
    p.raw(Array.from({ length: 8 }, (_, i) => `<rect x="${72 + i * 33}" y="252" width="18" height="24" rx="4" fill="#3c3f48"/>`).join(""));
    face(p, 200, 180, { gap: 52 });
    return p.svg();
  },
  /** ドライヤー */
  fuwadora() {
    const ink = "#4a2a5a", M = ["#ffb8e0", "#ee7fbf"], p = pen(ink);
    p.raw(`<g fill="none" stroke="#7fe6d4" stroke-width="8" stroke-linecap="round"><path d="M50 120H90M40 160H90M50 200H90"/></g>`);
    p.shape(rect(190, 200, 64, 140, 24), M);
    feet(p, 222, 354, 32, M);
    p.shape(rect(90, 90, 250, 140, 66), M);
    p.shape(rect(80, 116, 40, 88, 14), ["#5c5f6a", "#3c3f48"]);
    p.raw(`<circle cx="290" cy="160" r="30" fill="#fff" stroke="${ink}" stroke-width="5" opacity=".8"/>`);
    face(p, 200, 150, { gap: 40, size: 0.9 });
    return p.svg();
  },
  /** ぎゅうにゅうパック */
  mirupakku() {
    const ink = "#2a4a7a", p = pen(ink);
    feet(p, 200, 356, 50, ["#cfe6ff", "#9fc6ef"]);
    p.shape(poly([110, 110], [200, 40], [290, 110], [290, 350], [110, 350]), ["#ffffff", "#e3ebf5"]);
    p.raw(`<path d="M110 110L200 40L290 110Z" fill="#7cc4ff" stroke="${ink}" stroke-width="6" stroke-linejoin="round"/><rect x="186" y="26" width="28" height="20" rx="4" fill="#fff" stroke="${ink}" stroke-width="5"/>`);
    p.raw(`<path d="M110 280H290V350H110Z" fill="#7cc4ff" opacity=".7"/><circle cx="160" cy="300" r="12" fill="#fff"/><circle cx="250" cy="320" r="8" fill="#fff"/>`);
    p.raw(`<path d="M110 110L200 40L290 110V350H110Z" fill="none" stroke="${ink}" stroke-width="7" stroke-linejoin="round"/>`);
    face(p, 200, 196, { gap: 46 });
    return p.svg();
  },
  /** アイスキャンディー */
  chirubo() {
    const ink = "#3a4a7a", p = pen(ink);
    p.shape(rect(182, 290, 36, 70, 14), ["#ffe2b0", "#e8b870"]);
    p.shape(rect(116, 50, 168, 254, 70), ["#a8e8ff", "#5ec8f0"]);
    p.raw(`<path d="M116 210H284V230C260 246 240 226 220 246C200 266 184 236 164 252C144 268 130 248 116 252Z" fill="#ff9ab8"/>`);
    p.raw(`<rect x="116" y="50" width="168" height="254" rx="70" fill="none" stroke="${ink}" stroke-width="7"/><path d="M146 96V170" stroke="#fff" stroke-width="10" stroke-linecap="round" opacity=".8"/>`);
    face(p, 200, 146, { gap: 40, size: 0.9 });
    return p.svg();
  },
  /** ゆきうさぎ */
  yukiusan() {
    const ink = "#2f5a7a", W = ["#ffffff", "#d8ecf7"], p = pen(ink);
    p.shape(`M130 180C110 120 120 60 150 56C170 60 170 130 160 180Z`, ["#9be36b", "#5cb84a"]);
    p.shape(`M270 180C290 120 280 60 250 56C230 60 230 130 240 180Z`, ["#9be36b", "#5cb84a"]);
    p.shape(`M200 150C300 150 350 220 340 280C334 330 280 350 200 350C120 350 66 330 60 280C50 220 100 150 200 150Z`, W);
    face(p, 200, 250, { gap: 50, eye: "#e04a4a", cheek: "#ff9fb8" });
    return p.svg();
  },
  /** シャワー */
  shawawa() {
    const ink = "#2a4a6a", p = pen(ink);
    p.raw(Array.from({ length: 9 }, (_, i) => `<path d="M${130 + i * 18} ${240} L${110 + i * 23} ${340}" stroke="#7fd0ff" stroke-width="6" stroke-linecap="round" opacity=".8"/>`).join(""));
    p.line("M330 40V100C330 130 300 130 280 120", 18, ink); p.line("M330 40V100C330 130 300 130 280 120", 8, "#c8d0dc");
    p.shape(`M110 130C110 70 290 70 290 130L300 230H100Z`, ["#e3e8ef", "#aab4c3"]);
    p.raw(`<g fill="#5ea9e0">${Array.from({ length: 7 }, (_, i) => `<circle cx="${128 + i * 24}" cy="214" r="5"/>`).join("")}</g>`);
    face(p, 200, 150, { gap: 42 });
    return p.svg();
  },
  /** ふで */
  fuderin() {
    const ink = "#3a2a1a", p = pen(ink);
    p.shape(rect(170, 40, 60, 210, 18), ["#ffd36b", "#e8ae3a"]);
    p.shape(rect(164, 230, 72, 30, 8), ["#c8d0dc", "#8e99ab"], { w: 5 });
    p.shape(`M168 258H232C236 300 220 340 200 360C180 340 164 300 168 258Z`, ["#5a8ef0", "#2f66c8"]);
    p.raw(`<path d="M220 330C240 340 250 356 240 368C230 376 216 366 220 350" fill="#7fd0ff" stroke="#2f66c8" stroke-width="4"/>`);
    arms(p, 200, 170, 48, ["#ffd36b", "#e8ae3a"], 35, 16);
    face(p, 200, 120, { gap: 18, size: 0.65 });
    return p.svg();
  },
  /** とけい */
  chikutan() {
    const ink = "#3a3a4a", p = pen(ink);
    p.shape(ell(110, 70, 36), ["#ffd36b", "#e8ae3a"], { s: 4 }); p.shape(ell(290, 70, 36), ["#ffd36b", "#e8ae3a"], { s: 4 });
    feet(p, 200, 356, 70, ["#ff8a8a", "#e05a5a"]);
    p.shape(ell(200, 206, 140), ["#ff8a8a", "#e05a5a"]);
    p.shape(ell(200, 206, 112), ["#ffffff", "#e9edf2"], { s: 4 });
    p.raw([...Array(12)].map((_, i) => { const a = (i / 12) * Math.PI * 2; return `<circle cx="${200 + 96 * Math.sin(a)}" cy="${206 - 96 * Math.cos(a)}" r="${i % 3 ? 3 : 6}" fill="${ink}"/>`; }).join(""));
    p.line("M200 206L200 140M200 206L240 230", 6, ink, { op: 0.35 });
    face(p, 200, 196, { gap: 40, size: 0.85 });
    return p.svg();
  },
  /** マイク */
  maikun() {
    const ink = "#2a2a3a", p = pen(ink);
    p.raw(`<g fill="none" stroke="#ffcf3a" stroke-width="8" stroke-linecap="round"><path d="M70 110Q50 140 70 170"/><path d="M330 110Q350 140 330 170"/></g>`);
    p.shape(rect(172, 230, 56, 110, 20), ["#5c5f6a", "#33363f"]);
    feet(p, 200, 354, 34, ["#5c5f6a", "#3c3f48"]);
    p.shape(ell(200, 140, 96), ["#e3e8ef", "#aab4c3"]);
    p.raw(`<defs><clipPath id="mk"><circle cx="200" cy="140" r="96"/></clipPath></defs><g clip-path="url(#mk)" stroke="${ink}" stroke-width="3" opacity=".25">${Array.from({ length: 9 }, (_, i) => `<path d="M${100 + i * 25} 40V240M100 ${50 + i * 25}H300"/>`).join("")}</g>`);
    p.shape(ell(200, 150, 56, 48), ["#ffffff", "#e9edf2"], { s: 3, w: 4 });
    face(p, 200, 146, { gap: 24, size: 0.7 });
    return p.svg();
  },
  /** ランドセル */
  randosero() {
    const ink = "#5a1a1a", M = ["#ff6b6b", "#c93a3a"], p = pen(ink);
    p.line("M120 110C80 140 80 300 120 330M280 110C320 140 320 300 280 330", 14, ink); p.line("M120 110C80 140 80 300 120 330M280 110C320 140 320 300 280 330", 6, "#ff9a9a");
    feet(p, 200, 356, 60, M);
    p.shape(rect(110, 90, 180, 260, 36), M);
    p.shape(`M110 140C110 100 290 100 290 140V250C290 270 110 270 110 250Z`, ["#ff8a8a", "#e05a5a"]);
    p.shape(rect(184, 250, 32, 40, 8), ["#ffd36b", "#e8ae3a"], { w: 5 });
    face(p, 200, 180, { gap: 44 });
    return p.svg();
  },
  /** チョーク */
  chookun() {
    const ink = "#3a3a3a", p = pen(ink);
    p.shape(rect(40, 220, 320, 130, 20), ["#4a7a5a", "#2f5a3e"]);
    p.raw(`<path d="M70 250Q110 230 150 250T230 250" stroke="#fff" stroke-width="5" fill="none" opacity=".6"/><text x="300" y="320" font-size="36" fill="#fff" opacity=".7" font-family="sans-serif" text-anchor="middle">3×4</text>`);
    p.shape(rect(140, 70, 120, 190, 50), ["#ffffff", "#e6e6e0"]);
    feet(p, 200, 268, 34, ["#ffffff", "#e6e6e0"]);
    face(p, 200, 150, { gap: 30, size: 0.85 });
    return p.svg();
  },
  /** セロハンテープ */
  teepun() {
    const ink = "#3a4a5a", p = pen(ink);
    p.raw(`<path d="M298 200L370 230L350 280L280 250Z" fill="#fff6b8" opacity=".85" stroke="${ink}" stroke-width="4"/>`);
    feet(p, 200, 352, 60, ["#ffd36b", "#e8ae3a"]);
    p.shape(ell(200, 200, 130), ["#fff6c8", "#f2d97a"]);
    p.shape(ell(200, 200, 66), ["#ffffff", "#e3e8ef"], { s: 4 });
    face(p, 200, 196, { gap: 26, size: 0.75 });
    return p.svg();
  },
  /** コンパス */
  konpasun() {
    const ink = "#3a3a4a", M = ["#e3e8ef", "#aab4c3"], p = pen(ink);
    p.raw(`<path d="M80 340A150 150 0 0 1 320 340" stroke="#7cc4ff" stroke-width="6" fill="none" stroke-dasharray="14 10"/>`);
    p.shape(`M190 150L110 340L126 344L206 154Z`, M, { w: 5 });
    p.shape(`M210 150L290 340L274 344L194 154Z`, M, { w: 5 });
    p.shape(rect(272, 300, 20, 40, 6), ["#5c5f6a", "#3c3f48"], { w: 4, t: "rotate(-24 282 320)" });
    p.shape(rect(186, 30, 28, 40, 10), ["#ff8a8a", "#e05a5a"], { w: 5 });
    p.shape(ell(200, 120, 66), ["#7cc4ff", "#4a9de6"]);
    face(p, 200, 116, { gap: 26, size: 0.75 });
    return p.svg();
  },
  /** じょうぎ */
  joogin() {
    const ink = "#2a5a4a", p = pen(ink);
    feet(p, 200, 356, 70, ["#bff3e0", "#7fd9b8"]);
    p.shape(rect(60, 110, 280, 236, 20), ["#d4fbec", "#8fe3c4"]);
    p.raw(Array.from({ length: 13 }, (_, i) => `<path d="M${80 + i * 20} 110V${i % 5 === 0 ? 150 : 132}" stroke="${ink}" stroke-width="4"/>`).join(""));
    p.raw(`<rect x="60" y="110" width="280" height="236" rx="20" fill="none" stroke="${ink}" stroke-width="7"/>`);
    face(p, 200, 230, { gap: 52 });
    return p.svg();
  },
  /** そろばん */
  sorobanba() {
    const ink = "#4a2e17", W = ["#d9a066", "#a8703c"], p = pen(ink);
    feet(p, 200, 352, 110, W);
    arms(p, 200, 214, 172, W, 30);
    p.shape(rect(40, 70, 320, 266, 24), W);
    p.shape(rect(64, 144, 272, 168, 10), ["#fff3dc", "#efd9b0"], { s: 4, w: 6 });
    for (let x = 96; x <= 304; x += 41.6) p.line(`M${x} 146V310`, 5, ink, { op: 0.7 });
    p.shape(rect(64, 186, 272, 14, 4), W, { s: 2, w: 5 });
    for (let x = 96; x <= 305; x += 41.6) {
      p.shape(ell(x, 166, 17, 11), ["#7a4a2a", "#4e2c16"], { s: 3, w: 4 });
      for (const y of [222, 246, 270, 294]) p.shape(ell(x, y, 17, 10), ["#7a4a2a", "#4e2c16"], { s: 3, w: 4 });
    }
    face(p, 200, 98, { gap: 44, size: 0.8 });
    return p.svg();
  },
  /** 虫めがね */
  mushimeganen() {
    const ink = "#4a3a22", G = ["#ffd96b", "#e2a83a"], p = pen(ink);
    p.raw(`<g fill="#ffb02a" opacity=".9"><path d="M330 70l8 18 18 8-18 8-8 18-8-18-18-8 18-8z"/><path d="M360 130l5 10 10 5-10 5-5 10-5-10-10-5 10-5z"/></g>`);
    feet(p, 300, 354, 34, ["#8a5a32", "#5e3a1c"]);
    p.shape(rect(-22, 0, 44, 140, 18), ["#8a5a32", "#5e3a1c"], { t: "translate(252 222) rotate(-38)" });
    p.shape(ell(176, 166, 118), G);
    p.shape(ell(176, 166, 94), ["#eaf8ff", "#b6def5"], { s: 6 });
    p.raw(`<path d="M116 116Q140 86 176 82" fill="none" stroke="#fff" stroke-width="12" stroke-linecap="round" opacity=".9"/>`);
    face(p, 176, 166, { gap: 40, size: 0.85 });
    return p.svg();
  },
  /** はかり */
  hakarin() {
    const ink = "#4a1f22", R = ["#ff7a6b", "#d34a44"], p = pen(ink);
    feet(p, 200, 352, 70, R);
    p.shape(rect(186, 96, 28, 40, 6), ["#e3e8ef", "#aab4c3"], { w: 5 });
    p.shape(ell(200, 94, 128, 22), ["#f2f5f9", "#bcc6d3"], { s: 4 });
    arms(p, 200, 240, 118, R, 34);
    p.shape(rect(90, 130, 220, 210, 46), R);
    p.shape(ell(200, 232, 78), ["#ffffff", "#e9edf2"], { s: 4 });
    p.raw([...Array(10)].map((_, i) => { const a = -Math.PI * 0.75 + (i / 9) * Math.PI * 1.5; return `<path d="M${200 + 62 * Math.sin(a)} ${232 - 62 * Math.cos(a)}L${200 + 70 * Math.sin(a)} ${232 - 70 * Math.cos(a)}" stroke="${ink}" stroke-width="${i % 3 ? 3 : 5}" stroke-linecap="round"/>`; }).join(""));
    p.line("M200 232L238 182", 5, "#e0244a", { op: 0.55 });
    face(p, 200, 228, { gap: 34, size: 0.78 });
    return p.svg();
  },
  /** 上ばき */
  uwabakki() {
    const ink = "#2a3448", B = ["#7cc4ff", "#3f8fe0"], p = pen(ink);
    p.shape(`M70 330L70 192Q70 168 94 168L168 168Q194 212 246 222L300 232Q352 244 352 292L352 330Z`, ["#ffffff", "#e3e8ef"]);
    p.shape(`M248 222L300 232Q352 244 352 292L352 330L248 330Q228 282 248 222Z`, B);
    p.flat(`M80 170Q124 156 166 170Q124 184 80 170Z`, "#5a6478", { line: true });
    p.shape(`M150 186L216 212L204 240L138 214Z`, B, { s: 3, w: 5 });
    p.shape(rect(62, 318, 298, 24, 10), B, { s: 3 });
    p.shape(rect(80, 196, 44, 54, 6), ["#ffffff", "#eef1f6"], { s: 2, w: 4 });
    p.raw(`<text x="102" y="230" font-size="17" font-weight="700" fill="${ink}" font-family="sans-serif" text-anchor="middle">3ねん</text>`);
    face(p, 176, 270, { gap: 32, size: 0.78 });
    return p.svg();
  },
  /** ちきゅうぎ */
  chikyuugin() {
    const ink = "#1d3557", p = pen(ink);
    p.shape(ell(200, 346, 74, 18), ["#ffd36b", "#e8ae3a"], { s: 3 });
    p.shape(rect(190, 284, 20, 60, 6), ["#ffd36b", "#e8ae3a"], { s: 2, w: 5 });
    p.raw(`<path d="M86 230A128 128 0 0 1 292 62" fill="none" stroke="${ink}" stroke-width="16" stroke-linecap="round"/><path d="M86 230A128 128 0 0 1 292 62" fill="none" stroke="#ffd36b" stroke-width="7" stroke-linecap="round"/>`);
    p.shape(ell(200, 170, 108), ["#7cc8ff", "#3c8ad8"]);
    p.raw(`<defs><clipPath id="cg"><circle cx="200" cy="170" r="104"/></clipPath></defs><g clip-path="url(#cg)" fill="#7fd36b" stroke="${ink}" stroke-width="4" stroke-linejoin="round"><path d="M96 100Q130 80 150 104Q140 130 116 136Q96 128 96 100Z"/><path d="M250 80Q300 90 306 130Q280 150 262 128Q238 112 250 80Z"/><path d="M230 232Q270 226 282 250Q260 280 228 270Z"/><path d="M110 228Q138 220 146 244Q126 262 106 252Z"/></g>`);
    face(p, 200, 168, { gap: 40, size: 0.85 });
    return p.svg();
  },
  /** えのぐ */
  enogun() {
    const ink = "#2b2a40", p = pen(ink);
    p.raw(`<g stroke="${ink}" stroke-width="5"><circle cx="70" cy="330" r="22" fill="#ff6b6b"/><circle cx="110" cy="350" r="14" fill="#ffd84a"/><circle cx="330" cy="334" r="20" fill="#4fb3ff"/></g>`);
    feet(p, 200, 352, 40, ["#5c5f6a", "#3c3f48"]);
    p.shape(rect(158, 300, 84, 46, 10), ["#5c5f6a", "#3c3f48"]);
    p.shape(`M120 110L280 110L258 302L142 302Z`, ["#ffffff", "#e3e8ef"]);
    p.raw(`<defs><clipPath id="eg"><path d="M120 110L280 110L258 302L142 302Z"/></clipPath></defs><g clip-path="url(#eg)"><rect x="100" y="206" width="200" height="22" fill="#ff6b6b"/><rect x="100" y="228" width="200" height="22" fill="#ffd84a"/><rect x="100" y="250" width="200" height="22" fill="#5cd67a"/><rect x="100" y="272" width="200" height="30" fill="#4fb3ff"/></g><path d="M120 110L280 110L258 302L142 302Z" fill="none" stroke="${ink}" stroke-width="7" stroke-linejoin="round"/>`);
    p.shape(rect(110, 84, 180, 30, 6), ["#e3e8ef", "#aab4c3"], { s: 3, w: 6 });
    p.line("M126 99H274", 3, ink, { op: 0.4 });
    face(p, 200, 152, { gap: 40, size: 0.8 });
    return p.svg();
  },
  /** けんばんハーモニカ */
  kenhamon() {
    const ink = "#1f3550", B = ["#6ad1d8", "#2f9fb0"], p = pen(ink);
    p.line("M52 214C14 190 20 110 74 92", 16, ink); p.line("M52 214C14 190 20 110 74 92", 8, "#eaf2f7");
    p.shape(rect(66, 76, 44, 26, 8), ["#ffffff", "#e3e8ef"], { s: 2, w: 5, t: "rotate(-14 88 89)" });
    feet(p, 200, 352, 100, B);
    p.shape(rect(40, 160, 320, 160, 30), B);
    p.shape(rect(60, 236, 280, 66, 6), ["#ffffff", "#e9edf2"], { s: 2, w: 5 });
    p.raw(Array.from({ length: 13 }, (_, i) => `<path d="M${81.5 + i * 21.5} 236V302" stroke="${ink}" stroke-width="3"/>`).join(""));
    p.raw([0, 1, 3, 4, 5, 7, 8, 10, 11].map((i) => `<rect x="${73 + i * 21.5}" y="236" width="14" height="36" rx="2" fill="${ink}"/>`).join(""));
    face(p, 200, 194, { gap: 40, size: 0.74 });
    return p.svg();
  },
  /** ストップウォッチ */
  sutoppun() {
    const ink = "#2f3440", S = ["#e9edf3", "#a9b3c2"], p = pen(ink);
    p.shape(rect(180, 50, 40, 36, 8), ["#ff8a5c", "#e0563a"], { w: 5 });
    p.shape(rect(186, 78, 28, 22, 4), S, { s: 2, w: 5 });
    p.shape(rect(0, 0, 26, 30, 6), ["#ff8a5c", "#e0563a"], { w: 5, t: "translate(286 92) rotate(40)" });
    feet(p, 200, 352, 70, S);
    p.shape(ell(200, 212, 128), S);
    p.shape(ell(200, 212, 104), ["#ffffff", "#eef2f6"], { s: 4 });
    p.raw([...Array(12)].map((_, i) => { const a = (i / 12) * Math.PI * 2; return `<path d="M${200 + 88 * Math.sin(a)} ${212 - 88 * Math.cos(a)}L${200 + 98 * Math.sin(a)} ${212 - 98 * Math.cos(a)}" stroke="${ink}" stroke-width="${i % 3 ? 3 : 6}" stroke-linecap="round"/>`; }).join(""));
    p.line("M200 212L200 120", 5, "#e0244a", { op: 0.6 });
    p.raw(`<circle cx="200" cy="212" r="7" fill="#e0244a"/>`);
    face(p, 200, 216, { gap: 40, size: 0.82 });
    return p.svg();
  },
  /** タブレット */
  taburetta() {
    const ink = "#1e2430", p = pen(ink);
    p.shape(rect(-8, 0, 16, 170, 8), ["#ffd84a", "#e8ae3a"], { s: 2, w: 5, t: "translate(330 150) rotate(16)" });
    feet(p, 200, 352, 76, ["#5c6270", "#3a3f4a"]);
    arms(p, 200, 220, 150, ["#5c6270", "#3a3f4a"], 34);
    p.shape(rect(66, 70, 268, 270, 28), ["#5c6270", "#3a3f4a"]);
    p.shape(rect(86, 90, 228, 212, 12), ["#c9ecff", "#7cc4ff"], { s: 10, w: 5 });
    p.raw(`<g fill="#fff" stroke="${ink}" stroke-width="3" opacity=".9"><rect x="104" y="230" width="52" height="52" rx="6"/><rect x="244" y="230" width="52" height="52" rx="6"/></g><text x="130" y="265" font-size="24" font-weight="700" text-anchor="middle" fill="${ink}" font-family="sans-serif">×</text><text x="270" y="265" font-size="24" font-weight="700" text-anchor="middle" fill="${ink}" font-family="sans-serif">÷</text>`);
    p.raw(`<circle cx="200" cy="321" r="8" fill="#8a909c" stroke="${ink}" stroke-width="3"/>`);
    face(p, 200, 168, { gap: 44, size: 0.85 });
    return p.svg();
  },
  /** 給食の 食かん */
  shokkanta() {
    const ink = "#3a3f4a", S = ["#eef2f6", "#aeb8c6"], p = pen(ink);
    p.raw(`<g fill="none" stroke="#ffb07a" stroke-width="8" stroke-linecap="round" opacity=".85"><path d="M140 70Q124 50 140 30Q156 10 140 -6"/><path d="M200 60Q184 40 200 20Q216 0 200 -16"/><path d="M260 70Q244 50 260 30Q276 10 260 -6"/></g>`);
    p.shape(ell(70, 230, 26, 16), S, { s: 2 }); p.shape(ell(330, 230, 26, 16), S, { s: 2 });
    feet(p, 200, 352, 76, S);
    p.shape(rect(86, 140, 228, 200, 26), S);
    p.shape(`M278 150L330 60L344 68L296 156Z`, ["#ffd36b", "#e8ae3a"], { s: 2, w: 5 });
    p.shape(ell(200, 136, 124, 28), ["#f6f8fb", "#c3ccd8"], { s: 3 });
    p.shape(ell(200, 112, 26, 14), ["#ff8a5c", "#e0563a"], { s: 2, w: 5 });
    p.line("M96 300H304", 4, ink, { op: 0.3 });
    face(p, 200, 220, { gap: 46, size: 0.9 });
    return p.svg();
  },
  /** ひまわり */
  himawarin() {
    const ink = "#4a3412", L = ["#8fd957", "#4fae45"], p = pen(ink);
    p.shape(rect(186, 220, 28, 120, 10), L, { s: 3 });
    p.shape(`M200 300C150 260 100 270 80 300C110 320 160 320 200 300Z`, L, { s: 4 });
    p.shape(`M200 280C250 240 300 250 320 280C290 300 240 300 200 280Z`, L, { s: 4 });
    feet(p, 200, 352, 40, L);
    for (let i = 0; i < 16; i++) p.shape(ell(0, -100, 22, 44), ["#ffe14a", "#f3a81f"], { s: 3, w: 5, t: `translate(200 150) rotate(${i * 22.5})` });
    p.shape(ell(200, 150, 70), ["#d39a5a", "#a86a34"], { s: 5 });
    face(p, 200, 148, { gap: 32, size: 0.78, eye: "#2b1a0c", cheek: "#ff7a6a" });
    return p.svg();
  },
  /** 紙ひこうき */
  kamihikoki() {
    const ink = "#3a3a5a", p = pen(ink);
    p.raw(`<g stroke="#9ab0d8" stroke-width="7" stroke-linecap="round" opacity=".8"><path d="M20 150H90"/><path d="M10 200H70"/><path d="M30 250H100"/></g>`);
    p.shape(poly([110, 230], [370, 170], [190, 330]), ["#dfe4f6", "#b6bfe0"], { s: 4 });
    p.shape(poly([80, 120], [370, 170], [110, 230]), ["#ffffff", "#e6e9f5"], { s: 6 });
    p.shape(poly([110, 230], [370, 170], [160, 270]), ["#f4f6fc", "#cfd6ee"], { s: 4 });
    face(p, 190, 178, { gap: 32, size: 0.7 });
    return p.svg();
  },
  /** 雪の けっしょう */
  kesshourin() {
    const ink = "#284a78", C = ["#e6f6ff", "#9fd2f5"], p = pen(ink);
    for (let i = 0; i < 6; i++) {
      const t = `translate(200 200) rotate(${i * 60})`;
      p.shape(rect(-14, -176, 28, 120, 12), C, { s: 3, w: 6, t });
      p.shape(rect(-10, -40, 20, 52, 8), C, { s: 2, w: 5, t: `${t} translate(0 -100) rotate(45) translate(0 -8)` });
      p.shape(rect(-10, -40, 20, 52, 8), C, { s: 2, w: 5, t: `${t} translate(0 -100) rotate(-45) translate(0 -8)` });
    }
    p.shape(poly(...[...Array(6)].map((_, i) => [200 + 80 * Math.cos((i * Math.PI) / 3), 200 + 80 * Math.sin((i * Math.PI) / 3)])), ["#ffffff", "#bfe3fb"], { s: 6 });
    face(p, 200, 196, { gap: 34, size: 0.82, eye: "#1d2d4a" });
    return p.svg();
  },
  /** てつぼう */
  tetsuboun() {
    const ink = "#3a2a22", Y = ["#ffd84a", "#e8ae3a"], O = ["#ff9a5c", "#e86a34"], p = pen(ink);
    p.shape(rect(70, 100, 30, 250, 10), Y, { s: 3 });
    p.shape(rect(300, 100, 30, 250, 10), Y, { s: 3 });
    p.shape(ell(85, 98, 22), O, { s: 3 }); p.shape(ell(315, 98, 22), O, { s: 3 });
    p.shape(rect(62, 118, 276, 20, 10), ["#eef2f6", "#9aa6b6"], { s: 2, w: 6 });
    p.shape(ell(85, 352, 30, 12), Y, { s: 2 }); p.shape(ell(315, 352, 30, 12), Y, { s: 2 });
    p.line("M152 138V170M248 138V170", 7);
    p.shape(rect(120, 160, 160, 150, 44), O);
    face(p, 200, 228, { gap: 38, size: 0.82 });
    return p.svg();
  },
  /** 計算ドリル */
  dorirun() {
    const ink = "#3a2412", O = ["#ffb35c", "#e8852a"], p = pen(ink);
    feet(p, 200, 354, 64, O);
    arms(p, 200, 230, 130, O, 34);
    p.shape(rect(90, 66, 230, 284, 16), O);
    p.shape(rect(116, 92, 180, 66, 10), ["#ffffff", "#f1ece2"], { s: 3, w: 5 });
    p.raw(`<text x="206" y="136" font-size="34" font-weight="800" text-anchor="middle" fill="${ink}" font-family="sans-serif">けいさん</text>`);
    p.raw(Array.from({ length: 9 }, (_, i) => `<ellipse cx="94" cy="${92 + i * 30}" rx="16" ry="7" fill="none" stroke="#5c5f6a" stroke-width="6"/>`).join(""));
    p.shape(ell(274, 304, 26), ["#ff6b6b", "#d93a3a"], { s: 2, w: 5 });
    p.raw(`<text x="274" y="314" font-size="24" font-weight="800" text-anchor="middle" fill="#fff" font-family="sans-serif">◎</text>`);
    face(p, 206, 226, { gap: 42, size: 0.85 });
    return p.svg();
  },

  /** えんぴつけずり */
  kezurin() {
    const ink = "#1f3050", B = ["#7cb8ff", "#3f7fd8"], p = pen(ink);
    p.shape(rect(18, 148, 92, 30, 6), ["#ffd84a", "#e8ae3a"], { s: 2, w: 5 });
    p.shape(poly([18, 148], [18, 178], [-6, 163]), ["#f6d3a0", "#d9a86a"], { s: 1, w: 5 });
    p.line("M310 196L352 150", 12); p.line("M310 196L352 150", 5, "#e3e8ef");
    p.shape(ell(356, 144, 16), ["#ff8a5c", "#e0563a"], { s: 2, w: 5 });
    feet(p, 200, 352, 70, B);
    p.shape(rect(90, 104, 224, 220, 30), B);
    p.shape(ell(100, 163, 22), ["#3a4a6a", "#1f2c44"], { s: 2, w: 5 });
    p.shape(rect(112, 262, 180, 48, 10), ["#bfe0ff", "#86b9ee"], { s: 2, w: 5 });
    p.line("M176 286H228", 7, ink, { op: 0.6 });
    face(p, 212, 182, { gap: 42, size: 0.84 });
    return p.svg();
  },
  /** すべり台 */
  suberidain() {
    const ink = "#3a2412", O = ["#ff9a5c", "#e86a34"], Y = ["#ffe14a", "#f3b51f"], p = pen(ink);
    p.shape(`M196 120L232 120Q300 210 372 312L372 346L336 346Q272 236 196 164Z`, Y, { s: 5 });
    p.line("M232 130Q300 214 368 312", 4, "#fff6c0", { op: 0.9 });
    p.line("M84 348L104 168M150 348L170 168", 12); p.line("M84 348L104 168M150 348L170 168", 5, "#e3e8ef");
    for (let y = 196; y < 340; y += 32) p.line(`M${102 - (y - 196) * 0.11} ${y}H${166 - (y - 196) * 0.11}`, 6);
    p.shape(rect(66, 64, 150, 116, 26), O);
    face(p, 141, 118, { gap: 34, size: 0.74 });
    return p.svg();
  },
  /** しんごうき */
  shingoukii() {
    const ink = "#1e2a24", p = pen(ink);
    p.shape(rect(186, 236, 28, 112, 8), ["#9aa6b6", "#6a7686"], { s: 2 });
    p.shape(ell(200, 348, 56, 12), ["#9aa6b6", "#6a7686"], { s: 2 });
    p.shape(rect(26, 110, 348, 134, 48), ["#5e7a6c", "#3c5448"]);
    const lamp = (x, c, on) => { p.shape(ell(x, 177, 46), on ? c : ["#4a5a52", "#33403a"], { s: 5, w: 6 }); p.raw(`<path d="M${x - 52} 140Q${x} 104 ${x + 52} 140" fill="none" stroke="${ink}" stroke-width="10" stroke-linecap="round"/>`); };
    lamp(100, ["#7af0d8", "#2cc4a6"], false); lamp(200, ["#ffe14a", "#f3b51f"], true); lamp(300, ["#ff8a8a", "#e04a4a"], false);
    p.raw(`<circle cx="100" cy="177" r="30" fill="#2cc4a6" opacity=".35"/><circle cx="300" cy="177" r="30" fill="#e04a4a" opacity=".35"/>`);
    face(p, 200, 172, { gap: 20, size: 0.6 });
    return p.svg();
  },
  /** 電子レンジ */
  chinrenji() {
    const ink = "#2a2e3a", W = ["#ffffff", "#dde3ea"], p = pen(ink);
    feet(p, 200, 352, 110, ["#9aa6b6", "#6a7686"]);
    p.shape(rect(40, 100, 320, 236, 26), W);
    p.shape(rect(64, 124, 196, 188, 16), ["#fff3c4", "#ffcf5a"], { s: 10, w: 6 });
    p.shape(ell(162, 284, 70, 12), ["#ffffff", "#e3e8ef"], { s: 2, w: 4 });
    p.raw(`<g stroke="${ink}" stroke-width="5"><circle cx="314" cy="160" r="15" fill="#ff8a5c"/><circle cx="314" cy="208" r="15" fill="#7cc4ff"/></g><rect x="290" y="244" width="48" height="44" rx="8" fill="#2e3a4a" stroke="${ink}" stroke-width="5"/><text x="314" y="275" font-size="22" font-weight="800" text-anchor="middle" fill="#7af0a0" font-family="sans-serif">3:00</text>`);
    face(p, 162, 210, { gap: 42, size: 0.84 });
    return p.svg();
  },
  /** ポスト */
  posuton() {
    const ink = "#4a1418", R = ["#ff6b5c", "#d0302a"], p = pen(ink);
    p.shape(rect(132, 330, 136, 24, 8), ["#5c5f6a", "#3c3f48"], { s: 2 });
    arms(p, 200, 230, 102, R, 34);
    p.shape(`M118 154Q118 70 200 70Q282 70 282 154V336H118Z`, R);
    p.shape(rect(148, 126, 104, 18, 8), ["#3a1418", "#2a0c10"], { s: 1, w: 5 });
    p.shape(`M172 98L230 104L226 136L168 130Z`, ["#ffffff", "#e9edf2"], { s: 2, w: 5 });
    p.shape(rect(160, 262, 80, 52, 8), ["#ffffff", "#f1ece2"], { s: 2, w: 5 });
    p.raw(`<text x="200" y="302" font-size="36" font-weight="800" text-anchor="middle" fill="#d0302a" font-family="sans-serif">〒</text>`);
    face(p, 200, 198, { gap: 40, size: 0.84 });
    return p.svg();
  },
  /** 三角じょうぎ */
  sankakun() {
    const ink = "#1f3a5a", p = pen(ink);
    p.shape(poly([66, 344], [340, 344], [66, 70]), ["#d8f2ff", "#8fcff5"], { s: 8 });
    p.raw(`<path d="M92 170L92 226L148 226Z" fill="#1f3a5a" opacity=".15" stroke="${ink}" stroke-width="5" stroke-linejoin="round"/>`);
    p.raw(Array.from({ length: 13 }, (_, i) => `<path d="M${86 + i * 20} 344V${i % 5 === 0 ? 318 : 330}" stroke="${ink}" stroke-width="4"/>`).join(""));
    p.raw(`<path d="M66 314H96V344" fill="none" stroke="#e0244a" stroke-width="5"/>`);
    p.raw(`<path d="M66 344L340 344L66 70Z" fill="none" stroke="${ink}" stroke-width="7" stroke-linejoin="round"/>`);
    face(p, 150, 272, { gap: 30, size: 0.72 });
    return p.svg();
  },
  /** おにぎり */
  onigirin() {
    const ink = "#2a2a2a", p = pen(ink);
    feet(p, 200, 352, 64, ["#ffffff", "#e6e6e0"]);
    p.shape(`M200 64Q240 64 304 206Q344 298 292 330Q200 360 108 330Q56 298 96 206Q160 64 200 64Z`, ["#ffffff", "#e9e7df"]);
    p.raw([[150, 130], [244, 140], [120, 240], [288, 252], [214, 104], [170, 254]].map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="7" ry="4" fill="#d8d4c6" transform="rotate(${x % 60} ${x} ${y})"/>`).join(""));
    p.shape(rect(150, 252, 100, 96, 8), ["#2f4a3a", "#1a2c22"], { s: 3 });
    face(p, 200, 196, { gap: 44, size: 0.82 });
    return p.svg();
  },
  /** とびばこ */
  tobibakon() {
    const ink = "#4a2e17", W = ["#e6b378", "#b77f44"], p = pen(ink);
    const tier = (y, w) => { p.shape(rect(200 - w / 2, y, w, 62, 8), W, { s: 4 }); p.shape(ell(200, y + 31, 26, 10), ["#5a3a1c", "#3a240e"], { s: 1, w: 4 }); };
    tier(276, 300); tier(214, 270); tier(152, 240);
    p.shape(rect(76, 80, 248, 80, 30), ["#ffffff", "#e9edf2"]);
    p.line("M100 154H300", 4, "#e0244a", { op: 0.8 });
    face(p, 200, 114, { gap: 40, size: 0.74 });
    return p.svg();
  },
  /** たんぽぽ */
  tanpopon() {
    const ink = "#4a3a12", L = ["#8fd957", "#4fae45"], p = pen(ink);
    p.raw(`<g stroke="#9aa6b6" stroke-width="3" fill="#fff"><circle cx="330" cy="70" r="20"/><circle cx="360" cy="120" r="14"/><path d="M330 90V110M360 134V150" fill="none"/></g>`);
    p.shape(rect(188, 220, 24, 120, 10), L, { s: 3 });
    p.shape(`M196 344L120 300L136 292L104 270L130 266L96 236L160 268L180 300Z`, L, { s: 4, w: 5 });
    p.shape(`M204 344L280 300L264 292L296 270L270 266L304 236L240 268L220 300Z`, L, { s: 4, w: 5 });
    for (let i = 0; i < 22; i++) p.shape(ell(0, -88, 13, 36), ["#ffe14a", "#f3b51f"], { s: 2, w: 4, t: `translate(200 150) rotate(${i * (360 / 22)})` });
    p.shape(ell(200, 150, 64), ["#ffeb6b", "#f6c430"], { s: 5 });
    face(p, 200, 146, { gap: 30, size: 0.76 });
    return p.svg();
  },
  /** 四つ葉の クローバー */
  yotsuban() {
    const ink = "#1f4a22", L = ["#8fe36b", "#3fa83f"], p = pen(ink);
    p.line("M200 260Q196 320 230 350", 14); p.line("M200 260Q196 320 230 350", 6, "#6ac95a");
    const heart = "M0 0C-20 -30 -70 -40 -78 -86C-84 -122 -40 -138 0 -100C40 -138 84 -122 78 -86C70 -40 20 -30 0 0Z";
    for (let i = 0; i < 4; i++) p.shape(heart, L, { s: 6, t: `translate(200 168) rotate(${45 + i * 90})` });
    p.shape(ell(200, 168, 58), ["#b8f59a", "#6ac95a"], { s: 4 });
    face(p, 200, 164, { gap: 28, size: 0.72 });
    return p.svg();
  },
  /** れいとうみかん */
  mikankooru() {
    const ink = "#5a2a0a", p = pen(ink);
    feet(p, 200, 354, 64, ["#ffb347", "#e8822a"]);
    p.shape(ell(200, 210, 132, 124), ["#ffb347", "#e8822a"]);
    p.raw([[130, 170], [270, 180], [150, 280], [260, 270], [200, 300], [110, 230], [290, 230]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="4" fill="#c96a1a" opacity=".6"/>`).join(""));
    p.raw(`<path d="M86 160Q104 100 160 88Q150 112 170 116Q180 96 210 92Q206 112 230 110Q236 92 262 96Q300 112 318 156Q290 140 270 150Q252 134 230 146Q206 130 186 146Q160 130 140 148Q110 138 86 160Z" fill="#f4fbff" stroke="${ink}" stroke-width="5" stroke-linejoin="round" opacity=".95"/>`);
    p.shape(ell(200, 86, 12, 8), ["#6a8a3a", "#4a6a24"], { s: 1, w: 4 });
    p.shape(`M206 84C230 60 270 60 290 72C270 92 236 96 206 84Z`, ["#8fd957", "#4fae45"], { s: 3, w: 5 });
    p.raw(`<g fill="#bfe8ff"><path d="M330 280l6 14 14 6-14 6-6 14-6-14-14-6 14-6z"/><path d="M70 290l4 9 9 4-9 4-4 9-4-9-9-4 9-4z"/></g>`);
    face(p, 200, 212, { gap: 46, size: 0.88 });
    return p.svg();
  },
  /** スケートぐつ */
  sukeetii() {
    const ink = "#2a3448", p = pen(ink);
    p.raw(`<g fill="#bfe8ff"><path d="M330 90l6 14 14 6-14 6-6 14-6-14-14-6 14-6z"/><path d="M60 120l4 9 9 4-9 4-4 9-4-9-9-4 9-4z"/></g>`);
    p.shape(rect(118, 300, 18, 30, 4), ["#e3e8ef", "#aab4c3"], { s: 1, w: 5 });
    p.shape(rect(292, 300, 18, 30, 4), ["#e3e8ef", "#aab4c3"], { s: 1, w: 5 });
    p.shape(`M90 322H330Q362 322 362 300L374 300Q376 338 334 340H90Z`, ["#f2f5f9", "#9aa6b6"], { s: 2, w: 6 });
    p.shape(`M118 76H222Q236 76 236 92V206Q306 214 334 246Q352 268 342 304H104Q94 304 94 292V100Q94 76 118 76Z`, ["#ffffff", "#e3e8ef"]);
    p.line("M222 104L238 120M222 134L238 150M222 164L238 180M222 120L238 104M222 150L238 134M222 180L238 164", 4, "#e0566a");
    p.shape(rect(90, 72, 150, 26, 10), ["#ff8ab0", "#e05a8a"], { s: 2, w: 5 });
    face(p, 158, 196, { gap: 32, size: 0.78 });
    return p.svg();
  },
  /** 花火玉 */
  hanabin() {
    const ink = "#3a1a0a", p = pen(ink);
    p.raw(Array.from({ length: 16 }, (_, i) => { const a = (i / 16) * Math.PI * 2, c = ["#ff6b8a", "#ffd84a", "#6ad1ff", "#9a7cff"][i % 4]; return `<path d="M${200 + 150 * Math.cos(a)} ${206 + 150 * Math.sin(a)}L${200 + 186 * Math.cos(a)} ${206 + 186 * Math.sin(a)}" stroke="${c}" stroke-width="10" stroke-linecap="round"/><circle cx="${200 + 196 * Math.cos(a)}" cy="${206 + 196 * Math.sin(a)}" r="6" fill="${c}"/>`; }).join(""));
    p.line("M200 96Q206 60 236 46", 7);
    p.raw(`<path d="M236 46l6-16 6 16 16 6-16 6-6 16-6-16-16-6z" fill="#ffd84a" stroke="#ff8a2a" stroke-width="3"/>`);
    feet(p, 200, 346, 60, ["#d9884a", "#a85a24"]);
    p.shape(ell(200, 210, 116), ["#e59a5a", "#b8642a"]);
    p.raw(`<path d="M96 180Q200 150 304 180M90 240Q200 270 310 240" fill="none" stroke="#8a4418" stroke-width="5" opacity=".45"/>`);
    face(p, 200, 206, { gap: 42, size: 0.86, cheek: "#ff6a6a" });
    return p.svg();
  },
  /** なわとび */
  nawatobii() {
    const ink = "#4a1a3a", P = ["#ff9ac6", "#e05a9a"], p = pen(ink);
    p.shape(rect(-14, 0, 28, 84, 12), ["#7cc4ff", "#3f8fe0"], { s: 2, t: "translate(120 260) rotate(30)" });
    p.shape(rect(-14, 0, 28, 84, 12), ["#7cc4ff", "#3f8fe0"], { s: 2, t: "translate(280 260) rotate(-30)" });
    p.shape(ell(200, 190, 140, 120), P);
    p.raw([110, 86, 62].map((r, i) => `<ellipse cx="200" cy="190" rx="${r + 26}" ry="${r}" fill="none" stroke="${ink}" stroke-width="5" opacity=".5"/><ellipse cx="200" cy="190" rx="${r + 26}" ry="${r}" fill="none" stroke="#fff" stroke-width="3" stroke-dasharray="14 20" opacity=".8"/>`).join(""));
    p.shape(ell(200, 190, 66, 54), ["#ffc4dc", "#ff8ab8"], { s: 4 });
    face(p, 200, 186, { gap: 30, size: 0.74 });
    return p.svg();
  },
  /** 水でっぽう */
  mizudeppon() {
    const ink = "#123a6b", B = ["#5cc8ff", "#2a8ae0"], p = pen(ink);
    p.raw(`<g fill="#a6e4ff" stroke="${ink}" stroke-width="4"><path d="M372 150q10 14 0 22q-10-8 0-22z"/><path d="M386 110q8 11 0 18q-8-7 0-18z"/><path d="M360 84q7 10 0 16q-7-6 0-16z"/></g>`);
    p.shape(rect(136, 70, 120, 84, 20), ["#e6f8ff", "#a6dcf5"], { s: 4 });
    p.raw(`<rect x="142" y="110" width="108" height="40" rx="12" fill="#5cc8ff" opacity=".75"/>`);
    p.shape(rect(320, 172, 52, 26, 8), ["#ffd84a", "#e8ae3a"], { s: 2, w: 5 });
    p.shape(`M150 250L134 330Q130 346 148 346H176Q192 346 196 330L210 250Z`, B, { s: 4 });
    p.shape(`M206 258Q236 262 232 292`, ["#ffd84a", "#e8ae3a"], { s: 1, w: 6 });
    p.shape(`M80 204Q80 150 134 150H300Q330 150 330 180V232Q330 254 306 254H130Q80 254 80 204Z`, B);
    face(p, 206, 196, { gap: 40, size: 0.8 });
    return p.svg();
  },

  /** クリスマスツリー */
  tsuriinon() {
    const ink = "#1f3a22", G = ["#5cc86a", "#2f8a3e"], p = pen(ink);
    p.shape(rect(150, 300, 100, 52, 12), ["#ff6b5c", "#d0302a"], { s: 3 });
    p.shape(poly([200, 170], [344, 310], [56, 310]), G, { s: 6 });
    p.shape(poly([200, 110], [316, 236], [84, 236]), G, { s: 6 });
    p.shape(poly([200, 60], [286, 168], [114, 168]), G, { s: 5 });
    p.line("M110 218Q200 250 300 210M92 296Q200 330 314 284", 5, "#ffd84a", { op: 0.9 });
    p.raw([[150, 150, "#ff6b8a"], [252, 140, "#6ad1ff"], [120, 222, "#ffd84a"], [286, 230, "#ff6b8a"], [96, 290, "#6ad1ff"], [310, 296, "#ffd84a"]].map(([x, y, c]) => `<circle cx="${x}" cy="${y}" r="11" fill="${c}" stroke="${ink}" stroke-width="4"/>`).join(""));
    const star = poly(...[...Array(10)].map((_, i) => { const r = i % 2 ? 16 : 36, a = (i / 10) * Math.PI * 2 - Math.PI / 2; return [200 + r * Math.cos(a), 54 + r * Math.sin(a)]; }));
    p.shape(star, ["#ffe14a", "#f3b51f"], { s: 3, w: 5 });
    face(p, 200, 254, { gap: 40, size: 0.8 });
    return p.svg();
  },
  /** 門松 */
  kadomatsun() {
    const ink = "#2a3a1a", B = ["#8ed66a", "#4f9a3a"], p = pen(ink);
    p.raw(`<g fill="#2f6a3a" stroke="${ink}" stroke-width="4"><path d="M86 214Q50 190 60 150Q90 170 104 200Z"/><path d="M314 214Q350 190 340 150Q310 170 296 200Z"/><path d="M96 230Q60 230 44 204Q80 200 108 214Z"/><path d="M304 230Q340 230 356 204Q320 200 292 214Z"/></g>`);
    const bamboo = (x, top) => { p.shape(`M${x - 26} 240V${top + 22}L${x + 26} ${top}V240Z`, B, { s: 4 }); p.shape(`M${x - 26} ${top + 22}L${x + 26} ${top}L${x + 18} ${top + 14}L${x - 18} ${top + 32}Z`, ["#f6ffe0", "#d6eaa6"], { s: 1, w: 4 }); p.line(`M${x - 26} ${top + 80}Q${x} ${top + 70} ${x + 26} ${top + 72}`, 4, ink, { op: 0.6 }); };
    bamboo(146, 110); bamboo(254, 110); bamboo(200, 54);
    p.shape(`M96 220H304L290 346H110Z`, ["#e6c27a", "#b88a3e"]);
    p.line("M98 244H302M106 324H294", 9, ink); p.line("M98 244H302M106 324H294", 4, "#c0392b");
    face(p, 200, 280, { gap: 44, size: 0.8 });
    return p.svg();
  },
  /** プレゼント */
  purezenta() {
    const ink = "#4a1418", R = ["#ff6b8a", "#d63a5a"], Y = ["#ffe14a", "#f3b51f"], p = pen(ink);
    feet(p, 200, 352, 76, R);
    p.shape(rect(92, 160, 216, 180, 16), R);
    p.shape(rect(240, 160, 32, 180, 4), Y, { s: 2, w: 5 });
    p.shape(rect(76, 128, 248, 50, 12), ["#ff8aa4", "#e04a6a"], { s: 3 });
    p.shape(rect(240, 128, 32, 50, 4), Y, { s: 2, w: 5 });
    p.shape(ell(0, 0, 40, 22), Y, { s: 3, w: 5, t: "translate(222 106) rotate(-30)" });
    p.shape(ell(0, 0, 40, 22), Y, { s: 3, w: 5, t: "translate(290 106) rotate(30)" });
    p.shape(ell(256, 118, 16, 14), Y, { s: 2, w: 5 });
    face(p, 166, 250, { gap: 34, size: 0.8 });
    return p.svg();
  },
  /** 年がじょう */
  nengajoo() {
    const ink = "#3a2a2a", p = pen(ink);
    feet(p, 200, 352, 56, ["#ffffff", "#e6e6e0"]);
    p.shape(rect(96, 60, 208, 286, 14), ["#ffffff", "#f1ece2"], { t: "rotate(-4 200 200)" });
    p.raw(`<g transform="rotate(-4 200 200)"><rect x="242" y="78" width="44" height="52" rx="4" fill="#ff8a8a" stroke="${ink}" stroke-width="4"/><circle cx="264" cy="104" r="12" fill="#fff" opacity=".8"/><circle cx="150" cy="132" r="34" fill="#ff5a4a" stroke="${ink}" stroke-width="4"/><path d="M106 160Q150 140 194 160" stroke="#7cc4ff" stroke-width="6" fill="none"/><text x="200" y="316" font-size="28" font-weight="800" text-anchor="middle" fill="#d0302a" font-family="sans-serif">おめでとう</text></g>`);
    face(p, 200, 228, { gap: 40, size: 0.8 });
    return p.svg();
  },
  /** かがみもち */
  kagamimocchi() {
    const ink = "#3a2a1a", W = ["#ffffff", "#e9e5da"], p = pen(ink);
    p.shape(`M80 300H320L300 350H100Z`, ["#e6c27a", "#b88a3e"], { s: 3 });
    p.shape(ell(200, 344, 20, 10), ["#7a5a2a", "#5a3e18"], { s: 1, w: 4 });
    p.shape(`M60 296L200 268L340 296L200 318Z`, ["#ffffff", "#f1ece2"], { s: 2, w: 5 });
    p.line("M60 296L200 318L340 296", 5, "#e0244a");
    p.shape(ell(200, 248, 124, 56), W);
    p.shape(ell(200, 184, 94, 44), W);
    p.shape(ell(200, 128, 32, 28), ["#ffb347", "#e8822a"], { s: 3 });
    p.shape(`M206 104C226 86 256 88 268 98C252 112 228 114 206 104Z`, ["#8fd957", "#4fae45"], { s: 2, w: 4 });
    face(p, 200, 244, { gap: 46, size: 0.78 });
    return p.svg();
  },
  /** おせちの じゅうばこ */
  jubakon() {
    const ink = "#2a1010", R = ["#e0443a", "#a8221e"], K = ["#4a4050", "#241c28"], p = pen(ink);
    feet(p, 200, 352, 80, K);
    p.shape(rect(76, 238, 248, 104, 12), K);
    p.shape(rect(76, 138, 248, 106, 12), R);
    p.shape(rect(66, 96, 268, 50, 14), K, { s: 3 });
    p.line("M86 256H314M86 156H314", 4, "#f3c34a", { op: 0.9 });
    p.raw(`<path d="M260 290q14-18 28 0q-14 18-28 0z" fill="#f3c34a" stroke="${ink}" stroke-width="3"/><circle cx="130" cy="122" r="10" fill="#f3c34a"/><circle cx="270" cy="122" r="10" fill="#f3c34a"/>`);
    face(p, 200, 186, { gap: 46, size: 0.82, eye: "#1a0a0a" });
    return p.svg();
  },
  /** はごいた */
  hagoitan() {
    const ink = "#3a2412", p = pen(ink);
    p.raw(`<g transform="translate(336 88) rotate(20)"><path d="M0 0L-16 -50L0 -40L16 -50Z" fill="#ff6b8a" stroke="${ink}" stroke-width="4"/><path d="M0 0L-24 -36L-10 -40Z" fill="#6ad1ff" stroke="${ink}" stroke-width="4"/><path d="M0 0L24 -36L10 -40Z" fill="#ffd84a" stroke="${ink}" stroke-width="4"/><circle cx="0" cy="6" r="12" fill="#2a2a2a" stroke="${ink}" stroke-width="4"/></g>`);
    p.shape(rect(176, 270, 48, 84, 14), ["#e6c27a", "#b88a3e"], { s: 2 });
    p.shape(`M110 90Q110 50 200 50Q290 50 290 90V270Q290 290 270 290H130Q110 290 110 270Z`, ["#f2d6a0", "#c99a5a"]);
    p.shape(`M130 96Q130 72 200 72Q270 72 270 96V262H130Z`, ["#ff9ab8", "#e05a8a"], { s: 4, w: 5 });
    p.raw(`<g fill="#fff" opacity=".85"><circle cx="152" cy="230" r="10"/><circle cx="246" cy="110" r="8"/><circle cx="240" cy="236" r="12"/></g>`);
    face(p, 200, 168, { gap: 38, size: 0.8 });
    return p.svg();
  },
  /** ニットぼう */
  nittobon() {
    const ink = "#3a1a3a", P = ["#9a7cff", "#6a4ad8"], p = pen(ink);
    feet(p, 200, 352, 70, P);
    p.shape(`M76 270Q76 92 200 92Q324 92 324 270Z`, P);
    p.line("M86 200Q200 180 314 200M80 236Q200 216 320 236", 14, "#ffffff", { op: 0.85 });
    p.shape(rect(64, 252, 272, 80, 24), ["#ffc4dc", "#ff8ab8"]);
    p.raw(Array.from({ length: 11 }, (_, i) => `<path d="M${88 + i * 22.5} 260V324" stroke="${ink}" stroke-width="3" opacity=".35"/>`).join(""));
    p.shape(ell(200, 84, 40), ["#ffffff", "#e3e8ef"], { s: 4 });
    face(p, 200, 150, { gap: 44, size: 0.82 });
    return p.svg();
  },
  /** そり */
  sorin() {
    const ink = "#3a2412", W = ["#ff8a5c", "#d65a2a"], p = pen(ink);
    p.raw(`<g fill="#bfe8ff"><path d="M60 90l6 14 14 6-14 6-6 14-6-14-14-6 14-6z"/><path d="M330 70l4 9 9 4-9 4-4 9-4-9-9-4 9-4z"/></g>`);
    p.line("M60 330H300Q350 330 350 290Q350 270 330 270", 12); p.line("M60 330H300Q350 330 350 290Q350 270 330 270", 5, "#e3e8ef");
    p.line("M110 300V330M250 300V330", 10);
    p.line("M330 190Q370 150 380 110", 5, "#c0392b");
    p.shape(`M60 170H300Q340 170 340 210V270Q340 300 300 300H80Q60 300 60 280Z`, W);
    p.line("M76 214H320M76 254H320", 4, ink, { op: 0.35 });
    face(p, 196, 228, { gap: 44, size: 0.84 });
    return p.svg();
  },
  /** おでん */
  odenbu() {
    const ink = "#3a2a1a", p = pen(ink);
    p.raw(`<g fill="none" stroke="#ffb07a" stroke-width="7" stroke-linecap="round" opacity=".85"><path d="M110 70Q96 50 110 30Q124 10 110 -6"/><path d="M290 70Q276 50 290 30Q304 10 290 -6"/></g>`);
    p.line("M200 20V380", 10, ink); p.line("M200 20V380", 4, "#e6c27a");
    p.shape(poly([200, 40], [262, 120], [138, 120]), ["#9aa0a8", "#6a7078"], { s: 4 });
    p.raw(`<g fill="#4a4e56"><circle cx="190" cy="94" r="3"/><circle cx="214" cy="104" r="3"/><circle cx="196" cy="110" r="3"/></g>`);
    p.shape(ell(200, 210, 96, 74), ["#fff3d0", "#e6c88a"]);
    p.shape(rect(146, 300, 108, 52, 24), ["#f2b26a", "#c97a34"], { s: 3 });
    p.line("M160 316H240", 4, "#8a4a18", { op: 0.5 });
    face(p, 200, 206, { gap: 42, size: 0.84 });
    return p.svg();
  },
  /** 肉まん */
  nikumanma() {
    const ink = "#3a2a1a", p = pen(ink);
    p.raw(`<g fill="none" stroke="#c8d0dc" stroke-width="7" stroke-linecap="round"><path d="M150 70Q136 50 150 30"/><path d="M250 70Q236 50 250 30"/></g>`);
    p.shape(rect(70, 318, 260, 30, 6), ["#fff6e0", "#e8d8b0"], { s: 2, w: 5 });
    p.shape(`M66 320Q60 160 200 110Q340 160 334 320Z`, ["#ffffff", "#ece6da"]);
    p.raw(`<path d="M200 112Q186 140 168 150M200 112Q200 144 196 160M200 112Q214 140 232 150M200 112Q222 128 250 134M200 112Q178 128 150 134" fill="none" stroke="${ink}" stroke-width="4" stroke-linecap="round" opacity=".5"/>`);
    face(p, 200, 236, { gap: 50, size: 0.9 });
    return p.svg();
  },
  /** かしつき */
  kashitsukii() {
    const ink = "#1f3550", p = pen(ink);
    p.raw(`<g fill="none" stroke="#bfe8ff" stroke-width="10" stroke-linecap="round" opacity=".95"><path d="M200 72Q180 50 200 30Q220 10 200 -10"/><path d="M168 76Q150 60 162 40"/><path d="M232 76Q250 60 238 40"/></g>`);
    feet(p, 200, 352, 60, ["#e3e8ef", "#aab4c3"]);
    p.shape(rect(110, 84, 180, 260, 70), ["#ffffff", "#dfe6ee"]);
    p.shape(ell(200, 96, 30, 12), ["#9aa6b6", "#6a7686"], { s: 1, w: 5 });
    p.shape(rect(140, 236, 120, 80, 22), ["#d6f2ff", "#9fd6f5"], { s: 3, w: 5 });
    p.raw(`<rect x="146" y="270" width="108" height="40" rx="14" fill="#5cc8ff" opacity=".7"/>`);
    face(p, 200, 170, { gap: 40, size: 0.84 });
    return p.svg();
  },
  /** イルミネーション */
  iruminen() {
    const ink = "#2a2a4a", p = pen(ink);
    p.line("M30 60Q120 110 200 60Q280 10 370 60", 4, ink);
    p.raw([60, 110, 160, 240, 290, 340].map((x, i) => `<circle cx="${x}" cy="${i < 3 ? 72 + (i % 2) * 12 : 60 - (i % 2) * 14}" r="11" fill="${["#ff6b8a", "#6ad1ff", "#7af0a0", "#ffd84a", "#9a7cff", "#ff9a5c"][i]}" stroke="${ink}" stroke-width="4"/>`).join(""));
    const pts = [...Array(10)].map((_, i) => { const r = i % 2 ? 64 : 150, a = (i / 10) * Math.PI * 2 - Math.PI / 2; return [200 + r * Math.cos(a), 210 + r * Math.sin(a)]; });
    p.shape(poly(...pts), ["#fff38a", "#f6c430"], { s: 8 });
    p.raw(pts.map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="8" fill="${["#ff6b8a", "#6ad1ff", "#7af0a0"][i % 3]}" stroke="${ink}" stroke-width="3"/>`).join(""));
    face(p, 200, 214, { gap: 34, size: 0.8 });
    return p.svg();
  },
  /** 電気もうふ */
  moufun() {
    const ink = "#3a2a3a", p = pen(ink);
    p.line("M310 300Q350 300 356 340", 6, ink);
    p.shape(rect(330, 330, 44, 30, 8), ["#ffffff", "#dfe6ee"], { s: 2, w: 5 });
    p.shape(rect(56, 240, 288, 100, 30), ["#ff9a8a", "#e0605a"], { s: 4 });
    p.shape(rect(64, 160, 272, 100, 30), ["#ffb8a8", "#f07a6a"], { s: 4 });
    p.shape(rect(72, 84, 256, 96, 30), ["#ffd0c4", "#ff9a8a"]);
    p.raw(`<g stroke="#fff" stroke-width="5" opacity=".5"><path d="M72 120H328M72 150H328M140 84V180M260 84V180"/></g>`);
    p.raw(`<rect x="72" y="84" width="256" height="96" rx="30" fill="none" stroke="${ink}" stroke-width="7"/>`);
    face(p, 200, 128, { gap: 40, size: 0.78 });
    return p.svg();
  },
  /** じょせつ車 */
  josetsun() {
    const ink = "#2a2a2a", O = ["#ffb347", "#e8822a"], p = pen(ink);
    p.raw(`<g fill="#ffffff" stroke="#9fc6e8" stroke-width="4"><circle cx="60" cy="110" r="22"/><circle cx="28" cy="160" r="16"/><circle cx="84" cy="66" r="14"/><circle cx="40" cy="70" r="10"/></g>`);
    p.shape(ell(150, 320, 34), ["#5c5f6a", "#2e3038"], { s: 3 }); p.shape(ell(300, 320, 34), ["#5c5f6a", "#2e3038"], { s: 3 });
    p.shape(rect(120, 220, 230, 90, 14), O);
    p.shape(`M150 220V110Q150 92 168 92H300Q326 92 330 116L346 220Z`, O);
    p.shape(`M176 112H292Q306 112 310 126L318 168H176Z`, ["#d6f2ff", "#8fcff5"], { s: 4, w: 5 });
    p.shape(`M54 200Q90 210 112 250L112 334Q70 330 40 316Q60 270 54 200Z`, ["#e3e8ef", "#8e99ab"], { s: 4 });
    p.shape(ell(130, 270, 22, 30), ["#e3e8ef", "#8e99ab"], { s: 2, w: 5 });
    face(p, 246, 254, { gap: 38, size: 0.74 });
    return p.svg();
  },

};

