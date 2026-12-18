/** ホーム画面のきせかえ。いつもの（空と草原）・かっこいい（夜の岩場）・かわいい（おかしの丘） */
export type Theme = "standard" | "cool" | "cute";
export const THEMES: { id: Theme; name: string }[] = [
  { id: "standard", name: "いつもの" },
  { id: "cool", name: "かっこいい" },
  { id: "cute", name: "かわいい" },
];

// 星の場所は毎回同じにする（ちらつかないように）
const STARS = Array.from({ length: 46 }, (_, i) => ({ x: (i * 263 + 71) % 1180, y: (i * 137 + 29) % 300 - 40, r: i % 7 === 0 ? 2.6 : i % 3 === 0 ? 1.8 : 1.2 }));

export function CoolBackdrop() {
  return (
    <svg className="sky cool" viewBox="0 0 1180 560" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
      <defs>
        <linearGradient id="cool-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#070b22" />
          <stop offset=".6" stopColor="#1b2160" />
          <stop offset="1" stopColor="#3a2f86" />
        </linearGradient>
        <radialGradient id="cool-moon">
          <stop offset=".55" stopColor="#fff6cf" />
          <stop offset=".62" stopColor="#fff6cf" stopOpacity=".35" />
          <stop offset="1" stopColor="#fff6cf" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="cool-ring">
          <stop offset=".5" stopColor="#4fe0ff" stopOpacity="0" />
          <stop offset=".8" stopColor="#4fe0ff" stopOpacity=".55" />
          <stop offset="1" stopColor="#4fe0ff" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect y="-900" width="1180" height="901" fill="#070b22" />
      <rect width="1180" height="560" fill="url(#cool-sky)" />
      <g fill="#fff">
        {STARS.map((s, i) => (
          <circle key={i} cx={s.x} cy={s.y} r={s.r} className={i % 5 === 0 ? "twinkle" : undefined} style={{ animationDelay: `${(i % 4) * 0.6}s` }} />
        ))}
      </g>
      <circle cx="930" cy="96" r="88" fill="url(#cool-moon)" />
      <path d="M0 300 110 210 190 262 300 150 400 250 470 205 590 290 700 175 790 240 880 160 1000 260 1090 205 1180 255V560H0Z" fill="#232a63" />
      <path d="M0 300 110 210 190 262 300 150 400 250 470 205 590 290 700 175 790 240 880 160 1000 260 1090 205 1180 255" fill="none" stroke="#6f7dff" strokeOpacity=".45" strokeWidth="3" />
      <path d="M0 375 140 320 260 352 380 300 520 350 660 318 800 356 950 305 1180 352V560H0Z" fill="#161b45" />
      <g className="crystals">
        <path d="M120 410 140 330 160 410Z M150 410 172 360 188 410Z" fill="#4fe0ff" fillOpacity=".75" />
        <path d="M1010 420 1034 322 1058 420Z M1046 420 1064 372 1080 420Z" fill="#b57bff" fillOpacity=".75" />
        <path d="M300 440 314 392 328 440Z" fill="#b57bff" fillOpacity=".6" />
        <path d="M860 446 876 398 892 446Z" fill="#4fe0ff" fillOpacity=".6" />
      </g>
      <path d="M0 430C300 400 880 400 1180 430V560H0Z" fill="#0d1130" />
      <ellipse cx="590" cy="500" rx="220" ry="40" fill="url(#cool-ring)" />
      <ellipse cx="590" cy="500" rx="150" ry="24" fill="none" stroke="#4fe0ff" strokeOpacity=".7" strokeWidth="3" />
    </svg>
  );
}

const SPARKS = [
  [140, 90, "h"], [330, 40, "s"], [470, 130, "h"], [690, 60, "s"], [820, 150, "h"], [1040, 70, "s"], [240, 210, "s"], [980, 220, "h"], [60, 250, "s"], [1120, 170, "h"],
] as const;

export function CuteBackdrop() {
  return (
    <svg className="sky cute" viewBox="0 0 1180 560" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
      <defs>
        <linearGradient id="cute-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ffc9e3" />
          <stop offset=".7" stopColor="#fff1f8" />
        </linearGradient>
        <pattern id="cute-dots" width="34" height="34" patternUnits="userSpaceOnUse">
          <circle cx="8" cy="8" r="5" fill="#fff" fillOpacity=".6" />
          <circle cx="25" cy="25" r="5" fill="#fff" fillOpacity=".6" />
        </pattern>
      </defs>
      <rect y="-900" width="1180" height="901" fill="#ffc9e3" />
      <rect width="1180" height="560" fill="url(#cute-sky)" />
      <g fill="none" strokeWidth="16" strokeLinecap="round" opacity=".55">
        <path d="M640 330a250 250 0 0 1 500 0" stroke="#ff9ec4" />
        <path d="M656 330a234 234 0 0 1 468 0" stroke="#ffd36e" />
        <path d="M672 330a218 218 0 0 1 436 0" stroke="#9fe3c4" />
        <path d="M688 330a202 202 0 0 1 404 0" stroke="#a8c8ff" />
      </g>
      <g>
        {SPARKS.map(([x, y, k], i) =>
          k === "h" ? (
            <path key={i} className="twinkle" style={{ animationDelay: `${(i % 4) * 0.5}s` }} transform={`translate(${x} ${y}) scale(.9)`} d="M0 10C-7 4.5-10 1-10-3c0-3 2.5-5.5 5.5-5.5 2 0 3.5 1 4.5 2.6 1-1.6 2.5-2.6 4.5-2.6 3 0 5.5 2.5 5.5 5.5 0 4-3 7.5-10 13Z" fill="#ff8fb8" />
          ) : (
            <path key={i} className="twinkle" style={{ animationDelay: `${(i % 4) * 0.5}s` }} transform={`translate(${x} ${y})`} d="M0-12 3-3 12 0 3 3 0 12-3 3-12 0-3-3Z" fill="#ffc94a" />
          ),
        )}
      </g>
      <g fill="#fff" transform="translate(0 60)">
        <path d="M150 112a30 30 0 0 1 55-16a39 39 0 0 1 71 7a27 27 0 0 1 9 51H150a21 21 0 0 1 0-42Z" />
        <path d="M520 52a24 24 0 0 1 44-13a31 31 0 0 1 57 6a21 21 0 0 1 7 40H520a16 16 0 0 1 0-33Z" />
      </g>
      <path d="M0 300C180 210 330 220 520 295C720 215 930 200 1180 290V560H0Z" fill="#ffd3e6" />
      <path d="M0 370C240 300 420 345 620 362C820 380 1000 315 1180 345V560H0Z" fill="#ffb6d3" />
      <path d="M0 370C240 300 420 345 620 362C820 380 1000 315 1180 345V560H0Z" fill="url(#cute-dots)" />
      <path d="M0 440C300 390 860 390 1180 440V560H0Z" fill="#f79cc2" />
      <g>
        {[90, 260, 930, 1100].map((x, i) => (
          <g key={x} transform={`translate(${x} ${430 + (i % 2) * 18})`}>
            {[0, 72, 144, 216, 288].map((a) => (
              <circle key={a} cx={Math.cos((a * Math.PI) / 180) * 9} cy={Math.sin((a * Math.PI) / 180) * 9} r="7" fill="#fff" />
            ))}
            <circle r="6" fill="#ffd36e" />
          </g>
        ))}
      </g>
    </svg>
  );
}
