import { useState } from "react";
import { GAME } from "../../config/game";
import { DANS, SPECIAL } from "../../engine/units/kuku";
import type { Level, PracticeSetting, UnitId } from "../../engine/types";
import { UNITS } from "../../engine/units";
import { Btn, T } from "../bits";
import { LEVEL_NAME } from "./describe";

export function Prepare({ last, onStart, onBack }: { last: PracticeSetting | null; onStart: (s: PracticeSetting) => Promise<void>; onBack: () => void }) {
  const [unitId, setUnit] = useState<UnitId>(last?.unit ?? "kuku");
  const unit = UNITS[unitId];
  const [level, setLevel] = useState<Level>(last?.level ?? 1);
  const [one, setOne] = useState(last?.level === 1 ? (last.dans[0] ?? 2) : 2);
  const [many, setMany] = useState<number[]>(last?.level === 2 && last.dans.length > 1 ? last.dans : [2, 5]);
  const [count, setCount] = useState(last?.count ?? 10);
  const [kinds, setKinds] = useState<number[]>(last?.unit === "tani" && last.dans.length ? last.dans : [1, 2, 3, 4]);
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
          <T>{"算数の{練習|れんしゅう}"}</T>
        </h1>
      </header>
      <fieldset>
        <legend>
          <T>{"何を{練習|れんしゅう}する？"}</T>
        </legend>
        <div className="row units">
          {Object.values(UNITS).map((u) => (
            <button key={u.id} type="button" className="chip" aria-pressed={unitId === u.id} onClick={() => setUnit(u.id)}>
              <T>{u.name}</T>
            </button>
          ))}
        </div>
      </fieldset>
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
            <T>{"どの{単位|たんい}にする？（いくつでも）"}</T>
          </legend>
          <div className="row four">
            {unit.topics.map((t, i) => (
              <button key={t} type="button" className="chip" aria-pressed={kinds.includes(i + 1)} onClick={() => setKinds((xs) => (xs.includes(i + 1) ? xs.filter((x) => x !== i + 1) : [...xs, i + 1].sort()))}>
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
          <T>{"バトルを{始|はじ}める"}</T>
        </Btn>
      </footer>
    </main>
  );
}
