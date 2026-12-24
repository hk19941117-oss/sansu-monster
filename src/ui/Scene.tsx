import type { ReactNode } from "react";
import { CoolBackdrop, CuteBackdrop, type Theme } from "./Skins";

/**
 * 昔ながらの RPG の フィールド：青空と もこもこの雲、遠くの山とお城、草原と道。
 * こい色の太い線 ＋ ベタぬり（色の段で かげをつける）。
 */
const INK = "#1c1219";
const CLOUDS: [number, number, number][] = [
  [150, 90, 1], [560, 60, 0.8], [990, 110, 1.1],
];
const cloud = (x: number, y: number, k: number, i: number) => (
  <g key={i} transform={`translate(${x} ${y}) scale(${k})`} className="cloud" style={{ animationDelay: `${-i * 7}s` }}>
    <path d="M-80 20C-100 20 -104 -6 -84 -10C-86 -34 -56 -42 -44 -26C-36 -52 4 -56 14 -30C30 -46 62 -38 60 -14C84 -16 92 16 70 20Z" fill="#fff" stroke={INK} strokeWidth="3.5" strokeLinejoin="round" />
    <path d="M-80 20C-92 18 -96 8 -90 2C-60 12 30 14 76 4C82 12 78 20 70 20Z" fill="#cfe4ff" />
  </g>
);
const TREES: [number, number, number][] = [
  [90, 372, 1], [170, 384, 0.8], [1010, 368, 0.9], [1100, 380, 1.1], [420, 398, 0.7], [640, 392, 0.75],
];
export function Backdrop() {
  return (
    <svg className="sky field" viewBox="0 0 1180 560" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
      <defs>
        <linearGradient id="fieldSky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#2f7be8" />
          <stop offset=".55" stopColor="#78bdfd" />
          <stop offset="1" stopColor="#d3ecff" />
        </linearGradient>
      </defs>
      <rect y="-900" width="1180" height="901" fill="#2f7be8" />
      <rect width="1180" height="560" fill="url(#fieldSky)" />
      {CLOUDS.map(([x, y, k], i) => cloud(x, y, k, i))}
      {/* 遠くの山（雪のぼうし） */}
      <path d="M-10 330L110 220L190 280L300 170L400 260L470 215L560 300L680 190L790 290L880 230L980 290L1080 200L1190 300V420H-10Z" fill="#7d9bd0" stroke={INK} strokeWidth="3.5" strokeLinejoin="round" />
      <path d="M300 170L272 196L290 192L300 204L312 192L328 196ZM680 190L652 216L670 212L682 224L694 212L708 216ZM1080 200L1052 226L1070 222L1082 234L1094 222L1108 226Z" fill="#fff" stroke={INK} strokeWidth="2.5" strokeLinejoin="round" />
      <path d="M300 170L400 260L470 215L560 300H420L360 240ZM680 190L790 290L880 230L980 290H820L740 240Z" fill="#6683bb" />
      {/* お城 */}
      <g stroke={INK} strokeWidth="3" strokeLinejoin="round">
        <path d="M770 322V262H786V250H800V262H814V250H828V262H842V250H856V262H872V322Z" fill="#ece4d0" />
        <path d="M800 322V292C800 280 842 280 842 292V322Z" fill="#5a3b2a" />
        <path d="M752 322V236H790V322Z" fill="#e3dac2" />
        <path d="M852 322V236H890V322Z" fill="#e3dac2" />
        <path d="M748 238L771 196L794 238Z" fill="#3d6fd8" />
        <path d="M848 238L871 196L894 238Z" fill="#3d6fd8" />
        <path d="M800 252V214H842V252Z" fill="#ece4d0" />
        <path d="M794 216L821 166L848 216Z" fill="#3d6fd8" />
        <path d="M821 166V140M771 196V178M871 196V178" fill="none" />
        <path d="M821 140L842 147L821 154Z" fill="#e8483a" />
        <path d="M771 178L786 183L771 188ZM871 178L886 183L871 188Z" fill="#e8483a" />
        <path d="M766 256H776V270H766ZM866 256H876V270H866ZM816 226H826V240H816Z" fill="#2a2440" strokeWidth="2" />
      </g>
      {/* 草原（おくの丘・手前の丘） */}
      <path d="M-10 350C140 318 300 330 460 346C620 362 760 318 920 324C1040 328 1120 340 1190 336V560H-10Z" fill="#7ccc5e" stroke={INK} strokeWidth="3.5" strokeLinejoin="round" />
      <path d="M-10 350C140 318 300 330 460 346C620 362 760 318 920 324C1040 328 1120 340 1190 336V352C1080 356 980 344 900 346C760 350 620 380 460 366C300 352 140 342 -10 368Z" fill="#9adf72" />
      {TREES.map(([x, y, k], i) => (
        <g key={i} transform={`translate(${x} ${y}) scale(${k})`} stroke={INK} strokeWidth="3" strokeLinejoin="round">
          <path d="M-6 0V-22H6V0Z" fill="#8a5a36" />
          <path d="M0 -70C22 -70 34 -54 32 -38C38 -28 30 -16 18 -18C10 -12 -10 -12 -18 -18C-30 -16 -38 -28 -32 -38C-34 -54 -22 -70 0 -70Z" fill="#3a9a44" />
          <path d="M-14 -56C-8 -62 4 -64 12 -60" fill="none" stroke="#7ad06a" strokeWidth="4" strokeLinecap="round" />
        </g>
      ))}
      <path d="M-10 440C220 404 520 400 760 414C940 424 1080 420 1190 410V560H-10Z" fill="#53ad4a" stroke={INK} strokeWidth="3.5" strokeLinejoin="round" />
      {/* 道 */}
      <path d="M520 560C560 500 640 452 760 418C790 408 810 340 821 322C826 340 830 404 812 422C730 470 690 510 700 560Z" fill="#e2c486" stroke={INK} strokeWidth="3" strokeLinejoin="round" />
      <path d="M560 560C600 510 660 470 760 432" fill="none" stroke="#c9a764" strokeWidth="5" strokeLinecap="round" />
      {/* 草のたば */}
      <g fill="none" stroke="#2e7d34" strokeWidth="3.5" strokeLinecap="round">
        <path d="M120 500l-6-16M130 500l2-18M140 500l8-14M980 486l-6-16M990 486l2-18M1000 486l8-14M300 520l-6-14M310 520l4-16" />
      </g>
    </svg>
  );
}

export function Scene({ children, className = "", theme = "standard" }: { children: ReactNode; className?: string; theme?: Theme }) {
  return (
    <div className={`scene ${className}`}>
      {theme === "cool" ? <CoolBackdrop /> : theme === "cute" ? <CuteBackdrop /> : <Backdrop />}
      {children}
    </div>
  );
}
