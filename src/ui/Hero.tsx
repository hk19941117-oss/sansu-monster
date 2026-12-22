/** 自分の分身（主人公）。かみがた・かみの色・はだの色・ふくの色をえらべる */
import { useId, useMemo } from "react";
import { DEFAULT_HERO, HERO_VIEW, heroSvg, type HeroLook } from "./heroSvg";
import { HERO_REAL_VIEW, heroRealSvg } from "./heroReal";

export { CLOTHES, DEFAULT_HERO, HAIR_COLORS, HAIRS, SKINS, type HeroLook } from "./heroSvg";

/** real：ホームで見せる、すこしリアルな すがた（6頭身くらい） */
export function Hero({ look = DEFAULT_HERO, size = 120, className = "", real = false }: { look?: HeroLook; size?: number; className?: string; real?: boolean }) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, "");
  const html = useMemo(() => (real ? heroRealSvg(look, uid) : heroSvg(look, uid, 1)), [look, uid, real]);
  return <svg className={`avatar-kid${real ? " real" : ""} ${className}`} viewBox={real ? HERO_REAL_VIEW : HERO_VIEW} width={size} height={real ? size * 2 : (size * 150) / 120} aria-hidden dangerouslySetInnerHTML={{ __html: html }} />;
}
