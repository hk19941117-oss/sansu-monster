import { useEffect, useState } from "react";
import { dungeonOf } from "../../engine/adventure";
import { SETS } from "../../engine/collections";
import { equipped, GEAR, howOf, ownedGear, SLOT_NAME, SLOTS, type Equip, type Slot } from "../../engine/gear";
import type { Store } from "../../storage/db";
import { Btn, T } from "../bits";
import { CLOTHES, DEFAULT_HERO, HAIR_COLORS, HAIRS, Hero, SKINS, type HeroLook } from "../Hero";
import { gearIcon } from "../heroGear";

/** 自分のすがた（主人公）と そうびを えらぶ */
export function HeroEdit({ look, equip, store, onDone, onBack }: { look?: HeroLook; equip?: Equip; store: Store; onDone: (l: HeroLook, e: Equip) => void; onBack: () => void }) {
  const [own, setOwn] = useState<Set<string> | null>(null);
  const [eq, setEq] = useState<Equip>(equip ?? {});
  const [slot, setSlot] = useState<Slot>("weapon");
  const [info, setInfo] = useState<string | null>(null);
  useEffect(() => {
    void store.gearCtx().then((c) => setOwn(ownedGear(c)));
  }, [store]);
  const cur = own ? equipped(eq, own) : null;
  const gear = cur ? { weapon: cur.weapon.look, shield: cur.shield?.look ?? null, helm: cur.helm?.look ?? null } : undefined;
  // 前の版で しまった gender は つかわない
  const [l, setL] = useState<HeroLook>(() => {
    const { hair, hairColor, skin, clothes } = look ?? DEFAULT_HERO;
    return { hair, hairColor, skin, clothes };
  });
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
        <Hero look={l} size={120} real gear={gear} />
      </div>
      <section className="window">
        <div className="hero-row">
          <span>かみがた</span>
          <div className="hair-pick">
            {[0, 4, 5, 1, 2, 3].map((i) => (
              <button key={i} type="button" aria-pressed={l.hair === i} aria-label={HAIRS[i]} onClick={() => set({ hair: i })}>
                <Hero look={{ ...l, hair: i }} size={56} />
              </button>
            ))}
          </div>
        </div>
        {colors("hairColor", HAIR_COLORS, "かみの 色")}
        {colors("skin", SKINS, "はだの 色")}
        {colors("clothes", CLOTHES, "ふくの 色")}
      </section>
      {own && (
        <section className="window gear-pick">
          <h2>
            <T>{`そうび　${own.size}／${GEAR.length}`}</T>
          </h2>
          <div className="tabs" role="tablist">
            {SLOTS.map((s) => (
              <button key={s} type="button" role="tab" className="chip" aria-selected={slot === s} onClick={() => setSlot(s)}>
                {SLOT_NAME[s]}
              </button>
            ))}
          </div>
          <div className="gear-grid">
            {slot !== "weapon" && (
              <button type="button" className="gear-item" aria-pressed={!eq[slot]} onClick={() => setEq({ ...eq, [slot]: null })}>
                <span className="gear-pic none">なし</span>
              </button>
            )}
            {GEAR.filter((x) => x.slot === slot).map((x) => {
              const has = own.has(x.id);
              const on = has && (slot === "weapon" ? cur?.weapon.id === x.id : eq[slot] === x.id);
              return (
                <button
                  key={x.id}
                  type="button"
                  className={`gear-item${has ? "" : " locked"}`}
                  aria-pressed={on}
                  aria-label={has ? x.name : "まだ もっていない そうび"}
                  onClick={() => (has ? setEq({ ...eq, [slot]: x.id }) : setInfo(howOf(x, (id) => dungeonOf(id).name, (id) => SETS.find((s) => s.id === id)?.name ?? "")))}
                >
                  <span className="gear-pic" dangerouslySetInnerHTML={{ __html: gearIcon(x) }} />
                  <small>{has ? x.name : "？？？"}</small>
                </button>
              );
            })}
          </div>
          {info && (
            <p className="small gear-how" role="status">
              <T>{`この そうびは、${info}と 手に入るよ。`}</T>
            </p>
          )}
        </section>
      )}
      <Btn kind="main" onClick={() => onDone(l, eq)}>
        これに きめた！
      </Btn>
    </main>
  );
}
