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

export const THINGS = {
  /** ねじのロボット */
  nejineji: { name: "ネジネジ", element: "tetsu", from: "ねじ", draw() {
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
  } },
  /** えんぴつ */
  enpitsun: { name: "エンピツン", element: "kusa", from: "えんぴつ", draw() {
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
  } },
  /** けしゴム */
  keshikeshi: { name: "ケシケシ", element: "kami", from: "けしゴム", draw() {
    const ink = "#4a5361", p = pen(ink);
    feet(p, 200, 354, 52, ["#ffffff", "#dfe4ea"]);
    p.shape(rect(96, 150, 208, 200, 30), ["#ffffff", "#e5e9ef"]);
    p.shape(rect(90, 214, 220, 104, 8), ["#7cc4ff", "#4a9de6"]);
    p.raw(`<path d="M90 252H310" stroke="#fff" stroke-width="10" opacity=".9"/>`);
    p.line("M110 286H290", 5, ink, { op: 0.4 });
    arms(p, 200, 260, 120, ["#ffffff", "#dfe4ea"], 45);
    face(p, 200, 176, { gap: 48 });
    return p.svg();
  } },
  /** でんきゅう */
  pikaryu: { name: "ヒカリュウ", element: "denki", from: "でんきゅう", draw() {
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
  } },
  /** やかん */
  yakanta: { name: "ヤカンタ", element: "honoo", from: "やかん", draw() {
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
  } },
  /** かさ */
  kasappa: { name: "カサッパ", element: "mizu", from: "かさ", draw() {
    const ink = "#264f7a", p = pen(ink);
    p.line("M200 260V330Q200 356 226 356Q248 356 248 334", 14, ink); p.line("M200 260V330Q200 356 226 356Q248 356 248 334", 6, "#ffd36b");
    p.shape(`M40 236C48 126 120 70 200 70C280 70 352 126 360 236Q330 214 300 236Q270 214 240 236Q220 216 200 236Q180 216 160 236Q130 214 100 236Q70 214 40 236Z`, ["#7fd0ff", "#3e9fe6"]);
    p.line("M200 76Q150 140 160 234", 5, ink, { op: 0.35 }); p.line("M200 76Q250 140 240 234", 5, ink, { op: 0.35 });
    p.line("M200 70V48", 9);
    p.raw(`<path d="M86 300C90 290 96 284 96 278C96 284 102 290 106 300C106 310 86 310 86 300Z" fill="#7fd0ff"/><path d="M300 314C304 304 310 298 310 292C310 298 316 304 320 314C320 324 300 324 300 314Z" fill="#7fd0ff"/>`);
    face(p, 200, 168, { gap: 52 });
    return p.svg();
  } },
  /** せんぷうき */
  puuwan: { name: "プーワン", element: "kaze", from: "せんぷうき", draw() {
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
  } },
  /** こおり */
  kooritto: { name: "コオリット", element: "koori", from: "こおり", draw() {
    const ink = "#2f6a8f", p = pen(ink);
    feet(p, 200, 354, 50, ["#dff6ff", "#a8dcf2"]);
    p.shape(`M110 140L290 140L320 170L320 330L290 350L110 350L80 330L80 170Z`, ["#eefbff", "#b6e3f5"]);
    p.raw(`<path d="M100 164L292 160" stroke="#fff" stroke-width="10" stroke-linecap="round" opacity=".9"/><path d="M296 190V300" stroke="#fff" stroke-width="8" stroke-linecap="round" opacity=".8"/>`);
    p.line("M80 170L110 160L290 160L320 170", 4, ink, { op: 0.35 });
    arms(p, 200, 270, 136, ["#dff6ff", "#a8dcf2"], 40);
    p.raw(`<g stroke="#ffffff" stroke-width="6" stroke-linecap="round"><path d="M314 110V80M300 95H328M304 85L324 105M324 85L304 105"/></g>`);
    face(p, 200, 236, { gap: 50, eye: "#1f3c55", cheek: "#ff9fb8" });
    return p.svg();
  } },
  /** はさみ */
  chokin: { name: "チョッキン", element: "tetsu", from: "はさみ", draw() {
    const ink = "#3a4250", p = pen(ink);
    p.shape(`M196 170L150 58C146 48 158 42 164 50L212 166Z`, ["#eef2f7", "#b3bdcb"]);
    p.shape(`M204 170L250 58C254 48 242 42 236 50L188 166Z`, ["#eef2f7", "#b3bdcb"]);
    p.shape(`M200 176C120 176 96 230 110 280C124 330 186 330 196 284L200 250L204 284C214 330 276 330 290 280C304 230 280 176 200 176Z`, ["#ffb066", "#f2862e"]);
    p.raw(`<ellipse cx="152" cy="274" rx="26" ry="22" fill="#fff4e6" stroke="${ink}" stroke-width="5"/><ellipse cx="248" cy="274" rx="26" ry="22" fill="#fff4e6" stroke="${ink}" stroke-width="5"/>`);
    p.shape(ell(200, 172, 12), ["#ffd84a", "#f2b632"], { s: 3, w: 5 });
    feet(p, 200, 346, 44, ["#ffb066", "#f2862e"]);
    face(p, 200, 210, { gap: 40, size: 0.9 });
    return p.svg();
  } },
  /** じしゃく */
  jishakku: { name: "ジシャック", element: "denki", from: "じしゃく", draw() {
    const ink = "#5a2430", p = pen(ink);
    p.shape(`M96 340V190C96 110 150 66 200 66C250 66 304 110 304 190V340H236V196C236 168 222 150 200 150C178 150 164 168 164 196V340Z`, ["#ff7a7a", "#e0454f"]);
    p.shape(rect(96, 292, 68, 52, 6), ["#eef2f7", "#b3bdcb"]);
    p.shape(rect(236, 292, 68, 52, 6), ["#eef2f7", "#b3bdcb"]);
    p.raw(`<g fill="none" stroke="#ffcf3a" stroke-width="8" stroke-linecap="round"><path d="M70 350Q56 336 70 322"/><path d="M330 350Q344 336 330 322"/></g>`);
    face(p, 200, 104, { gap: 40, size: 0.85 });
    return p.svg();
  } },
  /** 本 */
  hondoku: { name: "ホンドク", element: "kami", from: "本", draw() {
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
  } },
  /** うえきばち */
  hachiuemon: { name: "ハチウエモン", element: "tsuchi", from: "うえきばち", draw() {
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
  } },
};

/** 属性。強さの差はつけない（どのモンスターでも、ダメージは同じ） */
export const ELEMENTS = {
  honoo: { name: "{炎|ほのお}", color: "#f26b4a" },
  mizu: { name: "水", color: "#3e9fe6" },
  kusa: { name: "草", color: "#5cb84a" },
  denki: { name: "でんき", color: "#f2b632" },
  tetsu: { name: "てつ", color: "#8e99ab" },
  kaze: { name: "{風|かぜ}", color: "#4fc4b0" },
  koori: { name: "{氷|こおり}", color: "#7ccbea" },
  tsuchi: { name: "{土|つち}", color: "#b5764a" },
  kami: { name: "{紙|かみ}", color: "#9a86e6" },
};
