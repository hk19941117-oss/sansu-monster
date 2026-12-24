/** 自分の分身（主人公）。かみがた・かみの色・はだの色・ふくの色をえらべる */
import { useId, useMemo } from "react";
import { DEFAULT_HERO, HERO_VIEW, heroSvg, type HeroLook } from "./heroSvg";
import { HERO_HOME_RATIO, HERO_HOME_VIEW, heroHomeSvg, type HeroGear } from "./heroHome";

export { CLOTHES, DEFAULT_HERO, genderOf, HAIR_COLORS, HAIRS, HAIRS_OF, SKINS, type Gender, type HeroLook } from "./heroSvg";

/** real：ホームで見せる、RPGのさし絵ふうの すがた（3頭身半くらい） */
export function Hero({ look = DEFAULT_HERO, size = 120, className = "", real = false, gear }: { look?: HeroLook; size?: number; className?: string; real?: boolean; gear?: HeroGear }) {
  const uid = useId().replace(/[^a-zA-Z0-9]/g, "");
  const key = JSON.stringify(gear ?? {});
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const html = useMemo(() => (real ? heroHomeSvg(look, uid, gear) : heroSvg(look, uid, 1)), [look, uid, real, key]);
  return <svg className={`avatar-kid${real ? " real" : ""} ${className}`} viewBox={real ? HERO_HOME_VIEW : HERO_VIEW} width={size} height={real ? size * HERO_HOME_RATIO : (size * 150) / 120} aria-hidden dangerouslySetInnerHTML={{ __html: html }} />;
}
