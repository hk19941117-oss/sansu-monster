import { useCallback, useEffect, useRef, useState } from "react";
import { GAME } from "../../config/game";
import { isCorrect, parseInt10 } from "../../engine/judge";
import { outcomeOf } from "../../engine/progress";
import { UNITS } from "../../engine/units";
import type { Monster, Session, Store } from "../../storage/db";
import { Btn, Dots, MonsterArt, T } from "../bits";

type Phase = "answer" | "choose" | "right" | "explain";
const PRAISE = { first: "{正解|せいかい}！", retry: "もう一度考えて、できたね！", hint: "ヒントを手がかりに、できたね！" } as const;

export function Play({ store, session, monster, onDone, onError }: { store: Store; session: Session; monster: Monster; onDone: () => void; onError: (e: unknown) => void }) {
  const [index, setIndex] = useState(session.index);
  const [raw, setRaw] = useState("");
  const [phase, setPhase] = useState<Phase>("answer");
  const [inputs, setInputs] = useState<number[]>([]);
  const [hintStep, setHintStep] = useState(0);
  const [slow, setSlow] = useState(false);
  const [asking, setAsking] = useState(false);
  const shownAt = useRef(performance.now());
  const askedAt = useRef(performance.now());
  const firstMs = useRef<number | null>(null);
  const hidden = useRef(false);
  const rushes = useRef(0);
  const rushed = useRef(false);
  const saving = useRef<Promise<unknown> | null>(null);
  const moving = useRef(false);

  const question = session.questions[index];
  const unit = UNITS[question.unit];
  const hints = unit.hints(question);
  const explain = unit.explain(question);
  const total = session.questions.length;

  useEffect(() => {
    const f = () => document.hidden && (hidden.current = true);
    document.addEventListener("visibilitychange", f);
    return () => document.removeEventListener("visibilitychange", f);
  }, []);

  const finish = useCallback(
    (p: { inputs: number[]; explained: boolean }) => {
      saving.current ??= store
        .finishQuestion(session.id, index, {
          inputs: p.inputs,
          outcome: outcomeOf({ tries: p.inputs.length, hintSteps: hintStep, explained: p.explained }),
          hintSteps: hintStep,
          elapsedMs: hidden.current ? null : firstMs.current,
          rushed: rushed.current,
        })
        .catch(onError);
    },
    [store, session.id, index, hintStep, onError],
  );

  // 保存が終わってから次へ進む。急いで押しても、最後の1問が消えないようにする
  const next = useCallback(async () => {
    if (moving.current) return;
    moving.current = true;
    await saving.current;
    if (index + 1 >= total) return onDone();
    moving.current = false;
    setIndex(index + 1);
    setRaw("");
    setPhase("answer");
    setInputs([]);
    setHintStep(0);
    setSlow(false);
    firstMs.current = null;
    hidden.current = false;
    rushed.current = false;
    saving.current = null;
    shownAt.current = askedAt.current = performance.now();
  }, [index, total, onDone]);

  const quit = async () => {
    if (moving.current) return;
    moving.current = true;
    await saving.current;
    onDone();
  };

  const submit = useCallback(() => {
    const a = parseInt10(raw);
    if (!a || phase !== "answer") return;
    const now = performance.now();
    if (firstMs.current === null) firstMs.current = Math.round(now - shownAt.current);
    const all = [...inputs, a.value];
    setInputs(all);
    if (isCorrect(unit.answer(question), a)) {
      rushes.current = 0;
      setPhase("right");
      finish({ inputs: all, explained: false });
      return;
    }
    rushes.current = now - askedAt.current < GAME.rushMs ? rushes.current + 1 : 0;
    if (rushes.current >= GAME.rushCount) {
      rushed.current = true;
      setSlow(true);
    }
    setPhase("choose");
  }, [raw, phase, inputs, unit, question, finish]);

  const resume = (withHint: boolean) => {
    if (withHint) setHintStep((h) => Math.min(h + 1, hints.length));
    setRaw("");
    askedAt.current = performance.now();
    setPhase("answer");
  };

  // 正解の時は短く見せて次へ。押せばすぐ進む
  useEffect(() => {
    if (phase !== "right") return;
    const id = setTimeout(() => void next(), inputs.length > 1 ? 1600 : 800);
    return () => clearTimeout(id);
  }, [phase, next, inputs.length]);

  const press = useCallback((k: string) => {
    setRaw((r) => (k === "del" ? r.slice(0, -1) : r.length >= 3 ? r : r + k));
  }, []);
  useEffect(() => {
    const f = (e: KeyboardEvent) => {
      if (asking || e.ctrlKey || e.metaKey || e.altKey || e.repeat) return;
      const onButton = e.target instanceof HTMLButtonElement;
      if (phase === "answer") {
        if (/^[0-9]$/.test(e.key)) press(e.key);
        else if (e.key === "Backspace") press("del");
        else if (e.key === "Enter" && raw) {
          e.preventDefault();
          submit();
        }
      } else if (phase === "right" && e.key === "Enter") {
        e.preventDefault();
        void next();
      } else if (phase === "explain" && e.key === "Enter" && !onButton) void next();
    };
    window.addEventListener("keydown", f);
    return () => window.removeEventListener("keydown", f);
  }, [phase, raw, press, submit, next, asking]);

  const hint = hintStep > 0 ? hints[hintStep - 1] : null;
  const outcome = outcomeOf({ tries: inputs.length, hintSteps: hintStep, explained: false });

  return (
    <main className="play">
      <header>
        <Btn kind="quiet" onClick={() => setAsking(true)}>
          <T>{"ここで{終|お}わる"}</T>
        </Btn>
        <span className="left">
          <T>{`${index + 1}{問|もん}目　のこり${total - index - 1}{問|もん}`}</T>
        </span>
        <MonsterArt species={monster.species} stage={monster.seenStage} size={48} />
      </header>

      <div className="board">
        <section className="ask">
          <p className="formula">
            <span>{unit.text(question)}＝</span>
            <output className={`slot ${phase}`} aria-label="答え">
              {phase === "explain" ? unit.answer(question).value : raw || "\u00a0"}
            </output>
          </p>

          <div className="say" role="status">
            {phase === "right" && (
              <p className="good">
                <T>{PRAISE[outcome as keyof typeof PRAISE]}</T>
              </p>
            )}
            {phase === "choose" && <p>{slow ? "ゆっくり考えてみよう。どうする？" : "もう少し考えてみよう。どうする？"}</p>}
            {phase === "explain" && (
              <p>
                <T>{explain.text}</T>
              </p>
            )}
            {phase === "answer" && hint && (
              <p>
                <T>{hint.text}</T>
              </p>
            )}
          </div>
          {phase === "answer" && hint?.dots && <Dots {...hint.dots} caption />}
          {phase === "explain" && explain.dots && <Dots {...explain.dots} caption />}
        </section>

        <section className="hand">
          {phase === "choose" ? (
            <div className="choices">
              <Btn autoFocus onClick={() => resume(false)}>
                もう一度考える
              </Btn>
              {hintStep < hints.length && (
                <Btn onClick={() => resume(true)}>{hintStep ? "つぎのヒントを見る" : "ヒントを見る"}</Btn>
              )}
              <Btn
                onClick={() => {
                  setPhase("explain");
                  finish({ inputs, explained: true });
                }}
              >
                <T>{"{正解|せいかい}と{解説|かいせつ}を見る"}</T>
              </Btn>
            </div>
          ) : phase === "explain" || phase === "right" ? (
            <Btn kind="main" className="next" onClick={next}>
              {index + 1 >= total ? "けっかを見る" : "つぎへ"}
            </Btn>
          ) : (
            <div className="keys">
              {["7", "8", "9", "4", "5", "6", "1", "2", "3", "0"].map((k) => (
                <button key={k} type="button" className="key" onClick={() => press(k)}>
                  {k}
                </button>
              ))}
              <button type="button" className="key word" onClick={() => press("del")} disabled={!raw}>
                <T>{"{消|け}す"}</T>
              </button>
              <button type="button" className="key word go" onClick={submit} disabled={!raw}>
                答える
              </button>
            </div>
          )}
        </section>
      </div>

      {asking && (
        <div className="veil">
          <div className="window dialog" role="dialog" aria-modal="true" aria-labelledby="quit">
            <h2 id="quit">
              <T>{"ここで{終|お}わる？"}</T>
            </h2>
            <p>
              <T>{"ここまでの{記録|きろく}は、のこっているよ。"}</T>
            </p>
            <Btn autoFocus onClick={quit}>
              <T>{"{終|お}わる"}</T>
            </Btn>
            <Btn onClick={() => setAsking(false)}>つづける</Btn>
          </div>
        </div>
      )}
    </main>
  );
}
