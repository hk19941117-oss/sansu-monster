import { useState } from "react";
import { Btn, T } from "../bits";
import { CLOTHES, DEFAULT_HERO, HAIR_COLORS, HAIRS, Hero, SKINS, type HeroLook } from "../Hero";

/** 自分のすがた（主人公）を えらぶ */
export function HeroEdit({ look, onDone, onBack }: { look?: HeroLook; onDone: (l: HeroLook) => void; onBack: () => void }) {
  const [l, setL] = useState<HeroLook>(look ?? DEFAULT_HERO);
  const set = (x: Partial<HeroLook>) => setL((v) => ({ ...v, ...x }));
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
        <Hero look={l} size={150} />
      </div>
      <section className="window">
        <div className="hero-row">
          <span>かみがた</span>
          <div className="hair-pick">
            {HAIRS.map((name, i) => (
              <button key={name} type="button" aria-pressed={l.hair === i} aria-label={name} onClick={() => set({ hair: i })}>
                <Hero look={{ ...l, hair: i }} size={56} />
              </button>
            ))}
          </div>
        </div>
        {colors("hairColor", HAIR_COLORS, "かみの 色")}
        {colors("skin", SKINS, "はだの 色")}
        {colors("clothes", CLOTHES, "ふくの 色")}
      </section>
      <Btn kind="main" onClick={() => onDone(l)}>
        これに きめた！
      </Btn>
    </main>
  );
}
