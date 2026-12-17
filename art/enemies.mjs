// 練習で出会う相手。いたずら好きだが、こわくない見た目にする。
const VIEW = "20 20 360 360";
const wrap = (d, b) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${VIEW}"><defs>${d}</defs>${b}</svg>`;
const shade = (id, d, hi, lo, ink, extra = "") =>
  [`<clipPath id="${id}"><path d="${d}"/></clipPath>`, `<path d="${d}" fill="${lo}"/><g clip-path="url(#${id})"><path d="${d}" fill="${hi}" transform="translate(-12 -14)"/>${extra}</g><path d="${d}" fill="none" stroke="${ink}" stroke-width="7" stroke-linejoin="round"/>`];
const face = (x, y, gap, ink, mouth) =>
  [-1, 1].map((s) => `<ellipse cx="${x + s * gap}" cy="${y}" rx="12" ry="15" fill="${ink}"/><circle cx="${x + s * gap - 4}" cy="${y - 6}" r="4.6" fill="#fff"/><path d="M${x + s * (gap + 20)} ${y - 33}L${x + s * (gap - 14)} ${y - 21}" stroke="${ink}" stroke-width="7" stroke-linecap="round"/>`).join("") +
  `<path d="${mouth}" fill="none" stroke="${ink}" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>`;

export const enemies = {
  moyan() {
    const ink = "#4c4180";
    const d = "M112 318C70 322 44 290 56 256C32 232 44 186 84 182C82 134 130 106 168 124C190 84 258 88 272 132C318 124 350 164 334 204C366 226 362 280 324 290C314 324 270 336 246 316C222 340 176 340 158 318C146 326 126 326 112 318Z";
    const [a, b] = shade("a", d, "#b9aef0", "#9486da", ink);
    return wrap(a, b + `<path d="M92 226C92 210 104 200 118 202M286 168C300 168 308 178 306 190" fill="none" stroke="#e0daff" stroke-width="9" stroke-linecap="round"/><ellipse cx="138" cy="254" rx="18" ry="10" fill="#ff8fc0" opacity=".5"/><ellipse cx="268" cy="254" rx="18" ry="10" fill="#ff8fc0" opacity=".5"/>` + face(203, 224, 42, "#33295f", "M184 258Q203 244 222 258"));
  },
  goturou() {
    const ink = "#4b4a5c";
    const d = "M122 130L176 92L246 98L304 140L336 214L326 290L278 334L132 336L78 296L64 226Z";
    const foot = (x) => `<ellipse cx="${x}" cy="338" rx="32" ry="17" fill="#9291a6" stroke="${ink}" stroke-width="7"/>`;
    const [a, b] = shade("a", d, "#c3c2d3", "#9a99b0", ink, `<path d="M120 60H320V150C292 168 280 138 258 152C238 166 226 134 204 146C184 158 172 132 152 146C136 156 124 146 118 130Z" fill="#84cf6a"/>`);
    return wrap(a, foot(146) + foot(258) + b + `<path d="M296 226L276 246L290 264L274 286M104 272L122 284L116 302" fill="none" stroke="#7f7e95" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>` + face(200, 222, 44, "#2f2e40", "M176 262H190L200 252L210 262H224"));
  },
  kinoppe() {
    const ink = "#6b2f55";
    const body = "M138 214C126 262 122 306 146 330C172 350 228 350 254 330C278 306 274 262 262 214Z";
    const cap = "M200 62C286 62 346 124 348 188C350 226 300 236 200 236C100 236 50 226 52 188C54 124 114 62 200 62Z";
    const spot = (x, y, r) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#ffe3f1"/>`;
    const [a, b] = shade("a", body, "#fff3e3", "#f0d6bd", ink);
    const [c, d] = shade("b", cap, "#ea7fb4", "#cf5c97", ink, spot(124, 150, 25) + spot(212, 118, 30) + spot(292, 166, 24) + spot(178, 204, 15) + spot(70, 206, 16) + spot(330, 222, 14));
    return wrap(a + c, b + d + `<ellipse cx="150" cy="302" rx="14" ry="8" fill="#ff8f9d" opacity=".5"/><ellipse cx="250" cy="302" rx="14" ry="8" fill="#ff8f9d" opacity=".5"/>` + face(200, 280, 30, "#4a1f3a", "M186 310Q200 320 214 306"));
  },
};
