/** 自分の分身（主人公）。かみがた・かみの色・はだの色・ふくの色をえらべる */
import { useId, useMemo } from "react";
import { DEFAULT_HERO, HERO_VIEW, heroSvg, type HeroLook } from "./heroSvg";

export { CLOTHES, DEFAULT_HERO, HAIR_COLORS, HAIRS, SKINS, type HeroLook } from "./heroSvg";

export function Hero({ look = DEFAULT_HERO, size = 120, className = "" }: { look?: HeroLook; size?: number; className?: string }) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, "");
  const html = useMemo(() => heroSvg(look, uid, 1), [look, uid]);
  return <svg className={`avatar-kid ${className}`} viewBox={HERO_VIEW} width={size} height={(size * 150) / 120} aria-hidden dangerouslySetInnerHTML={{ __html: html }} />;
}
