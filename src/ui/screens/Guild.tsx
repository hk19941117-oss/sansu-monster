import { jingle } from "../../audio/sound";
import { useCallback, useEffect, useState } from "react";
import { GEAR, SLOT_NAME, type Gear } from "../../engine/gear";
import type { QuestState } from "../../engine/quests";
import { GOLD } from "../../engine/quests";
import type { Store } from "../../storage/db";
import { Bar, Btn, T } from "../bits";
import { gearIcon } from "../heroGear";

type Board = Awaited<ReturnType<Store["guild"]>>;

/** ギルド：依頼（毎日3つ・毎週1つ）と、どうぐや */
export function Guild({ store, onBack, onChanged }: { store: Store; onBack: () => void; onChanged: () => void }) {
  const [tab, setTab] = useState<"quest" | "shop">("quest");
  const [g, setG] = useState<Board | null>(null);
  const [bought, setBought] = useState<string[]>([]);
  const [msg, setMsg] = useState("");
  const load = useCallback(async () => {
    setG(await store.guild());
    setBought((await store.settingsNow()).bought ?? []);
  }, [store]);
  useEffect(() => {
    void load();
  }, [load]);
  if (!g) return <main className="page" aria-busy="true" />;
  const claim = async (key: string) => {
    const got = await store.claimQuest(key);
    if (got) (setMsg(`${got}ゴールド もらった！`), jingle("treasure"));
    await load();
    onChanged();
  };
  const buy = async (x: Gear) => {
    if (await store.buy(x.id)) (setMsg(`${x.name}を 買った！ きせかえで つけられるよ。`), jingle("treasure"));
    await load();
    onChanged();
  };
  const row = (q: QuestState) => (
    <li key={q.key} className={`quest${q.done ? " done" : ""}${q.claimed ? " claimed" : ""}`}>
      <div className="quest-text">
        <span>
          <T>{q.quest.name}</T>
        </span>
        <Bar value={q.got} max={q.quest.target} label="すすみぐあい" />
        <small>
          {q.got}／{q.quest.target}
        </small>
      </div>
      {q.claimed ? (
        <span className="quest-got">もらった</span>
      ) : (
        <Btn kind={q.done ? "main" : undefined} disabled={!q.done} onClick={() => void claim(q.key)}>
          {`${q.gold}G`}
        </Btn>
      )}
    </li>
  );
  const shop = GEAR.filter((x) => x.src.kind === "shop");
  return (
    <main className="page guild">
      <header className="top">
        <Btn onClick={onBack}>もどる</Btn>
        <h1>
          <T>{"ギルド"}</T>
        </h1>
        <p className="gold" aria-label="ゴールド">
          <b>{g.gold}</b> G
        </p>
      </header>
      <div className="tabs" role="tablist">
        <button type="button" role="tab" className="chip" aria-selected={tab === "quest"} onClick={() => setTab("quest")}>
          <T>{"{依頼|いらい}"}</T>
        </button>
        <button type="button" role="tab" className="chip" aria-selected={tab === "shop"} onClick={() => setTab("shop")}>
          <T>{"どうぐや"}</T>
        </button>
      </div>
      {msg && (
        <p className="window guild-msg" role="status">
          <T>{msg}</T>
        </p>
      )}
      {tab === "quest" ? (
        <>
          <section className="window">
            <h2>
              <T>{"きょうの{依頼|いらい}"}</T>
            </h2>
            <ul className="quests">{g.board.daily.map(row)}</ul>
            <div className={`quest all${g.board.allDone ? " done" : ""}`}>
              <span>
                <T>{`3つ ぜんぶ たっせいで ボーナス`}</T>
              </span>
              {g.board.allClaimed ? (
                <span className="quest-got">もらった</span>
              ) : (
                <Btn kind={g.board.allDone ? "main" : undefined} disabled={!g.board.allDone} onClick={() => void claim(g.board.allKey)}>
                  {`${GOLD.allDaily}G`}
                </Btn>
              )}
            </div>
          </section>
          <section className="window">
            <h2>
              <T>{"{今週|こんしゅう}の{大|だい}{依頼|いらい}"}</T>
            </h2>
            <ul className="quests">{row(g.board.weekly)}</ul>
            <p className="small">
              <T>{"{今週|こんしゅう}の{大|だい}{依頼|いらい}を たっせいすると、とくべつな そうびが もらえることも あるよ。"}</T>
            </p>
          </section>
        </>
      ) : (
        <section className="window">
          <h2>
            <T>{"どうぐや"}</T>
          </h2>
          <ul className="shop">
            {shop.map((x) => {
              const price = x.src.kind === "shop" ? x.src.price : 0;
              const have = bought.includes(x.id);
              return (
                <li key={x.id} className={have ? "have" : ""}>
                  <span className="gear-pic" dangerouslySetInnerHTML={{ __html: gearIcon(x) }} />
                  <span className="shop-name">
                    <b>{x.name}</b>
                    <small>{SLOT_NAME[x.slot]}</small>
                  </span>
                  {have ? (
                    <span className="quest-got">もっている</span>
                  ) : (
                    <Btn kind={g.gold >= price ? "main" : undefined} disabled={g.gold < price} onClick={() => void buy(x)}>
                      {`${price}G`}
                    </Btn>
                  )}
                </li>
              );
            })}
          </ul>
          <p className="small">
            <T>{"ゴールドは、ギルドの{依頼|いらい}を たっせいすると もらえるよ。"}</T>
          </p>
        </section>
      )}
    </main>
  );
}
