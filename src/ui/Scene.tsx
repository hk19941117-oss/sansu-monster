import type { ReactNode } from "react";
import { CoolBackdrop, CuteBackdrop, type Theme } from "./Skins";

/** 空と草原の背景 */
export function Backdrop() {
  return (
    <svg className="sky" viewBox="0 0 1180 560" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
      <defs>
        <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#6cc8f5" />
          <stop offset=".75" stopColor="#d8f4ff" />
        </linearGradient>
      </defs>
      <rect y="-900" width="1180" height="901" fill="#6cc8f5" />
      <rect width="1180" height="560" fill="url(#sky)" />
      <g fill="#fff" opacity=".92" transform="translate(0 70)">
        <path d="M240 112a30 30 0 0 1 55-16a39 39 0 0 1 71 7a27 27 0 0 1 9 51H240a21 21 0 0 1 0-42Z" />
        <path d="M760 72a24 24 0 0 1 44-13a31 31 0 0 1 57 6a21 21 0 0 1 7 40H760a16 16 0 0 1 0-33Z" />
      </g>
      <path d="M0 290C180 190 330 200 520 285C720 200 930 180 1180 275V560H0Z" fill="#b5e49d" />
      <path d="M0 360C240 285 420 335 620 352C820 370 1000 300 1180 335V560H0Z" fill="#8ad57b" />
      <path d="M0 440C300 385 860 385 1180 440V560H0Z" fill="#63bf68" />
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
