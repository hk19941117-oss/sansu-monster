import { useState } from "react";
import { GAME } from "../../config/game";
import { DANS, SPECIAL } from "../../engine/units/kuku";
import type { Level, PracticeSetting, UnitId } from "../../engine/types";
import { UNITS } from "../../engine/units";
import { Bar, Btn, T } from "../bits";
import { STAT_NAME, TRAIN, wazaOf, type Train } from "../../engine/train";
import { FUTURE } from "../../engine/units";
import { LEVEL_NAME } from "./describe";

export function Prepare({ last, train, onStart, onBack }: { last: PracticeSetting | null; train?: Train; onStart: (s: PracticeSetting) => Promise<void>; onBack: () => void }) {
  const [unitId, setUnit] = useState<UnitId>(last?.unit ?? "kuku");
  const unit = UNITS[unitId];
  const [level, setLevel] = useState<Level>(last?.level ?? 1);
  const [one, setOne] = useState(last?.level === 1 ? (last.dans[0] ?? 2) : 2);
  const [many, setMany] = useState<number[]>(last?.level === 2 && last.dans.length > 1 ? last.dans : [2, 5]);
  const [count, setCount] = useState(last?.count ?? 10);
  // 中の種類は、練習ごとに覚えておく。最初は全部
  const [picked, setPicked] = useState<Partial<Record<UnitId, number[]>>>(last && UNITS[last.unit].topics && last.dans.length ? { [last.unit]: last.dans } : {});
  const kinds = picked[unitId] ?? (unit.topics ?? []).map((_, i) => i + 1);
  const toggle = (n: number) => setPicked({ ...picked, [unitId]: kinds.includes(n) ? kinds.filter((x) => x !== n) : [...kinds, n].sort((a, b) => a - b) });
  const [busy, setBusy] = useState(false);
  const pick = (d: number) =>
    level === 1 ? setOne(d) : setMany((xs) => (xs.includes(d) ? xs.filter((x) => x !== d) : [...xs, d].sort((a, b) => (a || 10) - (b || 10))));
  const few = unit.dans && level === 2 && many.length < 2;
  const none = !!unit.topics && kinds.length === 0;
  return (
    <main className="page">
      <header>
        <Btn kind="quiet" onClick={onBack}>
          もどる
        </Btn>
        <h1>
          <T>{"しゅぎょうの{間|ま}"}</T>
        </h1>
      </header>
      <fieldset>
        <legend>
          <T>{"どの しゅぎょうを する？"}</T>
        </legend>
        <div className="unit-group">
          <div className="row units">
            {Object.values(UNITS)
              .filter((u) => !FUTURE.includes(u.id))
              .map((u) => (
                <button key={u.id} type="button" className="chip" aria-pressed={unitId === u.id} onClick={() => setUnit(u.id)}>
                  <T>{u.name}</T>
                </button>
              ))}
          </div>
          <h3>
            <T>{"{未来|みらい}の{大陸|たいりく}（これから{習|なら}う{問題|もんだい}）"}</T>
          </h3>
          <div className="row units">
            {FUTURE.map((id) => UNITS[id]).map((u) => (
              <button key={u.id} type="button" className="chip" aria-pressed={unitId === u.id} onClick={() => setUnit(u.id)}>
                <T>{u.name}</T>
                <span className="grade">
                  <T>{`${u.grade}{年|ねん}から`}</T>
                </span>
              </button>
            ))}
          </div>
        </div>
      </fieldset>
      {unit.idea && (
        <section className="window idea-card">
          <h2>
            <T>{"3年と つながる しくみ"}</T>
          </h2>
          <p>
            <T>{unit.idea}</T>
          </p>
        </section>
      )}
      <WazaCard unit={unitId} train={train} />
      <fieldset>
        <legend>むずかしさ</legend>
        <div className="row three">
          {([1, 2, 3] as const).map((v) => (
            <button key={v} type="button" className="chip" aria-pressed={level === v} onClick={() => setLevel(v)}>
              {LEVEL_NAME[v]}
              <small>
                <T>{unit.levels[v - 1]}</T>
              </small>
            </button>
          ))}
        </div>
      </fieldset>
      {unit.dans && level !== 3 && (
        <fieldset>
          <legend>
            <T>{level === 1 ? "どの{段|だん}にする？" : "どの{段|だん}をまぜる？（2つより多く）"}</T>
          </legend>
          <div className="row dans">
            {[...DANS, SPECIAL].map((d) => (
              <button key={d} type="button" className={`chip${d === SPECIAL ? " wide" : ""}`} aria-pressed={level === 1 ? one === d : many.includes(d)} onClick={() => pick(d)}>
                {d === SPECIAL ? "0と10" : d}
              </button>
            ))}
          </div>
        </fieldset>
      )}
      {unit.topics && (
        <fieldset>
          <legend>
            <T>{unitId === "mix" || unitId === "mirai" ? "どれをまぜる？（いくつでも）" : "どの{単位|たんい}にする？（いくつでも）"}</T>
          </legend>
          <div className={unitId === "mix" || unitId === "mirai" ? "row units" : "row four"}>
            {unit.topics.map((t, i) => (
              <button key={t} type="button" className="chip" aria-pressed={kinds.includes(i + 1)} onClick={() => toggle(i + 1)}>
                <T>{t}</T>
              </button>
            ))}
          </div>
        </fieldset>
      )}
      <fieldset>
        <legend>
          <T>{"{問題|もんだい}の数"}</T>
        </legend>
        <div className="row five">
          {GAME.questionCounts.map((n) => (
            <button key={n} type="button" className="chip" aria-pressed={count === n} onClick={() => setCount(n)}>
              {n}
            </button>
          ))}
        </div>
      </fieldset>
      <footer>
        <p className="small" role="status">
          <T>{few ? "{段|だん}を2つえらぶと、{始|はじ}められるよ。" : none ? "1つえらぶと、{始|はじ}められるよ。" : "{閉|と}じても、「つづきから」でまた{始|はじ}められるよ。"}</T>
        </p>
        <Btn
          kind="main"
          disabled={few || none || busy}
          onClick={() => {
            setBusy(true);
            onStart({ unit: unitId, level, dans: unit.topics ? kinds : !unit.dans ? [] : level === 3 ? DANS : level === 1 ? [one] : many, count }).catch(() => setBusy(false));
          }}
        >
          <T>{"しゅぎょう かいし！"}</T>
        </Btn>
      </footer>
    </main>
  );
}

/** えらんだ しゅぎょうで おぼえる わざと、上がる力 */
function WazaCard({ unit, train }: { unit: UnitId; train?: Train }) {
  const t = TRAIN[unit];
  const w = wazaOf(train, unit);
  return (
    <section className="window train-card">
      <p>
        <b className="waza-name">{`わざ「${t.waza}」`}</b>
        {w.level ? `　Lv${w.level}` : "　まだ おぼえていない"}
      </p>
      {w.next ? (
        <>
          <Bar value={w.count} max={w.next} label="わざ" />
          <p className="small">
            <T>{`あと${w.next - w.count}{問|もん} {正解|せいかい}すると、${w.level ? `Lv${w.level + 1}に なる` : "おぼえる"}よ。`}</T>
          </p>
        </>
      ) : (
        <p className="small">さいこうの レベル！</p>
      )}
      <p className="small">
        <T>{`{正解|せいかい}するたびに、${STAT_NAME[t.stat]}も {上|あ}がる。わざを おぼえると、バトルで わざゲージが {満|まん}タンの{時|とき}に {大|おお}ダメージを{出|だ}せるよ。`}</T>
      </p>
    </section>
  );
}
