import { jingle } from "../../audio/sound";
import { useEffect, useState } from "react";
import { BRANCHES } from "../../engine/evolve";
import { formOf } from "../../monsters/catalog";
import { WAYS } from "../../monsters/ways";
import type { Monster, Store } from "../../storage/db";
import { Btn, MonsterArt, T } from "../bits";
import { Scene } from "../Scene";

/** 伝説のすがたへ。3つの学び方を ぜんぶ 身につけた あかし */
export function Legend({ store, monster, onDone, onError }: { store: Store; monster: Monster; onDone: () => void; onError: (e: unknown) => void }) {
  const [m, setM] = useState<Monster | null>(null);
  const [open, setOpen] = useState(false);
  useEffect(() => {
    let live = true;
    store
      .becomeLegend(monster.id)
      .then((x) => live && setM(x))
      .catch(onError);
    const id = setTimeout(() => setOpen(true), 2200);
    return () => {
      live = false;
      clearTimeout(id);
    };
  }, [store, monster.id, onError]);
  const done = open && m?.seenStage === "legend";
  const before = formOf(monster.species, "growth", monster.branch);
  const after = formOf(monster.species, "legend", monster.branch);
  useEffect(() => {
    if (done) jingle("evolve");
  }, [done]);
  return (
    <main className="home hatch legend" onClick={() => setOpen(true)}>
      <Scene className={done ? "open" : "shaking"}>
        <MonsterArt species={monster.species} stage={done ? "legend" : "growth"} branch={monster.branch} size={260} idle={done} />
      </Scene>
      <section className="window talk" role="status">
        {done ? (
          <>
            <h1>
              <T>{`${before.name}は、${after.name}に {進化|しんか}した！`}</T>
            </h1>
            <p>
              <T>{"3つの{学|まな}び{方|かた}を、ぜんぶ {身|み}につけた あかしだよ。"}</T>
            </p>
            <ul className="why">
              {BRANCHES.map((b) => (
                <li key={b}>
                  <T>{`${WAYS[b].name}：${WAYS[b].how.replace(/\{\}/g, "")}`}</T>
                </li>
              ))}
            </ul>
            <p className="small">
              <T>{"そうび「そらのけん」も 手に入れたよ。"}</T>
            </p>
          </>
        ) : m === null && open ? (
          <p>
            <T>{"まだ {伝説|でんせつ}の すがたには なれないみたい。"}</T>
          </p>
        ) : (
          <h1>
            <T>{`${before.name}の ようすが…！`}</T>
          </h1>
        )}
      </section>
      <nav className="menu">
        <Btn kind="main" onClick={onDone} disabled={!open}>
          ホームへ
        </Btn>
      </nav>
    </main>
  );
}
