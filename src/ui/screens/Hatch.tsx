import { jingle } from "../../audio/sound";
import { useEffect, useState } from "react";
import { SPECIES } from "../../monsters/catalog";
import type { Evolution, Monster, Store } from "../../storage/db";
import { Btn, MonsterArt, T } from "../bits";
import { Scene } from "../Scene";

export function Hatch({ store, monster, onDone }: { store: Store; monster: Monster; onDone: () => void }) {
  const [evo, setEvo] = useState<Evolution | null>(null);
  const [open, setOpen] = useState(false);
  useEffect(() => {
    let live = true;
    void store.hatchIfReady(monster.id).then(async (e) => {
      const rec = e ?? (await store.db.evolutions.get(`${monster.id}:baby`)) ?? null;
      if (live) setEvo(rec);
    });
    const id = setTimeout(() => setOpen(true), 1800);
    return () => {
      live = false;
      clearTimeout(id);
    };
  }, [store, monster.id]);
  const sp = SPECIES[monster.species];
  useEffect(() => {
    if (open) jingle("evolve");
  }, [open]);
  return (
    <main className="home hatch" onClick={() => setOpen(true)}>
      <Scene className={open ? "open" : "shaking"}>
        <MonsterArt species={monster.species} stage={open ? "baby" : "egg"} size={240} idle={open} />
      </Scene>
      <section className="window talk" role="status">
        {open ? (
          <>
            <h1>
              <T>{`${sp.forms.baby.name}が生まれた！`}</T>
            </h1>
            <p>
              <T>{evo ? `きみが、算数の{問題|もんだい}に${evo.evidence.questions}{問|もん}取り組んだから、たまごがかえったよ。` : "きみが、算数の{問題|もんだい}に取り組んだから、たまごがかえったよ。"}</T>
            </p>
            <p>
              <T>{"これからの学び方で、{次|つぎ}の{姿|すがた}がかわるみたい。"}</T>
            </p>
          </>
        ) : (
          <h1>たまごが、ことこと…</h1>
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
