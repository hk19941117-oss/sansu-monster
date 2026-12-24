/**
 * 冒険の せかいちず。海にうかぶ大陸に、ダンジョンの目じるし（塔・洞くつ・森…）を置き、道でつなぐ。
 * 絵はすべて SVG（こい色の太い線＋ベタぬり）。座標は 600×600。
 */
import type { ReactNode } from "react";

const INK = "#1c1219";
const S = { stroke: INK, strokeWidth: 3, strokeLinejoin: "round" as const, strokeLinecap: "round" as const };

/** ダンジョンの場所（大陸の上の座標） */
export const SPOTS: Record<string, [number, number]> = {
  kuku: [118, 470],
  gyaku: [210, 528],
  warizan: [305, 470],
  amari: [392, 528],
  nanju: [480, 450],
  tashizan: [430, 345],
  hikizan: [505, 245],
  tani: [385, 205],
  tokei: [265, 265],
  mix: [165, 160],
  ura: [520, 78],
  "m-kake2": [118, 462],
  "m-shotashi": [225, 535],
  "m-bunsu": [330, 458],
  "m-oki": [455, 520],
  "m-jikan": [505, 395],
  "m-waru10": [385, 330],
  "m-menseki": [255, 300],
  "m-shokake": [150, 185],
  "m-showari": [325, 160],
  "m-mirai": [470, 140],
};

/** 目じるしの絵（まん中が 0,0、高さ およそ 70） */
export function Landmark({ id, color }: { id: string; color: string }): ReactNode {
  switch (id) {
    case "kuku": // 塔
      return (
        <g>
          <path d="M-14 22V-24H14V22Z" fill="#e3dac2" {...S} />
          <path d="M-18 -24H18V-34H12V-29H6V-34H-6V-29H-12V-34H-18Z" fill="#cfc4a8" {...S} />
          <path d="M-6 22V8C-6 2 6 2 6 8V22Z" fill="#5a3b2a" {...S} />
          <path d="M-4 -14H4V-6H-4Z" fill="#2a2440" {...S} strokeWidth={2} />
          <path d="M0 -34V-46L12 -42L0 -38" fill={color} {...S} strokeWidth={2.5} />
        </g>
      );
    case "gyaku": // 洞くつ
      return (
        <g>
          <path d="M-32 22C-30 -6 -16 -26 0 -26S30 -6 32 22Z" fill="#a8967c" {...S} />
          <path d="M-14 22V6C-14 -6 14 -6 14 6V22Z" fill="#1c1626" {...S} />
          <path d="M-22 -2L-14 -10M18 -6L24 0" fill="none" {...S} strokeWidth={2.5} />
          <circle cx="-4" cy="10" r="2.5" fill={color} />
          <circle cx="5" cy="10" r="2.5" fill={color} />
        </g>
      );
    case "warizan": // 森
      return (
        <g>
          {[-18, 18, 0].map((x, i) => (
            <g key={i} transform={`translate(${x} ${i === 2 ? 6 : 0})`}>
              <path d="M-3 22V8H3V22Z" fill="#8a5a36" {...S} strokeWidth={2.5} />
              <path d="M0 -26L16 8H-16Z" fill={i === 2 ? "#3a9a44" : "#2e7d34"} {...S} />
            </g>
          ))}
        </g>
      );
    case "amari": // 谷
      return (
        <g>
          <path d="M-34 22L-24 -18L-10 -10L-4 22Z" fill="#b98a5a" {...S} />
          <path d="M34 22L24 -18L10 -10L4 22Z" fill="#a8774a" {...S} />
          <path d="M-4 22L0 4L4 22Z" fill="#5ab4f0" {...S} strokeWidth={2} />
          <path d="M-20 -6L-14 0M20 -4L14 2" fill="none" stroke={color} strokeWidth="3" strokeLinecap="round" />
        </g>
      );
    case "nanju": // 山
      return (
        <g>
          <path d="M-34 22L-8 -28L6 -8L14 -18L36 22Z" fill="#a8693e" {...S} />
          <path d="M-8 -28L-16 -12L-8 -14L-2 -6L0 -18Z" fill="#e8d8b0" {...S} strokeWidth={2} />
        </g>
      );
    case "tashizan": // 川と はし
      return (
        <g>
          <path d="M-34 10C-18 0 -6 20 10 8S30 0 34 6V22H-34Z" fill="#5ab4f0" {...S} />
          <path d="M-20 4C-10 -16 10 -16 20 4" fill="none" {...S} strokeWidth={6} />
          <path d="M-20 4C-10 -16 10 -16 20 4" fill="none" stroke="#c8955a" strokeWidth="3" />
          <path d="M-14 -2V8M0 -8V6M14 -2V8" {...S} strokeWidth={2} />
        </g>
      );
    case "hikizan": // 雪山
      return (
        <g>
          <path d="M-34 22L-4 -30L34 22Z" fill="#9fb4d8" {...S} />
          <path d="M-4 -30L-16 -10L-8 -12L-2 -4L4 -12L10 -10Z" fill="#fff" {...S} strokeWidth={2.5} />
        </g>
      );
    case "tani": // 工場
      return (
        <g>
          <path d="M-30 22V-4L-14 -14V-4L2 -14V-4L18 -14V22Z" fill="#b9c3d6" {...S} />
          <path d="M20 22V-30H30V22Z" fill="#8a93a8" {...S} />
          <path d="M22 -34C24 -42 32 -40 34 -46" fill="none" stroke="#cfd6e2" strokeWidth="4" strokeLinecap="round" />
          <circle cx="-6" cy="8" r="7" fill={color} {...S} strokeWidth={2.5} />
          <circle cx="-6" cy="8" r="2.5" fill={INK} />
        </g>
      );
    case "tokei": // 図書館と時計
      return (
        <g>
          <path d="M-30 -10L0 -30L30 -10Z" fill="#8a74dc" {...S} />
          <path d="M-26 22V-10H26V22Z" fill="#ece4d0" {...S} />
          <path d="M-18 22V-4M-6 22V-4M6 22V-4M18 22V-4" {...S} strokeWidth={2.5} />
          <circle cx="0" cy="-18" r="6" fill="#fff" {...S} strokeWidth={2} />
          <path d="M0 -18V-22M0 -18L3 -16" {...S} strokeWidth={1.5} />
        </g>
      );
    case "mix": // 城
      return (
        <g>
          <path d="M-30 22V-14H-18V22ZM18 22V-14H30V22Z" fill="#e3dac2" {...S} />
          <path d="M-18 22V-4H18V22Z" fill="#ece4d0" {...S} />
          <path d="M-33 -14L-24 -34L-15 -14ZM15 -14L24 -34L33 -14Z" fill="#3d6fd8" {...S} />
          <path d="M-10 -4V-20H10V-4Z" fill="#ece4d0" {...S} />
          <path d="M-13 -20L0 -42L13 -20Z" fill="#3d6fd8" {...S} />
          <path d="M0 -42V-52L10 -48L0 -45" fill="#e8483a" {...S} strokeWidth={2} />
          <path d="M-6 22V12C-6 6 6 6 6 12V22Z" fill="#5a3b2a" {...S} strokeWidth={2.5} />
        </g>
      );
    case "ura": // まぼろしの迷宮
      return (
        <g>
          <path d="M-30 22V-12L-20 -20V-6H-10V-24L0 -32L10 -24V-6H20V-20L30 -12V22Z" fill="#4a3a6a" {...S} />
          <path d="M-8 22V6C-8 -2 8 -2 8 6V22Z" fill="#1c1626" {...S} />
          <circle cx="0" cy="-14" r="4" fill="#b98cff" {...S} strokeWidth={2} />
        </g>
      );
    case "m-kake2": // 火山
      return (
        <g>
          <path d="M-36 22L-12 -20H12L36 22Z" fill="#7a4a3a" {...S} />
          <path d="M-12 -20C-6 -14 6 -14 12 -20L6 -10C2 -6 -2 -6 -6 -10Z" fill="#ff6a3a" {...S} strokeWidth={2} />
          <path d="M-6 -24C-10 -36 2 -34 0 -44C8 -36 10 -30 6 -24" fill="#ffb84a" {...S} strokeWidth={2} />
        </g>
      );
    case "m-shotashi": // 浜辺
      return (
        <g>
          <path d="M-34 22C-20 8 20 8 34 22Z" fill="#f2d890" {...S} />
          <path d="M-2 18C0 0 2 -14 8 -24" fill="none" {...S} strokeWidth={5} />
          <path d="M-2 18C0 0 2 -14 8 -24" fill="none" stroke="#a8693e" strokeWidth="2.4" />
          <path d="M8 -24C-6 -30 -16 -24 -20 -14C-8 -20 0 -20 8 -24ZM8 -24C20 -32 30 -24 32 -14C22 -20 14 -22 8 -24ZM8 -24C8 -36 18 -40 24 -38C18 -34 12 -30 8 -24Z" fill="#3a9a44" {...S} strokeWidth={2.5} />
        </g>
      );
    case "m-bunsu": // 花園
      return (
        <g>
          <path d="M-32 22C-24 6 24 6 32 22Z" fill="#6ac85a" {...S} />
          {[
            [-16, 6, "#ff7da0"],
            [0, -2, "#ffe45c"],
            [16, 6, "#ff9a3a"],
            [-6, 12, "#b98cff"],
            [10, 14, "#ff7da0"],
          ].map(([x, y, c], i) => (
            <g key={i} transform={`translate(${x} ${y})`}>
              {[0, 72, 144, 216, 288].map((a) => (
                <circle key={a} cx={Math.cos((a * Math.PI) / 180) * 4.5} cy={Math.sin((a * Math.PI) / 180) * 4.5} r="3.6" fill={c as string} stroke={INK} strokeWidth="1.2" />
              ))}
              <circle r="2.4" fill="#fff6c0" />
            </g>
          ))}
        </g>
      );
    case "m-oki": // 砂漠
      return (
        <g>
          <path d="M-36 22C-24 0 -6 0 4 22ZM-6 22C6 4 26 4 36 22Z" fill="#e8c27a" {...S} />
          <path d="M14 22V-14C14 -20 22 -20 22 -14V22ZM14 -2H8V-10C8 -14 12 -14 12 -10ZM22 4H28V-6C28 -10 24 -10 24 -6" fill="#4fae3e" {...S} strokeWidth={2.5} />
          <circle cx="-24" cy="-22" r="8" fill="#ffd84a" {...S} strokeWidth={2.5} />
        </g>
      );
    case "m-jikan": // 時の神殿
      return (
        <g>
          <path d="M-32 -12L0 -32L32 -12Z" fill="#f2c14a" {...S} />
          <path d="M-30 -12H30V-6H-30Z" fill="#e8e2d0" {...S} strokeWidth={2.5} />
          {[-22, -8, 8, 22].map((x) => (
            <path key={x} d={`M${x - 4} 18V-6H${x + 4}V18Z`} fill="#ece4d0" {...S} strokeWidth={2.5} />
          ))}
          <path d="M-32 18H32V24H-32Z" fill="#d6ccb6" {...S} strokeWidth={2.5} />
          <circle cx="0" cy="-20" r="5" fill="#fff" {...S} strokeWidth={2} />
        </g>
      );
    case "m-waru10": // 湖
      return (
        <g>
          <ellipse cx="0" cy="6" rx="34" ry="16" fill="#5ab4f0" {...S} />
          <path d="M-14 4C-8 0 -2 0 4 4M4 12C10 8 16 8 22 12" fill="none" stroke="#e8f6ff" strokeWidth="2.5" strokeLinecap="round" />
          <path d="M-6 -2H12L8 4H-2Z" fill="#c8955a" {...S} strokeWidth={2} />
          <path d="M3 -2V-20L13 -6Z" fill="#fff" {...S} strokeWidth={2} />
        </g>
      );
    case "m-menseki": // 都（ビル）
      return (
        <g>
          <path d="M-30 22V-8H-14V22Z" fill="#9aa6ba" {...S} />
          <path d="M-14 22V-30H4V22Z" fill="#c4ccdc" {...S} />
          <path d="M4 22V-16H24V22Z" fill="#7d889a" {...S} />
          {[-24, -18, -8, -2, 10, 16].map((x, i) => (
            <path key={i} d={`M${x} ${i % 2 ? -2 : 6}h3v4h-3Z`} fill="#ffe45c" />
          ))}
          <path d="M-5 -30V-40" {...S} strokeWidth={2} />
        </g>
      );
    case "m-shokake": // 空（うかぶ島）
      return (
        <g>
          <path d="M-30 0C-30 -12 30 -12 30 0L10 22L-10 22Z" fill="#a8693e" {...S} />
          <path d="M-30 0C-30 -12 30 -12 30 0C20 -4 -20 -4 -30 0Z" fill="#6ac85a" {...S} strokeWidth={2.5} />
          <path d="M-36 -18C-44 -18 -44 -28 -36 -28C-34 -36 -22 -36 -20 -28C-12 -28 -12 -18 -20 -18Z" fill="#fff" {...S} strokeWidth={2.5} />
          <path d="M18 -24C12 -24 12 -32 18 -32C20 -38 30 -38 32 -32C38 -32 38 -24 32 -24Z" fill="#fff" {...S} strokeWidth={2.5} />
        </g>
      );
    case "m-showari": // 氷河
      return (
        <g>
          <path d="M-34 22L-24 -10L-14 2L-4 -28L8 -2L18 -18L34 22Z" fill="#c8ecff" {...S} />
          <path d="M-4 -28L-8 -6L0 6M18 -18L16 2" fill="none" stroke="#7ac0e8" strokeWidth="2.5" strokeLinecap="round" />
        </g>
      );
    case "m-mirai": // 未来の王城
      return (
        <g>
          <path d="M-30 22V-10L-22 -22L-14 -10V22ZM14 22V-10L22 -22L30 -10V22Z" fill="#d6c8ff" {...S} />
          <path d="M-14 22V-14H14V22Z" fill="#ece4ff" {...S} />
          <path d="M-10 -14L0 -44L10 -14Z" fill="#8a4cff" {...S} />
          <circle cx="0" cy="-48" r="5" fill="#ffe45c" {...S} strokeWidth={2} />
          <path d="M-6 22V10C-6 4 6 4 6 10V22Z" fill="#3a2a5a" {...S} strokeWidth={2.5} />
        </g>
      );
    default:
      return <circle r="16" fill={color} {...S} />;
  }
}

/** 海と大陸の地形（ふちに 砂浜、山や森の かざり） */
export function Terrain({ land }: { land: "home" | "mirai" }) {
  const main =
    land === "home"
      ? "M60 520C30 440 70 380 60 320C50 250 90 200 110 140C130 90 200 80 260 110C320 140 360 120 420 140C500 160 560 200 555 290C550 370 580 420 560 480C540 560 460 580 390 575C320 570 260 585 190 578C120 572 80 570 60 520Z"
      : "M70 500C40 430 60 380 80 320C95 270 70 210 100 160C130 110 200 100 270 110C340 120 400 90 470 100C540 112 570 170 560 240C552 300 575 360 560 430C545 520 480 575 400 575C330 575 270 590 200 580C130 570 95 560 70 500Z";
  const fill = land === "home" ? "#7ccc5e" : "#8fd6b6";
  const shade = land === "home" ? "#5fb34a" : "#6cc29c";
  return (
    <g>
      <rect width="600" height="600" fill="#3a7bd5" />
      <g stroke="#78b0ff" strokeWidth="3" strokeLinecap="round" fill="none" opacity=".6">
        {[
          [40, 60],
          [470, 40],
          [30, 300],
          [560, 560],
          [300, 30],
          [20, 580],
          [580, 120],
        ].map(([x, y], i) => (
          <path key={i} d={`M${x - 12} ${y}q6 -6 12 0t12 0`} />
        ))}
      </g>
      <path d={main} fill="#e8d8a0" stroke={INK} strokeWidth="4" transform="translate(300 300) scale(1.04) translate(-300 -300)" />
      <path d={main} fill={fill} stroke={INK} strokeWidth="3.5" />
      <path d={main} fill={shade} transform="translate(300 300) scale(.88) translate(-300 -270)" opacity=".5" />
      {land === "home" ? (
        <>
          {/* まぼろしの島 */}
          <ellipse cx="520" cy="92" rx="48" ry="26" fill="#e8d8a0" stroke={INK} strokeWidth="3.5" />
          <ellipse cx="520" cy="90" rx="40" ry="20" fill="#7a6ab0" stroke={INK} strokeWidth="3" />
          {/* 遠くの山と森 */}
          <g stroke={INK} strokeWidth="2.5" strokeLinejoin="round">
            <path d="M330 140L350 112L370 140Z M210 400L228 374L246 400Z M100 300L116 278L132 300Z" fill="#a8b89a" />
            <path d="M510 520l8 -16l8 16Z M90 380l8 -16l8 16Z M360 420l8 -16l8 16Z M240 180l8 -16l8 16Z" fill="#3a9a44" />
          </g>
        </>
      ) : (
        <g stroke={INK} strokeWidth="2.5" strokeLinejoin="round">
          <path d="M200 400l8 -16l8 16Z M540 300l8 -16l8 16Z M120 340l8 -16l8 16Z" fill="#3a9a44" />
          <path d="M400 240L418 214L436 240Z M180 250L196 228L212 250Z" fill="#b9c3d6" />
        </g>
      )}
    </g>
  );
}
