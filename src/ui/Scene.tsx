import type { ReactNode } from "react";
import { CoolBackdrop, CuteBackdrop, type Theme } from "./Skins";

/** 夕ぐれの空と、遠くの山とお城、手前の草原 */
const STARS = [
  [120, 60, 2], [300, 110, 1.5], [460, 40, 2.2], [690, 90, 1.6], [880, 50, 2], [1040, 120, 1.5], [980, 30, 1.4], [220, 170, 1.3], [560, 140, 1.2], [60, 150, 1.4],
];
export function Backdrop() {
  return (
    <svg className="sky" viewBox="0 0 1180 560" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
      <defs>
        <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#1a2150" />
          <stop offset=".5" stopColor="#4a3f8a" />
          <stop offset=".78" stopColor="#d98a6a" />
          <stop offset="1" stopColor="#f6c47a" />
        </linearGradient>
        <radialGradient id="moon">
          <stop offset=".55" stopColor="#fff6d6" />
          <stop offset="1" stopColor="#fff6d6" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect y="-900" width="1180" height="901" fill="#1a2150" />
      <rect width="1180" height="560" fill="url(#sky)" />
      <g fill="#fff">
        {STARS.map(([x, y, r], i) => (
          <circle key={i} cx={x} cy={y} r={r} opacity=".85" className={i % 3 === 0 ? "twinkle" : undefined} style={{ animationDelay: `${(i % 4) * 0.6}s` }} />
        ))}
      </g>
      <circle cx="930" cy="140" r="70" fill="url(#moon)" opacity=".5" />
      <circle cx="930" cy="140" r="40" fill="#fff4cf" />
      <path d="M0 330L90 250L170 300L260 210L360 290L450 230L560 310L660 220L760 300L860 240L960 300L1060 230L1180 290V560H0Z" fill="#3b3478" />
      <g fill="#2a2660">
        <path d="M780 300V232h14v-14h10v14h14v-32l16-22 16 22v32h14v-14h10v14h14v68Z" />
        <path d="M826 180l10-32 10 32Z" />
        <rect x="830" y="246" width="12" height="16" rx="6" fill="#ffd36b" opacity=".85" />
      </g>
      <path d="M0 380C200 320 380 350 560 370C760 392 940 330 1180 360V560H0Z" fill="#2b5e5a" />
      <path d="M0 450C300 400 860 400 1180 450V560H0Z" fill="#1f4744" />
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
