import { jingle } from "../../audio/sound";
import { useEffect, useState } from "react";
import { type Branch, type Judgement } from "../../engine/evolve";
import { formOf } from "../../monsters/catalog";
import { otherOf, reasonOf, WAYS } from "../../monsters/ways";
import type { Evolution, Monster, Store } from "../../storage/db";
import { Btn, MonsterArt, T } from "../bits";
import { Scene } from "../Scene";

type Phase = "shake" | "choose" | "open";

/** 成長期への進化。自動で決まる時はそのまま、点が近い・低い時は児童が学び方を選ぶ */
export function Grow({ store, monster, onDone, onError }: { store: Store; monster: Monster; onDone: () => void; onError: (e: unknown) => void }) {
  const [j, setJ] = useState<Judgement | null>(null);
  const [evo, setEvo] = useState<Evolution | null>(null);
  const [phase, setPhase] = useState<Phase>("shake");
  const [branch, setBranch] = useState<Branch | null>(monster.branch ?? null);

  useEffect(() => {
    let live = true;
    (async () => {
      // 読みこみ直した時は、記録してある進化をそのまま見せる
      const done = await store.db.evolutions.get(`${monster.id}:growth`);
      const judged = done?.evidence.judge ?? (await store.judgeGrowth(monster.id));
      if (!live) return;
      setJ(judged);
      if (done) {
        setEvo(done);
        setBranch(done.to.split(":")[1] as Branch);
      }
    })().catch(onError);
    return () => {
      live = false;
    };
  }, [store, monster.id, onError]);

  const finish = async (b?: Branch) => {
    if (!j) return;
    const e = evo ?? (await store.grow(monster.id, j, b));
    if (!e) return onError(new Error("進化できませんでした"));
    setEvo(e);
    setBranch(e.to.split(":")[1] as Branch);
    setPhase("open");
  };
  const next = () => {
    if (phase !== "shake" || !j) return;
    if (evo || j.mode === "auto") void finish();
    else setPhase("choose");
  };
  useEffect(() => {
    if (phase !== "shake" || !j) return;
    const id = setTimeout(next, 2200);
    return () => clearTimeout(id);
  });

  const opened = phase === "open" && !!branch;
  useEffect(() => {
    if (opened) jingle("evolve");
  }, [opened]);

  const baby = formOf(monster.species, "baby");
  if (phase === "choose" && j)
    return (
      <main className="page grow-choose">
        <h1>
          <T>{j.mode === "close" ? `${baby.name}は、2つの{姿|すがた}のどちらにもなれそう！` : `${baby.name}は、これからの学び方で{姿|すがた}がきまるよ。`}</T>
        </h1>
        <p>
          <T>{j.mode === "close" ? "どちらの学び方が、自分に合っていたかな？" : "これから、どんな学び方をしてみたい？"}</T>
        </p>
        <div className={`ways n${j.choices.length}`}>
          {j.choices.map((b) => (
            <button type="button" key={b} className="way" onClick={() => void finish(b).catch(onError)}>
              <MonsterArt species={monster.species} stage="growth" branch={b} size={150} hidden />
              <b>
                <T>{WAYS[b].name}</T>
              </b>
              <span>
                <T>{WAYS[b].how}</T>
              </span>
            </button>
          ))}
        </div>
      </main>
    );

  const open = phase === "open" && branch;
  const now = open ? formOf(monster.species, "growth", branch) : baby;
  const ev = evo?.evidence;
  const picked = ev?.picked;
  return (
    <main className="home hatch" onClick={next}>
      <Scene className={open ? "open" : "shaking"}>
        <MonsterArt species={monster.species} stage={open ? "growth" : "baby"} branch={branch} size={240} idle={!!open} />
      </Scene>
      <section className="window talk" role="status">
        {open && j && ev ? (
          <>
            <h1>
              <T>{`${baby.name}は、${now.name}に{進化|しんか}した！`}</T>
            </h1>
            {picked ? (
              <p>
                <T>{j.mode === "close" ? `きみがえらんだ「${WAYS[picked].name}」の{姿|すがた}になったよ。` : `これからやってみたい「${WAYS[picked].name}」の{姿|すがた}になったよ。`}</T>
              </p>
            ) : (
              <p>
                <T>{`今回の{育成|いくせい}では、「${WAYS[branch].name}」がよく見られたよ。`}</T>
              </p>
            )}
            {(!picked || j.mode === "close") && (
              <ul className="why">
                {reasonOf(branch, j.facts, j).map((x) => (
                  <li key={x}>
                    <T>{x}</T>
                  </li>
                ))}
              </ul>
            )}
            <p className="small">
              <T>{`{次|つぎ}は、${WAYS[otherOf(branch, j)].try}と、ちがう{姿|すがた}に{進化|しんか}するかも。`}</T>
            </p>
          </>
        ) : (
          <h1>
            <T>{`${baby.name}のようすが…！`}</T>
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

