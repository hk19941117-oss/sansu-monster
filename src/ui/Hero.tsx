/** 自分の分身（主人公）。かみがた・かみの色・はだの色・ふくの色をえらべる */
export type HeroLook = { hair: number; hairColor: number; skin: number; clothes: number };
export const HAIRS = ["みじかい", "ボブ", "ふたつむすび", "ポニーテール"];
export const HAIR_COLORS = ["#2b2228", "#6b4226", "#c98b3a", "#33427a", "#a8473a"];
export const SKINS = ["#ffe3cf", "#f6c9a3", "#d9a074", "#a8714a"];
export const CLOTHES = ["#e8574a", "#3d8be0", "#3bb06a", "#8a5fd6", "#f0a032"];
export const DEFAULT_HERO: HeroLook = { hair: 0, hairColor: 0, skin: 0, clothes: 1 };

const INK = "#2e2a3a";

export function Hero({ look = DEFAULT_HERO, size = 120, className = "" }: { look?: HeroLook; size?: number; className?: string }) {
  const hc = HAIR_COLORS[look.hairColor] ?? HAIR_COLORS[0];
  const sk = SKINS[look.skin] ?? SKINS[0];
  const cl = CLOTHES[look.clothes] ?? CLOTHES[1];
  const s = { stroke: INK, strokeWidth: 3, strokeLinejoin: "round" as const, strokeLinecap: "round" as const };
  // かみの後ろ（顔より後ろに描く）
  const back = [
    null,
    <path key="b" d="M24 56c0-26 16-40 36-40s36 14 36 40v24c0 6-4 8-8 8H32c-4 0-8-2-8-8z" fill={hc} {...s} />,
    <g key="t">
      <path d="M22 48c-14 2-18 18-12 30 4 8 12 8 14 2" fill={hc} {...s} />
      <path d="M98 48c14 2 18 18 12 30-4 8-12 8-14 2" fill={hc} {...s} />
    </g>,
    <path key="p" d="M90 34c16 4 20 26 12 44-3 7-10 6-10-2 0-10 2-24-6-32" fill={hc} {...s} />,
  ][look.hair];
  // 前がみ
  const front = [
    <path key="s" d="M26 50c-2-22 14-36 34-36s36 12 34 36c-6-8-12-12-18-12l-4 8-8-9-8 9-8-8c-8 0-16 4-22 12z" fill={hc} {...s} />,
    <path key="b" d="M26 52c-2-22 14-38 34-38s36 16 34 38c-10-4-18-12-22-20-6 8-22 16-46 20z" fill={hc} {...s} />,
    <path key="t" d="M26 50c-2-22 14-36 34-36s36 12 34 36c-12-2-22-8-30-18-6 10-18 16-38 18z" fill={hc} {...s} />,
    <path key="p" d="M26 50c-2-22 14-36 34-36s36 12 34 36c-8-6-16-14-20-20-4 8-20 16-48 20z" fill={hc} {...s} />,
  ][look.hair];
  return (
    <svg className={`avatar-kid ${className}`} viewBox="0 0 120 170" width={size} height={(size * 170) / 120} aria-hidden>
      <ellipse cx="60" cy="164" rx="30" ry="5" fill="#000" opacity=".15" />
      {back}
      {/* からだ */}
      <path d="M44 150v10h12v-10M64 150v10h12v-10" fill="#fff" {...s} />
      <path d="M42 160h16v-6H42zM62 160h16v-6H62z" fill="#f2f2f2" {...s} />
      <path d="M42 128h36v24H64v-6h-8v6H42z" fill="#41506e" {...s} />
      <path d="M38 100c0-8 8-12 22-12s22 4 22 12v30H38z" fill={cl} {...s} />
      <path d="M50 92l10 10 10-10" fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round" />
      <path d="M38 104c-8 6-10 18-8 26 1 4 7 4 8 0l4-16" fill={cl} {...s} />
      <path d="M82 104c8 6 10 18 8 26-1 4-7 4-8 0l-4-16" fill={cl} {...s} />
      <circle cx="34" cy="132" r="5" fill={sk} {...s} />
      <circle cx="86" cy="132" r="5" fill={sk} {...s} />
      {/* かお */}
      <circle cx="22" cy="58" r="7" fill={sk} {...s} />
      <circle cx="98" cy="58" r="7" fill={sk} {...s} />
      <ellipse cx="60" cy="56" rx="36" ry="34" fill={sk} {...s} />
      <ellipse cx="46" cy="60" rx="4.5" ry="6" fill={INK} />
      <ellipse cx="74" cy="60" rx="4.5" ry="6" fill={INK} />
      <circle cx="47.5" cy="57.5" r="1.6" fill="#fff" />
      <circle cx="75.5" cy="57.5" r="1.6" fill="#fff" />
      <ellipse cx="38" cy="70" rx="6" ry="3.5" fill="#ff8fa3" opacity=".55" />
      <ellipse cx="82" cy="70" rx="6" ry="3.5" fill="#ff8fa3" opacity=".55" />
      <path d="M53 72c4 5 10 5 14 0" fill="none" stroke={INK} strokeWidth="3" strokeLinecap="round" />
      {front}
      {look.hair === 2 && (
        <>
          <circle cx="20" cy="46" r="4" fill="#ffd84a" {...s} strokeWidth={2} />
          <circle cx="100" cy="46" r="4" fill="#ffd84a" {...s} strokeWidth={2} />
        </>
      )}
      {look.hair === 3 && <circle cx="90" cy="34" r="4" fill="#ffd84a" {...s} strokeWidth={2} />}
    </svg>
  );
}
