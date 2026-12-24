/** ホームのボタンに使う絵（線のふちどりつき） */
const K = "#2a1d10";
const s = { stroke: K, strokeWidth: 2.5, strokeLinejoin: "round" as const, strokeLinecap: "round" as const };

export function SwordIcon({ className = "" }: { className?: string }) {
  return (
    <svg className={`icon ${className}`} viewBox="0 0 48 48" aria-hidden>
      <path d="M36 6h6v6L22 32l-6-6z" fill="#e9eef8" {...s} />
      <path d="M10 24l14 14" stroke="#e8c25a" strokeWidth="5" strokeLinecap="round" />
      <path d="M10 24l14 14" stroke={K} strokeWidth="1.5" strokeLinecap="round" opacity=".4" />
      <path d="M14 30l-6 6 4 4 6-6z" fill="#b8424a" {...s} />
    </svg>
  );
}
export function PenIcon({ className = "" }: { className?: string }) {
  return (
    <svg className={`icon ${className}`} viewBox="0 0 48 48" aria-hidden>
      <rect x="8" y="10" width="26" height="32" rx="3" fill="#f6ecd2" {...s} />
      <path d="M13 18h16M13 24h16M13 30h10" stroke="#8a6420" strokeWidth="2.5" strokeLinecap="round" />
      <path d="M40 8l4 4-16 16-6 2 2-6z" fill="#ffd84a" {...s} />
    </svg>
  );
}
export function BookIcon() {
  return (
    <svg className="icon" viewBox="0 0 48 48" aria-hidden>
      <path d="M8 10c6-2 11-1 16 3v28c-5-4-10-5-16-3z" fill="#4a7be0" {...s} />
      <path d="M40 10c-6-2-11-1-16 3v28c5-4 10-5 16-3z" fill="#5a8bef" {...s} />
      <circle cx="32" cy="22" r="4" fill="#ffd84a" {...s} strokeWidth={2} />
    </svg>
  );
}
export function ShieldIcon() {
  return (
    <svg className="icon" viewBox="0 0 48 48" aria-hidden>
      <path d="M24 5l16 6v12c0 10-7 17-16 20C15 40 8 33 8 23V11z" fill="#3db56f" {...s} />
      <path d="M16 26l5 5 11-12" fill="none" stroke="#fff" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
export function TargetIcon() {
  return (
    <svg className="icon" viewBox="0 0 48 48" aria-hidden>
      <circle cx="24" cy="24" r="17" fill="#fff" {...s} />
      <circle cx="24" cy="24" r="11" fill="#ee5f52" {...s} strokeWidth={2} />
      <circle cx="24" cy="24" r="5" fill="#fff" {...s} strokeWidth={2} />
      <path d="M24 24L42 8" stroke={K} strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}
export function PeopleIcon() {
  return (
    <svg className="icon" viewBox="0 0 48 48" aria-hidden>
      <circle cx="17" cy="16" r="7" fill="#ffd2b0" {...s} />
      <circle cx="32" cy="18" r="6" fill="#ffd2b0" {...s} />
      <path d="M5 40c0-9 5-14 12-14s12 5 12 14z" fill="#ee5f52" {...s} />
      <path d="M24 40c0-8 3-12 8-12s10 4 10 12z" fill="#4a7be0" {...s} />
    </svg>
  );
}
/** みんなで：大きなボスに3人で いどむ */
export function RaidIcon() {
  return (
    <svg className="icon" viewBox="0 0 48 48" aria-hidden>
      <path d="M14 4l3 5 4-4 3 5 3-5 4 4 3-5v9H14z" fill="#ffd34d" {...s} />
      <rect x="14" y="13" width="20" height="12" rx="5" fill="#8a3bd1" {...s} />
      <circle cx="20" cy="19" r="1.6" fill="#fff" />
      <circle cx="28" cy="19" r="1.6" fill="#fff" />
      <circle cx="9" cy="32" r="4.5" fill="#ffd2b0" {...s} />
      <circle cx="24" cy="33" r="4.5" fill="#ffd2b0" {...s} />
      <circle cx="39" cy="32" r="4.5" fill="#ffd2b0" {...s} />
      <path d="M2 46c0-6 3-9 7-9s7 3 7 9z" fill="#ee5f52" {...s} />
      <path d="M17 47c0-6 3-9 7-9s7 3 7 9z" fill="#3fbf6b" {...s} />
      <path d="M32 46c0-6 3-9 7-9s7 3 7 9z" fill="#4a7be0" {...s} />
    </svg>
  );
}
export function GearIcon() {
  return (
    <svg className="icon" viewBox="0 0 48 48" aria-hidden>
      <path d="M24 6l4 5 6-2 1 6 6 2-2 6 4 5-5 4 1 6-6 1-2 6-6-2-4 5-4-5-6 2-1-6-6-1 2-6-5-4 4-5-2-6 6-2 1-6 6 2z" fill="#c9d0e4" {...s} strokeWidth={2} />
      <circle cx="24" cy="24" r="7" fill="#1b2358" {...s} strokeWidth={2} />
    </svg>
  );
}
export function HangerIcon() {
  return (
    <svg className="icon" viewBox="0 0 48 48" aria-hidden>
      <path d="M24 14a4 4 0 1 1 4-4" fill="none" stroke={K} strokeWidth="3" strokeLinecap="round" />
      <path d="M24 14L6 32c-2 2-1 5 2 5h32c3 0 4-3 2-5z" fill="#ffd84a" {...s} />
    </svg>
  );
}
/** ギルド：旗と ふくろ */
export function GuildIcon() {
  return (
    <svg className="icon" viewBox="0 0 48 48" aria-hidden>
      <path d="M10 6v36" stroke={K} strokeWidth="3" strokeLinecap="round" />
      <path d="M11 8h22l-5 6 5 6H11z" fill="#e8483a" {...s} />
      <path d="M26 30c-6 0-8 4-8 8s3 6 10 6 10-2 10-6-2-8-8-8z" fill="#f2c14a" {...s} />
      <path d="M24 30l-2-4h10l-2 4" fill="#c89a3a" {...s} />
      <text x="28" y="42" fontSize="9" fontWeight="800" textAnchor="middle" fill={K}>G</text>
    </svg>
  );
}
