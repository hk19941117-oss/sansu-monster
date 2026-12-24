import { useState } from "react";
import { Btn, T } from "../bits";
import { CLOTHES, DEFAULT_HERO, genderOf, HAIR_COLORS, HAIRS, HAIRS_OF, Hero, SKINS, type Gender, type HeroLook } from "../Hero";

/** 自分のすがた（主人公）を えらぶ */
export function HeroEdit({ look, onDone, onBack }: { look?: HeroLook; onDone: (l: HeroLook) => void; onBack: () => void }) {
  const [l, setL] = useState<HeroLook>(look ?? DEFAULT_HERO);
  const set = (x: Partial<HeroLook>) => setL((v) => ({ ...v, ...x }));
  const g = genderOf(l);
  // 男の子・女の子を かえたら、かみがたも その子の さいしょの形に
  const setGender = (to: Gender) => set({ gender: to, hair: HAIRS_OF[to].includes(l.hair) ? l.hair : HAIRS_OF[to][0] });
  const colors = (key: "hairColor" | "skin" | "clothes", list: string[], label: string) => (
    <div className="hero-row">
      <span>
        <T>{label}</T>
      </span>
      <div className="swatches">
        {list.map((c, i) => (
          <button key={c} type="button" className="swatch-dot" style={{ background: c }} aria-label={`${i + 1}ばんの 色`} aria-pressed={l[key] === i} onClick={() => set({ [key]: i } as Partial<HeroLook>)} />
        ))}
      </div>
    </div>
  );
  return (
    <main className="page hero-edit">
      <header className="top">
        <Btn onClick={onBack}>もどる</Btn>
        <h1>
          <T>{"じぶんの すがた"}</T>
        </h1>
      </header>
      <div className="hero-stage">
        <Hero look={{ ...l, gender: g }} size={120} real />
      </div>
      <section className="window">
        <div className="hero-row">
          <span>
            <T>{"{男|おとこ}の{子|こ}・{女|おんな}の{子|こ}"}</T>
          </span>
          <div className="gender-pick">
            {(["boy", "girl"] as const).map((k) => (
              <button key={k} type="button" className="btn" aria-pressed={g === k} onClick={() => setGender(k)}>
                <T>{k === "boy" ? "{男|おとこ}の{子|こ}" : "{女|おんな}の{子|こ}"}</T>
              </button>
            ))}
          </div>
        </div>
        <div className="hero-row">
          <span>かみがた</span>
          <div className="hair-pick">
            {HAIRS_OF[g].map((i) => (
              <button key={i} type="button" aria-pressed={l.hair === i} aria-label={HAIRS[i]} onClick={() => set({ hair: i, gender: g })}>
                <Hero look={{ ...l, hair: i }} size={56} />
              </button>
            ))}
          </div>
        </div>
        {colors("hairColor", HAIR_COLORS, "かみの 色")}
        {colors("skin", SKINS, "はだの 色")}
        {colors("clothes", CLOTHES, "ふくの 色")}
      </section>
      <Btn kind="main" onClick={() => onDone({ ...l, gender: g })}>
        これに きめた！
      </Btn>
    </main>
  );
}
