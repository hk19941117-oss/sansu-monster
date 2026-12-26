import { jingle } from "../../audio/sound";
import { useEffect, useState } from "react";
import { battleOf, optsOf } from "../../engine/battle";
import { bondOf } from "../../engine/bond";
import { growthOf } from "../../engine/progress";
import { dungeonOf, type FloorResult } from "../../engine/adventure";
import { UNITS } from "../../engine/units";
import { ENEMIES, enemyOf, type EnemyId } from "../../monsters/catalog";
import type { Attempt, Monster, Session, Store } from "../../storage/db";
import { Bar, Btn, Heart, Medal, MonsterArt, T } from "../bits";
import { STAT_NAME, TRAIN, statOf, wazaOf, type Stat, type Train } from "../../engine/train";
import type { UnitId } from "../../engine/types";

/** しゅぎょうの せいか：上がった力と、おぼえた・強くなった わざ。まだの時は、あと何問かを出す */
function TrainGain({ list, train }: { list: Attempt[]; train: Train | undefined }) {
  const gained: Partial<Record<UnitId, number>> = {};
  for (const a of list) if (a.outcome !== "explained") gained[a.unit] = (gained[a.unit] ?? 0) + 1;
  const after: Train = { ...(train ?? {}) };
  const before: Train = Object.fromEntries(Object.entries(after).map(([u, c]) => [u, Math.max(0, (c ?? 0) - (gained[u as UnitId] ?? 0))]));
  const units = Object.keys(gained) as UnitId[];
  if (!units.length) return null;
  const stats = [...new Set(units.map((u) => TRAIN[u].stat))] as Stat[];
  return (
    <section className="window train-gain">
      <h2>しゅぎょうの せいか</h2>
      {stats.map((st) => {
        const [b, a] = [statOf(before, st), statOf(after, st)];
        return (
          <div key={st} className="train-row">
            <b>{STAT_NAME[st]}</b>
            <span>Lv {a.level}</span>
            <Bar value={a.into} max={a.need} label={STAT_NAME[st]} />
            {a.level > b.level && <em className="up">▲ {STAT_NAME[st]}が 上がった！</em>}
          </div>
        );
      })}
      {units.map((u) => {
        const [b, a] = [wazaOf(before, u), wazaOf(after, u)];
        const name = `「${TRAIN[u].waza}」`;
        return (
          <p key={u} className={a.level > b.level ? "waza-new" : "small"}>
            <T>{a.level > b.level ? (b.level === 0 ? `わざ${name}を おぼえた！` : `わざ${name}が Lv${a.level}に なった！`) : a.next ? `わざ${name}${a.level ? `Lv${a.level + 1}` : "を おぼえる"}まで、あと${a.next - a.count}{問|もん}` : `わざ${name}は さいこうの Lv${a.level}！`}</T>
          </p>
        );
      })}
    </section>
  );
}

const label = (a: Attempt) => UNITS[a.unit].full(a.question);
const uniq = (xs: Attempt[]) => [...new Map(xs.map((a) => [UNITS[a.unit].itemOf(a.question), a])).values()];

export type TowerResult = { floor: number; best: number; record: boolean };

export function Result(p: { store: Store; session: Session; monster: Monster; onAgain: () => void; onOther: () => void; onHome: () => void; onHatch: () => void; grow: boolean; onGrow: () => void; weak: number; onWeak: () => void; floor: FloorResult | null; tower: TowerResult | null; onTower: () => void; onFloor: () => void; onBoard: () => void; onAdventure: () => void; onZukan: () => void; onTrue: () => void; onTrain: () => void }) {
  const [list, setList] = useState<Attempt[] | null>(null);
  const [bondUp, setBondUp] = useState<number | null>(null);
  // 仲間になりたがっている相手。ask：まだ答えていない
  const [invite, setInvite] = useState<{ id: EnemyId; state: "ask" | "joined" | "no" } | null>(null);
  // いっしょにたたかった仲間が進化した時。before：「ようすが…」、after：進化したすがた
  const [evo, setEvo] = useState<{ from: EnemyId; to: EnemyId; after: boolean } | null>(null);
  const [lvUp, setLvUp] = useState<{ id: EnemyId; level: number } | null>(null);
  useEffect(() => {
    let id = 0;
    void p.store.session(p.session.id).then((s) => {
      if (s?.invite && !s.inviteAnswered) setInvite({ id: s.invite, state: "ask" });
      if (s?.friendLevelUp) setLvUp(s.friendLevelUp);
      if (s?.friendEvolved) {
        setEvo({ ...s.friendEvolved, after: false });
        id = window.setTimeout(() => setEvo({ ...s.friendEvolved!, after: true }), document.querySelector(".app.still") ? 0 : 2400);
      }
    });
    return () => clearTimeout(id);
  }, [p.store, p.session.id]);
  const answer = (yes: boolean) => {
    if (!invite) return;
    void p.store.answerInvite(p.session.id, yes).then(() => setInvite({ ...invite, state: yes ? "joined" : "no" }));
  };
  // 前回（同じ練習・同じむずかしさ）との比べ。よい・わるいは言わず、数だけ並べる
  const [prev, setPrev] = useState<{ n: number; self: number } | null>(null);
  useEffect(() => {
    const st = p.session.setting;
    if (st.mode) return;
    void (async () => {
      const before = (await p.store.db.sessions.orderBy("startedAt").reverse().toArray()).find(
        (s) => s.id !== p.session.id && s.monsterId === p.monster.id && s.startedAt < p.session.startedAt && !s.setting.mode && s.setting.unit === st.unit && s.setting.level === st.level,
      );
      if (!before) return;
      const xs = (await p.store.attemptsOf(before.id)).filter((a) => !a.again);
      if (xs.length) setPrev({ n: xs.length, self: xs.filter((a) => a.outcome === "first").length });
    })();
  }, [p.store, p.session, p.monster.id]);
  useEffect(() => {
    void p.store.attemptsOf(p.session.id).then(setList);
    // 仲良し度が上がったか。この回の記録を除いた時と比べる
    void p.store.db.attempts.where("monsterId").equals(p.monster.id).toArray().then((all) => {
      const before = bondOf(all.filter((a) => a.sessionId !== p.session.id)).level;
      const after = bondOf(all).level;
      setBondUp(after > before && p.monster.seenStage !== "egg" ? after : null);
    });
  }, [p.store, p.session.id, p.monster.id, p.monster.seenStage]);
  // 勝ち・レベルアップ・負けの みじかい曲
  useEffect(() => {
    if (!list || !list.length) return;
    const { end } = battleOf(p.session.setting.count, p.session.myMax, list, optsOf(p.session));
    const up = growthOf(p.monster.xp).level > growthOf(p.session.xpBefore).level;
    const t = setTimeout(() => jingle(end === "rest" ? "lose" : up ? "level" : "win"), 150);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [list]);
  if (!list) return <main className="page" aria-busy="true" />;

  // 解説のあとに出し直した問題は、同じ1問として数える
  const n = list.filter((a) => !a.again).length;
  const fl = p.floor;
  const dun = p.session.setting.mode === "adventure" ? dungeonOf(p.session.setting.dungeon ?? "") : null;
  const { end } = battleOf(p.session.setting.count, p.session.myMax, list, optsOf(p.session));
  const enemy = enemyOf(p.session.enemy).name;
  const first = list.filter((a) => a.outcome === "first").length;
  const solved = list.filter((a) => a.outcome !== "explained").length;
  const xp = list.reduce((s, a) => s + a.xp, 0);
  const grown = uniq(list.filter((a) => a.selfSolvedLater));
  const thought = uniq(list.filter((a) => a.outcome === "retry" || a.outcome === "hint"));
  const more = uniq(list.filter((a) => a.outcome === "hint" || a.outcome === "explained" || a.again));
  const before = growthOf(p.session.xpBefore);
  const after = growthOf(p.monster.xp);
  const hatch = p.monster.seenStage === "egg" && after.stage === "baby";

  // 冒険：答えないまま ターンが すぎて たおれた時も、結果（入口へ）を出す
  if (n === 0 && !(p.session.team && end))
    return (
      <main className="page">
        <h1>また、やりたい時に来てね。</h1>
        <Btn kind="main" onClick={p.onHome}>
          ホームへ
        </Btn>
      </main>
    );
  return (
    <main className="page result">
      <h1>
        <T>
          {p.tower
            ? `${p.tower.floor}{階|かい}までのぼった！`
            : fl?.kind === "true"
            ? `{真|しん}の{姿|すがた}の ${enemy}を たおした！`
            : fl?.kind === "truefail"
            ? "{真|しん}の{姿|すがた}は、手ごわい…"
            : fl?.kind === "medal"
            ? "ボスをたおした！"
            : fl?.kind === "next"
              ? `${enemy}をたおした！`
              : fl?.kind === "fail"
                ? "HPがなくなった…"
                : end === "win"
                  ? `${enemy}をたおしたよ！`
                  : end === "rest"
                    ? "ひと{休|やす}みしよう"
                    : `${n}{問|もん}に取り組んだよ`}
        </T>
      </h1>
      {lvUp && (
        <section className="window friend-lvup" aria-live="polite">
          <img src={ENEMIES[lvUp.id].image} alt="" width={72} height={72} />
          <p>
            <T>{`${ENEMIES[lvUp.id].name}の レベルが ${lvUp.level}に あがった！`}</T>
          </p>
        </section>
      )}
      {evo && (
        <section className={`window invite friend-evo${evo.after ? " got" : " asking"}`} aria-live="polite">
          <div className="evo-pics">
            <img className="from" src={ENEMIES[evo.from].image} alt="" width={120} height={120} />
            <img className="to" src={ENEMIES[evo.to].image} alt="" width={120} height={120} />
          </div>
          <p className="say">
            <T>
              {evo.after
                ? `${ENEMIES[evo.from].name}は ${ENEMIES[evo.to].name}に {進化|しんか}した！`
                : `おや？ ${ENEMIES[evo.from].name}の ようすが…！`}
            </T>
          </p>
        </section>
      )}
      {invite && invite.state !== "no" && (
        <section className={`window invite ${invite.state === "ask" ? "asking" : "got"}`} aria-live="polite">
          <img src={ENEMIES[invite.id].image} alt="" width={120} height={120} />
          <div>
            <p className="say">
              <T>
                {invite.state === "ask"
                  ? `${ENEMIES[invite.id].name}が {仲間|なかま}に なりたそうに こちらを 見ている！`
                  : `${ENEMIES[invite.id].name}が {仲間|なかま}に なった！ ずかんで えらぶと、いっしょに たたかえるよ。`}
              </T>
            </p>
            {invite.state === "ask" && (
              <div className="row two">
                <Btn kind="main" onClick={() => answer(true)}>
                  <T>{"{仲間|なかま}にする"}</T>
                </Btn>
                <Btn onClick={() => answer(false)}>やめておく</Btn>
              </div>
            )}
          </div>
        </section>
      )}
      {fl && (
        <section className={`window floor-result ${fl.kind}`}>
          {fl.kind === "medal" && <Medal size={96} />}
          {fl.kind === "true" && <Medal size={96} true />}
          <p>
            <T>
              {fl.kind === "true"
                ? `${dun!.name}の {真|しん}のメダルを 手に入れた！ ずかんの メダルが かがやいている。`
                : fl.kind === "truefail"
                ? "しゅぎょうで こうげき・まもり・たいりょくを 上げたり、わざを おぼえたりして、また いどもう！"
                : fl.kind === "medal"
                ? `${dun!.name}のメダルをゲット！ ずかんにのったよ。`
                : fl.kind === "next"
                  ? `のこりHP ${fl.hp}。どうくつの先へ、すすもう！`
                  : fl.kind === "fail"
                    ? "しゅぎょうで レベルを 上げてから、もう一度 ちょうせんしよう。見つけたかぎは、そのまま持っているよ。といた{分|ぶん}の{経験値|けいけんち}は、ちゃんと入っているよ。"
                    : `のこりHP ${fl.hp}。このバトルのつづきから、またちょうせんできるよ。`}
            </T>
          </p>
        </section>
      )}
      {p.tower && (
        <section className={`window floor-result${p.tower.record ? " medal" : ""}`}>
          <p>
            <T>{p.tower.record ? `{新記録|しんきろく}！ これまでの{最高|さいこう}は${p.tower.best}{階|かい}。` : `これまでの{最高|さいこう}は${p.tower.best}{階|かい}。`}</T>
          </p>
        </section>
      )}
      {end === "rest" && !fl && !p.tower && (
        <p>
          <T>{"HPがなくなったので、バトルはここまで。といた{分|ぶん}の{経験値|けいけんち}は、ちゃんと入っているよ。"}</T>
        </p>
      )}
      {grown.length > 0 && (
        <section className="window">
          <h2>できるようになった</h2>
          <p>前は自分の力だけではむずかしかったけれど、今日はできたよ。</p>
          <ul className="facts">
            {grown.map((a) => (
              <li key={a.id}>
                <T>{label(a)}</T>
              </li>
            ))}
          </ul>
        </section>
      )}
      <dl className="score">
        <div>
          <dt>はじめから自分の力で</dt>
          <dd>
            <T>{`${n}{問|もん}のうち${first}{問|もん}`}</T>
          </dd>
        </div>
        <div>
          <dt>さいごにできた</dt>
          <dd>
            <T>{`${n}{問|もん}のうち${solved}{問|もん}`}</T>
          </dd>
        </div>
      </dl>
      {thought.length > 0 && (
        <section>
          <h2>考えなおして、できた</h2>
          <ul className="facts">
            {thought.map((a) => (
              <li key={a.id}>
                <T>{label(a)}</T>
              </li>
            ))}
          </ul>
        </section>
      )}
      {more.length > 0 && (
        <section>
          <h2>
            <T>{"もう少し しゅぎょうしたい"}</T>
          </h2>
          <ul className="facts soft">
            {more.map((a) => (
              <li key={a.id}>
                <T>{label(a)}</T>
              </li>
            ))}
          </ul>
        </section>
      )}
      {p.session.team && !p.session.team.some((t) => t.me) ? (
        // さいしょの モンスターが 手持ちに いない時は、手持ちの 仲間が 育つ
        <section className="window gain team-gain">
          <span className="team-faces">
            {p.session.team.map((t) => (
              <img key={t.id} src={ENEMIES[t.id as EnemyId].image} alt="" width={56} height={56} />
            ))}
          </span>
          <p>
            <T>{`てもちの 仲間に {経験値|けいけんち} ＋${xp}`}</T>
          </p>
        </section>
      ) : (
      <section className="window gain">
        <MonsterArt species={p.monster.species} stage={p.monster.seenStage} branch={p.monster.branch} size={96} idle={hatch || p.grow} />
        <div>
          <p>
            <T>{hatch ? "あれ、たまごのようすが…" : p.grow ? "あれ、ようすが…" : after.level > before.level && before.stage === "baby" ? `{経験値|けいけんち} ＋${xp}　レベル${before.level}から${after.level}になった！` : `{経験値|けいけんち} ＋${xp}`}</T>
          </p>
          {!hatch && <Bar value={after.into} max={after.need} label="けいけんち" />}
          {bondUp && (
            <p className="bond-up">
              <Heart on />
              <T>{`なかよし{度|ど}が${bondUp}になった！`}</T>
            </p>
          )}
        </div>
      </section>
      )}
      {(!p.session.setting.mode || p.session.setting.mode === "nigate") && <TrainGain list={list} train={p.monster.train} />}
      {prev && (
        <section className="window compare">
          <p>
            <T>{`前回：${prev.n}{問|もん}のうち${prev.self}{問|もん}　→　今回：${n}{問|もん}のうち${first}{問|もん}を、さいしょから自分の力で`}</T>
          </p>
        </section>
      )}
      {!hatch && !p.grow && p.weak > 0 && p.session.setting.mode !== "nigate" && (
        <section className="window suggest">
          <p>
            <T>{`もう一度ためしたい{問題|もんだい}が${Math.min(p.weak, 10)}こあるよ。`}</T>
          </p>
          <Btn onClick={p.onWeak}>
            <T>{"リベンジする"}</T>
          </Btn>
        </section>
      )}
      {invite?.state === "ask" ? null : hatch || p.grow ? (
        <nav className="row two after">
          <Btn kind="main" onClick={hatch ? p.onHatch : p.onGrow}>
            {hatch ? "たまごを見る" : "ようすを見る"}
          </Btn>
          <Btn onClick={p.onHome}>
            <T>{"きょうは ここまで"}</T>
          </Btn>
        </nav>
      ) : p.tower ? (
        <nav className="row three after">
          <Btn kind="main" onClick={p.onTower}>
            <T>{"もう一度のぼる"}</T>
          </Btn>
          <Btn onClick={p.onAdventure}>
            <T>{"せかいちずへ"}</T>
          </Btn>
          <Btn onClick={p.onHome}>
            <T>{"きょうは ここまで"}</T>
          </Btn>
        </nav>
      ) : fl ? (
        <nav className="row three after">
          {fl.kind === "medal" || fl.kind === "true" ? (
            <Btn kind="main" onClick={p.onZukan}>
              ずかんを見る
            </Btn>
          ) : fl.kind === "truefail" ? (
            <Btn kind="main" onClick={p.onTrue}>
              <T>{"もう一度 いどむ"}</T>
            </Btn>
          ) : fl.kind === "fail" ? (
            // まけた時は、しゅぎょうで レベルを 上げてから
            <Btn kind="main" className="train-btn" onClick={p.onTrain}>
              <T>{"しゅぎょうで きたえる"}</T>
            </Btn>
          ) : (
            <Btn kind="main" onClick={fl.kind === "stay" ? p.onFloor : p.onBoard}>
              <T>{fl.kind === "next" ? "ダンジョンにもどる" : "バトルの つづき"}</T>
            </Btn>
          )}
          {fl.kind === "fail" ? (
            <Btn onClick={p.onBoard}>
              <T>{"入口から ちょうせん"}</T>
            </Btn>
          ) : (
            <Btn onClick={p.onAdventure}>
              <T>{"せかいちずへ"}</T>
            </Btn>
          )}
          <Btn onClick={p.onHome}>
            <T>{"きょうは ここまで"}</T>
          </Btn>
        </nav>
      ) : (
        <nav className="row three after">
          <Btn onClick={p.onAgain}>
            <T>{"同じ しゅぎょうを もう一度"}</T>
          </Btn>
          <Btn onClick={p.onOther}>
            <T>{"べつの しゅぎょうを する"}</T>
          </Btn>
          <Btn onClick={p.onHome}>
            <T>{"きょうは ここまで"}</T>
          </Btn>
        </nav>
      )}
    </main>
  );
}
