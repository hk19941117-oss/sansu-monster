import { Fragment, useCallback, useEffect, useRef, useState, type CSSProperties, useMemo } from "react";
import { GAME } from "../../config/game";
import { dungeonOf } from "../../engine/adventure";
import { towerLimitMs } from "../../engine/tower";
import { battleOf, optsOf, powerOf, timeOf, turnMsOf } from "../../engine/battle";
import { TRAIN } from "../../engine/train";
import { encode, fieldsOf, isCorrect, parseAll } from "../../engine/judge";
import { friendGrowthOf, growthOf, outcomeOf } from "../../engine/progress";
import type { Outcome, Question, UnitId } from "../../engine/types";
import { UNITS } from "../../engine/units";
import { ENEMIES, ENEMY_IDS, enemyOf, type EnemyId } from "../../monsters/catalog";
import { friendTotalOf, type Monster, type Session, type Store } from "../../storage/db";
import { sfx } from "../../audio/sound";
import { Bar, Btn, Buddy, buddyOf, Clock, Dots, Hissan, MikataTag, plain, T, TapeFig } from "../bits";
import { mikataOf, type Mikata } from "../../engine/mikata";
import type { Hint } from "../../engine/types";
import { Typed } from "../Typed";
import { Whiteboard, type Stroke } from "../Whiteboard";
import { ELEMENTS } from "../../monsters/elements";
import { Backdrop } from "../Scene";

type Phase = "answer" | "choose" | "right" | "explain" | "timeout";
/** 答えの欄の文字と、今書いている欄 */
type Typed = { v: string[]; at: number };
const EMPTY: Typed = { v: [], at: 0 };
type Done = { outcome: Outcome; again: boolean; inputs?: number[]; unit?: UnitId; waza?: boolean };
/** ?wait=0 の時は、解説を読む時間を待たない（テスト用） */
const READ_WAIT = typeof location !== "undefined" && new URLSearchParams(location.search).get("wait") === "0" ? 0 : 1;
const PRAISE = { first: "{正解|せいかい}！", retry: "もう一度考えて、できたね！", hint: "ヒントを手がかりに、できたね！" } as const;

type Props = { store: Store; session: Session; monster: Monster; onDone: () => void; onRest: () => void; onError: (e: unknown) => void };

/** 途中から再開した時のために、ここまでの解答を読んでからバトルを始める */
export function Play(p: Props) {
  const [past, setPast] = useState<Done[] | null>(null);
  useEffect(() => {
    p.store.attemptsOf(p.session.id).then(setPast).catch(p.onError);
  }, [p.store, p.session.id, p.onError]);
  return past ? <Battle {...p} past={past} /> : <main className="play" aria-busy="true" />;
}

function Battle({ store, session, monster, past, onDone, onRest, onError }: Props & { past: Done[] }) {
  const [at, setAt] = useState<{ index: number; questions: Question[] }>({ index: session.index, questions: session.questions });
  const [done, setDone] = useState<Done[]>(past);
  // わざの じゅんび（ゲージが満タンの時に ボタンを おす。次に正解すると わざが出る）
  const [armed, setArmed] = useState(false);
  const [typed, setTyped] = useState<Typed>(EMPTY);
  const [notice, setNotice] = useState<string | null>(null);
  const [phase, setPhase] = useState<Phase>("answer");
  const [inputs, setInputs] = useState<number[]>([]);
  const [hintStep, setHintStep] = useState(0);
  const [slow, setSlow] = useState(false);
  /** 制限時間のうち使った時間（ミリ秒）と、数え直した回数 */
  const [used, setUsed] = useState(0);
  // 冒険（時間で区切る ターン）：いまの ターンの 番号、使った 時間、相手が こうげきしている あいだ
  const [turnNo, setTurnNo] = useState(session.turns ?? 0);
  const [turnUsed, setTurnUsed] = useState(0);
  // ターンの おわり：mine（こちらの こうげき）→ foe（相手の こうげき）
  const [stage, setStage] = useState<null | "mine" | "foe">(null);
  const foeTurn = stage !== null;
  const foeTurnRef = useRef(false);
  foeTurnRef.current = foeTurn;
  // 問題が なくなった時は、すぐに ターンを おえる（ためた ちからで こうげきしてから おわる）
  const outRef = useRef(false);
  /** timeout の場面が、時間切れか（time）、タワーでのまちがいか（wrong） */
  const [miss, setMiss] = useState<"time" | "wrong">("time");
  const [round, setRound] = useState(0);
  // ホワイトボード。開いている間は制限時間が止まる。かいたものは、その問題のあいだ残る
  const [board, setBoard] = useState(false);
  const [strokes, setStrokes] = useState<Stroke[]>([]);
  const shownAt = useRef(performance.now());
  const askedAt = useRef(performance.now());
  const firstMs = useRef<number | null>(null);
  const hidden = useRef(false);
  const rushes = useRef(0);
  const rushed = useRef(false);
  const saving = useRef<Promise<unknown> | null>(null);
  const moving = useRef(false);
  /** この問題で、答えている時間の合計（仲良し度に使う。1回ごとに制限時間まで） */
  const active = useRef(0);

  const { index } = at;
  const question = at.questions[index];
  const again = !!question.again;
  const unit = UNITS[question.unit];
  const hints = unit.hints(question);
  // しゅぎょう（練習・リベンジ）では、くわしい解説（前に習ったこと・考え方・たしかめ・この先）を出す
  const practice = !session.setting.mode || session.setting.mode === "nigate";
  const explain = practice && unit.detail ? unit.detail(question) : unit.explain(question);
  // 未来の大陸の問題：3年のどの学習とつながっているか。正解した時は、しくみの一言を出す
  const link = unit.bridge?.(question) ?? null;
  const linked = !!link && session.setting.mode !== "tower";
  // 未来の大陸で正解した時：こうげきを見せてから、しくみのくわしい解説を出す（式は消す）
  const [why, setWhy] = useState(false);
  useEffect(() => {
    setWhy(false);
    if (phase !== "right" || !linked) return;
    const t = setTimeout(() => setWhy(true), 1100);
    return () => clearTimeout(t);
  }, [phase, linked]);
  const rightDoc = why && phase === "right" && explain.text.startsWith("【");
  // くわしい解説を出している時（式・コメント・タイマーは消して、解説だけを見せる）
  const docMode = rightDoc || ((phase === "explain" || (phase === "timeout" && (linked || practice))) && explain.text.startsWith("【"));
  // 「次の問題へ」は、解説を読む時間がたってから出す（長い解説ほど長く。2.5〜8秒）
  const waitMs = docMode ? Math.min(7000, 2000 + docParts(explain.text).main.join("").replace(/\|[^}]*\}|[{}]/g, "").length * 25) * READ_WAIT : 0;
  const [readFor, setReadFor] = useState<{ q: unknown; ph: string } | null>(null);
  useEffect(() => {
    if (!docMode) return;
    const t = setTimeout(() => setReadFor({ q: question, ph: phase }), waitMs);
    return () => clearTimeout(t);
  }, [docMode, waitMs, question, phase]);
  const canNext = phase === "right" && linked && !why ? false : !docMode || (readFor?.q === question && readFor.ph === phase);
  const parts = unit.parts(question);
  const count = parts.length - 1;
  const raws = Array.from({ length: count }, (_, i) => typed.v[i] ?? "");
  const full = raws.every(Boolean);
  const state = battleOf(session.setting.count, session.myMax, done, optsOf({ ...session, turns: turnNo }));
  const timed = !!session.team;
  // テスト用：?turnms=800 で ターンを 短くできる
  const turnLimit = timed ? Number(new URLSearchParams(location.search).get("turnms")) || turnMsOf(session.setting.unit, timeOf(session.rank)) : 0;
  const tower = session.setting.mode === "tower";
  /** 無限タワーで、今いる階（正解した数＋1） */
  const floor = done.filter((d) => d.outcome === "first").length + 1;
  const limit = tower ? towerLimitMs(floor, question.unit) : (GAME.time.base[session.setting.level] ?? 20) * (GAME.time.pace[question.unit] ?? 1) * timeOf(session.rank) * 1000;

  useEffect(() => {
    const f = () => document.hidden && (hidden.current = true);
    document.addEventListener("visibilitychange", f);
    return () => document.removeEventListener("visibilitychange", f);
  }, []);

  const finish = useCallback(
    (p: { inputs: number[]; explained: boolean; timedOut?: boolean }) => {
      if (saving.current) return;
      const outcome = outcomeOf({ tries: p.inputs.length, hintSteps: hintStep, explained: p.explained });
      const fire = armed && !p.explained;
      setDone((d) => [...d, { outcome: again && outcome === "first" ? "retry" : outcome, again, inputs: p.inputs, unit: question.unit, ...(fire ? { waza: true } : {}), ...(timed ? { turn: turnNo } : {}) }]);
      if (fire) setArmed(false);
      saving.current = store
        .finishQuestion(session.id, index, {
          inputs: p.inputs,
          outcome,
          hintSteps: hintStep,
          elapsedMs: hidden.current ? null : firstMs.current,
          rushed: rushed.current,
          timedOut: p.timedOut,
          activeMs: Math.round(active.current),
          waza: fire,
          ...(timed ? { turn: turnNo } : {}),
        })
        .catch(onError);
    },
    [store, session.id, index, hintStep, again, onError, question.unit, armed, timed, turnNo],
  );

  // 保存が終わってから次へ進む。急いで押しても、最後の1問が消えないようにする
  const next = useCallback(async () => {
    if (moving.current) return;
    moving.current = true;
    await saving.current;
    const s = await store.session(session.id);
    if (!s || s.endedAt) return onDone();
    if (s.index >= s.questions.length) {
      // 冒険：問題が なくなったら、すぐ ターンを おえて、ためた ちからで こうげき
      if (timed && !outRef.current) {
        outRef.current = true;
        moving.current = false;
        setTurnUsed(Number.MAX_SAFE_INTEGER);
        return;
      }
      return onDone();
    }
    if (await store.restUntil()) return onRest();
    moving.current = false;
    setAt({ index: s.index, questions: s.questions });
    setTyped(EMPTY);
    setStrokes([]);
    setBoard(false);
    setUsed(0);
    active.current = 0;
    setPhase("answer");
    setInputs([]);
    setHintStep(0);
    setSlow(false);
    firstMs.current = null;
    hidden.current = false;
    rushed.current = false;
    saving.current = null;
    shownAt.current = askedAt.current = performance.now();
  }, [store, session.id, onDone, onRest, timed]);

  const submit = useCallback(() => {
    if (phase !== "answer" || foeTurnRef.current) return;
    const a = parseAll(raws);
    if (!a) {
      // まだ空の欄があれば、そこへ進む
      if (raws[typed.at]) setTyped((t) => ({ ...t, at: raws.findIndex((r) => !r) }));
      return;
    }
    const now = performance.now();
    if (firstMs.current === null) firstMs.current = Math.round(now - shownAt.current);
    const all = [...inputs, encode(a)];
    setInputs(all);
    active.current += Math.min(used, limit);
    if (isCorrect(unit.answer(question), a)) {
      rushes.current = 0;
      setPhase("right");
      finish({ inputs: all, explained: false });
      return;
    }
    // 無限タワー：まちがえたら、答えを見せて次の問題へ
    if (tower) {
      setMiss("wrong");
      setPhase("timeout");
      finish({ inputs: all, explained: true });
      return;
    }
    rushes.current = now - askedAt.current < GAME.rushMs ? rushes.current + 1 : 0;
    if (rushes.current >= GAME.rushCount) {
      rushed.current = true;
      setSlow(true);
    }
    setNotice(unit.notice?.(question, a) ?? null);
    setPhase("choose");
  }, [raws, typed.at, phase, inputs, unit, question, finish, used, limit, tower]);

  // 制限時間。答える時だけ進み、ヒントのあとや「もう一度」では、また最初から。画面が隠れている間は止める。
  // バトルの始めは、カプセルからモンスターが出てくるまで進めない
  const introEnd = useRef(performance.now() + (document.querySelector(".app.still") ? 0 : 1800));
  useEffect(() => {
    if (phase !== "answer" || board) return;
    let last = performance.now();
    const id = setInterval(() => {
      const now = performance.now();
      const add = Math.max(0, now - Math.max(last, introEnd.current));
      if (!document.hidden) setUsed((u) => u + add);
      last = now;
    }, 100);
    return () => clearInterval(id);
  }, [phase, round, index, board]);
  useEffect(() => {
    // 冒険は 1問ごとの 時間切れは なし（ターンの 時間で 区切る）
    if (timed || phase !== "answer" || used < limit) return;
    setMiss("time");
    setPhase("timeout");
    active.current += limit;
    finish({ inputs, explained: true, timedOut: true });
  }, [used, limit, phase, inputs, finish]);
  useEffect(() => {
    // 時間切れで答えを見せた時は、読んでから「次の問題へ」で進む（無限タワーだけは、すぐ次へ）
    if (phase !== "timeout" || !tower) return;
    const id = setTimeout(() => void next(), 2600);
    return () => clearTimeout(id);
  }, [phase, next, tower]);

  // 冒険：ターンの 時間。答える・まちがえて えらぶ・正解の あいだは 進み、解説を 読む あいだと 相手の こうげき中は 止まる
  useEffect(() => {
    if (!timed || foeTurn || state.end || !(phase === "answer" || phase === "choose" || phase === "right")) return;
    let last = performance.now();
    const id = setInterval(() => {
      const now = performance.now();
      // ふえた時間は、ここで 先に 計算する（あとで 計算すると、last が もう かわっている）
      const add = Math.max(0, now - Math.max(last, introEnd.current));
      if (!document.hidden) setTurnUsed((u) => u + add);
      last = now;
    }, 100);
    return () => clearInterval(id);
  }, [timed, foeTurn, phase, state.end]);
  // ためた ちからで もう たおせる時は、時間を またずに ターンを おえる
  const canFinish = timed && !foeTurn && !state.end && (state.turnHits ?? 0) > 0 && battleOf(session.setting.count, session.myMax, done, optsOf({ ...session, turns: turnNo + 1 })).enemyHp === 0;
  useEffect(() => {
    if (canFinish && phase !== "answer") setTurnUsed(Number.MAX_SAFE_INTEGER);
  }, [canFinish, phase]);
  // ターンの おわり：相手が こうげきしてくる
  useEffect(() => {
    if (!timed || foeTurn || state.end || turnUsed < turnLimit) return;
    setStage("mine");
    void (async () => {
      await saving.current;
      const s = await store.endTurn(session.id, turnNo).catch(onError);
      setTurnNo((n) => n + 1);
      const wait = (ms: number) => new Promise((r) => setTimeout(r, document.querySelector(".app.still") ? 150 : ms));
      await wait(1900);
      // 相手が のこっていれば、相手の こうげき（たおした時は 出さない）
      if (s) {
        const list = await store.attemptsOf(session.id);
        const b = battleOf(s.setting.count, s.myMax, list, optsOf(s));
        if (b.end !== "win" && (b.foeLast ?? 0) > 0) {
          setStage("foe");
          await wait(1800);
        }
      }
      setTurnUsed(0);
      setStage(null);
      if (s && (s.endedAt || outRef.current)) void next();
    })();
  }, [timed, foeTurn, state.end, turnUsed, turnLimit, store, session.id, turnNo, onError, next]);

  const resume = (withHint: boolean) => {
    setRound((r) => r + 1);
    setUsed(0);
    if (withHint) setHintStep((h) => Math.min(h + 1, hints.length));
    setTyped(EMPTY);
    askedAt.current = performance.now();
    setPhase("answer");
  };

  // 正解の時は、ボタンを押さなくても次の問題へ進む
  const won = state.end === "win";
  useEffect(() => {
    // 未来の大陸の「しくみ」が出た時は、ボタンを押すまで待つ
    if (phase !== "right" || linked) return;
    const id = setTimeout(() => void next(), won ? 1900 : timed ? 450 : inputs.length > 1 ? 1500 : 850);
    return () => clearTimeout(id);
  }, [phase, next, inputs.length, won, linked]);

  const press = (k: string) => {
    const max = (i: number) => unit.maxLength?.[i] ?? 4;
    setTyped(({ v, at }) => {
      const next = Array.from({ length: count }, (_, i) => v[i] ?? "");
      if (k === "del") {
        // 空の欄で消したら、1つ前の欄にもどる
        const i = next[at] || at === 0 ? at : at - 1;
        next[i] = next[i].slice(0, -1);
        return { v: next, at: i };
      }
      if (next[at].length >= max(at)) return { v, at };
      next[at] += k;
      const go = next[at].length === max(at) && at < count - 1 && !next[at + 1];
      return { v: next, at: go ? at + 1 : at };
    });
  };
  useEffect(() => {
    const f = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey || e.repeat) return;
      const onButton = e.target instanceof HTMLButtonElement;
      if (phase === "answer") {
        if (/^[0-9]$/.test(e.key)) press(e.key);
        else if (e.key === "Backspace") press("del");
        else if (e.key === "Enter" && raws[typed.at]) {
          e.preventDefault();
          submit();
        }
      } else if (!canNext) {
        return;
      } else if (phase === "right" && (!won || linked) && e.key === "Enter" && !onButton) {
        e.preventDefault();
        void next();
      } else if ((phase === "explain" || (phase === "timeout" && !tower)) && e.key === "Enter" && !onButton) void next();
    };
    window.addEventListener("keydown", f);
    return () => window.removeEventListener("keydown", f);
  }, [phase, raws, typed.at, press, submit, next, won, canNext]);

  const hint = hintStep > 0 ? hints[hintStep - 1] : null;
  const outcome = outcomeOf({ tries: inputs.length, hintSteps: hintStep, explained: false });
  const shown = phase === "explain" ? explain : phase === "answer" ? hint : null;
  const answer = phase === "explain" || phase === "timeout" ? fieldsOf(unit.answer(question)) : raws;
  // 式が長い時に、はみ出さないよう文字を小さくするための、おおよその横はば（em）
  const slot = unit.slot ?? 2.1;
  const width = [...plain(parts.join(""))].reduce((n, c) => n + (/[\dA-Za-ln-z]/.test(c) ? 0.66 : 1.02), count * (slot + 0.4));
  // まちがえた時は1問につき1回だけ減る（答え終わると記録から計算した値になる）
  const missed = inputs.length > 0 && (phase === "answer" || phase === "choose");
  // ボスがおこっている時は、まちがいのダメージが2倍
  // 冒険（ターン制）：まちがえた時は「次の ターンの 強い こうげき」、時間切れ・解説の後は「いま うけた こうげき」
  const teamMode = !!state.team;
  const dmg = teamMode ? (phase === "timeout" ? state.foeLast ?? 0 : state.next?.missed ?? 0) : Math.round(GAME.battle.hit * (state.angry ? 2 : 1) * powerOf(session.rank) * (session.def ?? 1));
  // 正解した時に あたえたダメージ。わざが出ると大きい
  const hitNow = state.last || Math.round(GAME.battle.hit * (session.atk ?? 1));
  const wazaNow = timed ? stage === "mine" && state.waza && state.last > 0 : phase === "right" && state.waza;
  // わざの名前：その単元の わざを おぼえていれば それ、まだなら「ひっさつ たいあたり」
  const wazaName = session.waza?.[question.unit] ? TRAIN[question.unit].waza : "ひっさつ たいあたり";
  const gaugeFull = state.gauge >= GAME.train.gauge;
  // 算数の 見方・考え方（解説・ヒント・正解の時に 出す）
  const mks = useMemo(() => mikataOf(question), [question]);
  // 効果音：正解で切る（わざは2回）、たおすと しずむ音、まちがい・時間切れで こうげきを受ける
  useEffect(() => {
    if (phase === "right" && timed) {
      sfx("correct");
      return;
    }
    if (phase === "right") {
      sfx("correct");
      const t1 = setTimeout(() => sfx(state.waza ? "waza" : "slash"), 120);
      const t2 = won ? setTimeout(() => sfx("defeat"), 700) : 0;
      return () => (clearTimeout(t1), clearTimeout(t2));
    }
    if (phase === "choose" || phase === "timeout") {
      sfx("miss");
      if (!hurt) return;
      const t = setTimeout(() => sfx("hit"), 260);
      return () => clearTimeout(t);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, index]);
  useEffect(() => {
    if (hintStep > 0) sfx("hint");
  }, [hintStep]);
  // ターンの おわり：こちらの こうげき・相手の こうげきの 音
  useEffect(() => {
    if (stage === "mine" && state.last > 0) {
      sfx(state.waza ? "waza" : "slash");
      if (won) {
        const t = setTimeout(() => sfx("defeat"), 700);
        return () => clearTimeout(t);
      }
    }
    if (stage === "foe") sfx("hit");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stage]);
  // ターンの おわり：こちらの こうげきを 見せている あいだは、相手の こうげきの 前の HP
  const myHp = timed && stage === "mine" && state.fell === null ? Math.min(state.myMax, state.myHp + (state.foeLast ?? 0)) : Math.max(0, state.myHp - (missed && !timed ? dmg : 0));
  const hurt = timed ? stage === "foe" : (phase === "choose" && inputs.length === 1) || (phase === "timeout" && (inputs.length === 0 || tower));
  // タワーでは、階ごとにちがう相手が出る
  const base = tower ? ENEMIES[ENEMY_IDS[(floor * 37) % ENEMY_IDS.length]] : enemyOf(session.enemy);
  // ボスの真の姿は、名前に「真・」がつく
  const enemy = session.trueBoss ? { ...base, name: `{真|しん}・${base.name}` } : base;
  // 冒険（ターン制）：いま たたかっている手持ち。自分のモンスターは「いっしょ」の仲間ではなく 本人
  const member = teamMode ? session.team![state.active ?? 0] : null;
  const fighter = member ? (member.me ? { ...monster, partner: null } : { ...monster, partner: member.id as EnemyId, friends: [...(monster.friends ?? []), member.id as EnemyId] }) : monster;
  const buddy = buddyOf(fighter);
  // 仲間と たたかう時は、仲間のレベルを出す
  const level = member ? member.level : buddyOf(monster).partner ? friendGrowthOf(friendTotalOf(monster, buddyOf(monster).partner!)).level : growthOf(monster.xp).level;
  const nameOf = (id: string) => plain(id === "me" ? buddyOf({ ...monster, partner: null }).name : ENEMIES[id as EnemyId].name);
  // 相手の こうげき（ターン制）と、たおれた手持ち
  const fellName = teamMode && state.fell !== null && state.fell !== undefined ? nameOf(session.team![state.fell].id) : null;
  const effText = state.eff === "good" ? " こうかは ばつぐんだ！" : state.eff === "bad" ? " こうかは いまひとつ…" : "";
  // カプセルが開いたら「いけっ」と出す（最初の1回だけ）
  const [out, setOut] = useState(false);
  useEffect(() => {
    const id = setTimeout(() => setOut(true), document.querySelector(".app.still") ? 0 : 1550);
    return () => clearTimeout(id);
  }, [session.id]);
  // 戦いのメッセージ（昔ながらのRPGのように）
  const meName = plain(buddy.name);
  const en = plain(enemy.name);
  const fresh = phase === "answer" && inputs.length === 0 && hintStep === 0;
  // ターン制：正解したのに 相手が のこっていたら、相手の こうげき（まちがえた時に もう 受けていたら 出さない）
  const counter = teamMode && !timed && phase === "right" && !won && (done.at(-1)?.inputs?.length ?? 1) <= 1 && (state.foeLast ?? 0) > 0 ? ` ${en}の こうげき！ ${fellName ?? (member ? nameOf(member.id) : meName)}は ${state.foeLast}の ダメージ！` : "";
  const down = fellName ? ` ${fellName}は たおれた！` + (state.end === "rest" ? "" : ` いけっ、${meName}！`) : "";
  // 時間で区切る ターン：相手の こうげき（ターンの おわり）
  const foeMsg = `${en}の こうげき！ ${fellName ?? meName}は ${state.foeLast ?? 0}の ダメージを うけた！` + down;
  // ターンの おわりの こちらの こうげき：ためた数に おうじて 1回
  const atkName = fellName ?? meName;
  const mineMsg =
    (state.lastHits ?? 0) > 0
      ? `${state.lastHits}もん せいかい！ ` + (state.waza ? `${atkName}の ${wazaName}！ ` : `${atkName}の こうげき！ `) + `${en}に ${state.last}の ダメージ！` + effText + (won ? ` ${en}を たおした！` : "")
      : `${atkName}は ちからを ためられなかった…`;
  const message = stage === "mine"
    ? mineMsg
    : stage === "foe"
    ? foeMsg
    : timed && phase === "right"
      ? `せいかい！ ちからを ためた！（${state.turnHits ?? 0}）` + (state.armed ? ` ${wazaName}の じゅんびOK！` : "")
    : timed && phase === "choose"
      ? `ちがうみたい！ もう一度 考えよう`
      : phase === "right"
      ? won
        ? `${en}を たおした！`
        : (wazaNow ? `${fellName ?? meName}の ${wazaName}！ かいしんの いちげき！ ${en}に ${hitNow}の ダメージ！` : `${fellName ?? meName}の こうげき！ ${en}に ${hitNow}の ダメージ！`) + effText + counter + (counter ? down : "")
      : phase === "choose"
        ? inputs.length === 1
          ? `${en}の こうげき！${teamMode ? " すきを つかれた！" : ""} ${meName}は ${dmg}の ダメージを うけた！` + (teamMode && dmg >= state.myHp ? ` ${meName}は たおれた！` : "")
          : `${meName}は いきを ととのえている…`
        : phase === "timeout"
          ? `${miss === "time" ? "じかんぎれ！ " : ""}${en}の こうげき！ ${fellName ?? meName}は ${dmg}の ダメージを うけた！` + down
          : phase === "explain"
            ? `${meName}は こたえを たしかめている…`
            : tower && fresh
              ? `${floor}かい： ${en}が あらわれた！` + (out && floor === 1 ? ` いけっ、${meName}！` : "")
              : fresh && done.length === 0
                ? (session.boss ? `ボスの ${en}が あらわれた！` : `${en}が あらわれた！`) + (out ? ` いけっ、${meName}！` : "")
                : armed
                  ? `${meName}は ちからを ためている！ せいかいで ${wazaName}だ！`
                  : state.angry
                  ? `${en}は いかりくるっている！`
                  : `こたえて こうげきだ！`;
  const tag = tower
    ? `{無限|むげん}タワー　${floor}{階|かい}`
    : session.setting.mode === "adventure"
      ? `${dungeonOf(session.setting.dungeon ?? "").name}${session.trueBoss ? "　{真|しん}の{姿|すがた}" : `${session.rank ? `　${"★".repeat(session.rank + 1)}` : ""}${session.boss ? "　ボス" : ""}`}`
      : "";

  return (
    <main className={`play${docMode ? " doc" : ""}`}>
      <header key={session.id} className={`arena rpg${session.boss ? " boss" : ""}${state.angry ? " angry" : ""}${hurt ? " shake" : ""}${wazaNow ? " waza" : ""}${session.trueBoss ? " true" : ""}`}>
        <Backdrop />
        <div className="veil" aria-hidden />
        {/* 始めに、カプセルが飛んできて開き、自分のモンスターが出てくる */}
        <div className="ball-intro" aria-hidden style={{ "--el": ELEMENTS[buddy.element].color } as CSSProperties}>
          <div className="capsule">
            <svg viewBox="0 0 100 100" width="100%" height="100%">
              <g className="cap-left">
                <path d="M50 8 A42 42 0 0 0 50 92 Z" fill="var(--el)" stroke="#1e2638" strokeWidth="4" strokeLinejoin="round" />
                <ellipse cx="30" cy="30" rx="8" ry="5" fill="#fff" fillOpacity=".8" transform="rotate(-40 30 30)" />
                <circle cx="24" cy="62" r="5" fill="#fff" fillOpacity=".35" />
              </g>
              <g className="cap-right">
                <path d="M50 8 A42 42 0 0 1 50 92 Z" fill="var(--el)" stroke="#1e2638" strokeWidth="4" strokeLinejoin="round" />
                <path d="M50 8 A42 42 0 0 1 50 92 Z" fill="#000" fillOpacity=".12" />
                <circle cx="74" cy="34" r="4" fill="#fff" fillOpacity=".35" />
                <circle cx="70" cy="72" r="6" fill="#fff" fillOpacity=".3" />
              </g>
              <path className="cap-star" d="M50 33 L55 45 L68 46 L58 54 L61 67 L50 60 L39 67 L42 54 L32 46 L45 45 Z" fill="#ffe27a" stroke="#1e2638" strokeWidth="3" strokeLinejoin="round" />
            </svg>
          </div>
          <i className="flash" />
          <div className="out">
            <Buddy monster={fighter} size={200} />
          </div>
        </div>
        <div className={`fighter me${hurt ? " hurt" : ""}`}>
          <div className={`body ${phase === "right" ? "attack" : hurt ? "hurt" : ""}`}>
            <span className="in">
              <Buddy monster={fighter} size={64} />
            </span>
          </div>
          <div className="hp">
            <b>
              <em className="type" style={{ background: ELEMENTS[buddy.element].color }}>
                <T>{ELEMENTS[buddy.element].name}</T>
              </em>
              <T>{buddy.name}</T>
              {(monster.seenStage !== "egg" || buddyOf(monster).partner) && <small className="lv">Lv{level}</small>}
            </b>
            <Bar value={myHp} max={state.myMax} label={`${plain(buddy.name)}のHP`} />
            <span>
              HP {myHp}
              <small>／{state.myMax}</small>
            </span>
            {teamMode && session.team!.length > 1 && (
              <span className="team-pips" aria-label="てもち">
                {state.team!.map((t, i) => (
                  <i key={t.id} className={`pip${i === state.active ? " now" : ""}${t.hp <= 0 ? " down" : ""}`} title={nameOf(t.id)}>
                    <i style={{ width: `${Math.round((100 * t.hp) / t.max)}%` }} />
                  </i>
                ))}
              </span>
            )}
          </div>
          {hurt && <i className="pop">−{timed ? state.foeLast : dmg}</i>}
        </div>
        <div className={`fighter enemy${session.boss ? (state.angry ? " boss angry" : " boss") : ""}`}>
          <div className="hp">
            <b>
              <em className="type" style={{ background: ELEMENTS[enemy.element].color }}>
                <T>{ELEMENTS[enemy.element].name}</T>
              </em>
              <T>{enemy.name}</T>
              {session.foe && <small className="lv">Lv{session.foe.level}</small>}
            </b>
            {!tower && (
              <>
                <Bar value={state.enemyHp} max={state.enemyMax} label={`${plain(enemy.name)}のHP`} />
                <span>
                  HP {state.enemyHp}
                  <small>／{state.enemyMax}</small>
                </span>
              </>
            )}
          </div>
          <div key={tower ? floor : "one"} className="appear">
            <div className={`body ${timed ? (stage === "mine" && state.last > 0 ? (won ? "beaten" : "hurt") : stage === "foe" ? "attack" : "") : phase === "right" ? (won ? "beaten" : "hurt") : hurt ? "attack" : ""}`}>
              <img className="monster" src={enemy.image} alt={plain(enemy.name)} width={240} height={240} draggable={false} />
              {(timed ? stage === "mine" && state.last > 0 : phase === "right") && <i className="slash" aria-hidden />}
            </div>
          </div>
          {(timed ? stage === "mine" && state.last > 0 : phase === "right") && <i className={`pop${(timed ? state.waza : wazaNow) ? " waza" : ""}${session.trueBoss ? " true" : ""}`}>−{timed ? state.last : hitNow}</i>}
        </div>
        {wazaNow && (
          <div className="waza-cut" aria-hidden>
            <span className="waza-band">
              <span className="waza-mon">
                <Buddy monster={fighter} size={120} />
              </span>
              <b>{wazaName}</b>
            </span>
          </div>
        )}
        <div className="msg" role="status">
          {tag && (
            <em className={`floor-tag${tower ? " tower" : ""}${session.boss ? " boss" : ""}`}>
              <T>{tag}</T>
            </em>
          )}
          <Typed text={message} />
        </div>
      </header>

      <div className="board">
        <section className="ask">
          {!docMode && <div className="ask-top">
            {timed ? (
              <div className={`turn-bar${turnLimit - turnUsed < 3000 ? " soon" : ""}${foeTurn ? " foe" : ""}`} role="timer" aria-label={`ターン${turnNo + 1} のこり${Math.max(0, Math.ceil((turnLimit - turnUsed) / 1000))}びょう`}>
                <b className="turn-no">
                  <T>{`ターン${turnNo + 1}`}</T>
                </b>
                <span className="turn-track">
                  <i style={{ width: `${foeTurn ? 0 : Math.max(0, 100 - (turnUsed / turnLimit) * 100)}%` }} />
                </span>
                <em className={`combo${(state.turnHits ?? 0) >= 2 ? " hot" : ""}`} aria-label={`このターンの こうげき ${state.turnHits ?? 0}かい`}><small>こうげき</small>{state.turnHits ?? 0}</em>
              </div>
            ) : (
            <div className={`timer${limit - used < Math.min(5000, limit / 3) ? " soon" : ""}`} role="timer" aria-label="のこり時間">
              <i style={{ width: `${phase === "answer" ? Math.max(0, 100 - (used / limit) * 100) : phase === "timeout" ? 0 : 100}%` }} />
            </div>
            )}
            {!tower && !hint && (
              <button type="button" className="wb-open" onClick={() => setBoard(true)} disabled={phase !== "answer"} style={phase === "answer" ? undefined : { visibility: "hidden" }}>
                <svg viewBox="0 0 24 24" aria-hidden>
                  <path d="M4 20l1-5L15 5l4 4L9 19z" fill="#ffd84a" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" />
                </svg>
                ホワイトボード{strokes.length > 0 ? "（かいたよ）" : ""}
              </button>
            )}
            {!tower && (
              <button
                type="button"
                className={`waza-btn${gaugeFull ? " full" : ""}${armed ? " armed" : ""}`}
                onClick={() => setArmed((v) => !v)}
                disabled={!gaugeFull || phase !== "answer"}
                aria-pressed={armed}
                aria-label={gaugeFull ? `わざ ${wazaName}` : `わざゲージ ${state.gauge}／${GAME.train.gauge}`}
              >
                <span className="waza-gauge" aria-hidden>
                  {Array.from({ length: GAME.train.gauge }, (_, i) => (
                    <i key={i} className={i < state.gauge ? "on" : ""} />
                  ))}
                </span>
                <b>{armed ? "じゅんびOK！" : gaugeFull ? "わざ！" : "わざ"}</b>
              </button>
            )}
          </div>}
          {link && !tower && phase !== "explain" && !docMode && (
            <p className="bridge">
              <T>{`つながり：${link.from.replace(/（[^）]*）/g, "")}`}</T>
            </p>
          )}
          {unit.lead && !docMode && (
            <p className="lead">
              <T>{unit.lead(question)}</T>
            </p>
          )}
          {!docMode && <p className="formula" style={{ "--em": width, "--slot": `${slot}em` } as CSSProperties}>
            {parts.map((text, i) => (
              <Fragment key={i}>
                {text && (
                  <span>
                    <T>{text}</T>
                  </span>
                )}
                {i < count &&
                  (count === 1 ? (
                    <output className={`slot ${phase}`} aria-label="答え">
                      {answer[i] || "\u00a0"}
                    </output>
                  ) : (
                    <button
                      type="button"
                      className={`slot ${phase}${phase === "answer" && typed.at === i ? " now" : ""}`}
                      aria-label={`${i + 1}つ目の答え ${answer[i]}`}
                      disabled={phase !== "answer"}
                      onClick={() => setTyped((t) => ({ ...t, at: i }))}
                    >
                      {answer[i] || "\u00a0"}
                    </button>
                  ))}
              </Fragment>
            ))}
          </p>}

          <div className="say" role="status">
            {phase === "right" && !docMode && (
              <p className="good">
                <T>{won ? `${enemy.name}をたおした！` : PRAISE[outcome as keyof typeof PRAISE]}</T>
              </p>
            )}
            {phase === "right" && link && !tower && (
              <p className={`why${rightDoc ? " big" : ""}`}>
                <T>{`しくみ：${link.why}`}</T>
              </p>
            )}
            {phase === "right" && !docMode && !tower && mks[0] && <MikataTag m={mks[0]} lead="つかった：" />}
            {rightDoc && <ExplainDoc text={explain.text} fig={explain} mks={mks} />}
            {phase === "choose" && <p>{slow ? "ゆっくり考えてみよう。どうする？" : (notice ?? "もう少し考えてみよう。どうする？")}</p>}
            {phase === "explain" && (explain.text.startsWith("【") ? <ExplainDoc text={explain.text} fig={explain} mks={mks} /> : <><>{mks[0] && <MikataTag m={mks[0]} big />}</><p><T>{explain.text}</T></p></>)}
            {phase === "timeout" && !docMode && (
              <p>
                <b>{miss === "wrong" ? "ざんねん！" : "時間切れ！"}</b>
                <T>{`　答えは、${unit.full(question)}。${tower ? "" : "あとで、もう一度出るよ。"}`}</T>
              </p>
            )}
            {phase === "timeout" && (linked || practice) && explain.text.startsWith("【") && <ExplainDoc text={explain.text} fig={explain} mks={mks} />}
            {phase === "answer" && hint && (
              <>
                {mks[0] && <MikataTag m={mks[0]} lead="ヒント：" />}
                <p>
                  <T>{hint.text}</T>
                </p>
              </>
            )}
            {phase === "answer" && !hint && again && inputs.length === 0 && (
              <p>
                <T>{"さっきの{問題|もんだい}だよ。今度はできるかな？"}</T>
              </p>
            )}
          </div>
          {board && (
            <Whiteboard
              title={
                <>
                  {unit.lead && (
                    <span>
                      <T>{unit.lead(question)}</T>
                    </span>
                  )}
                  <b>
                    <T>{parts.join("□")}</T>
                  </b>
                </>
              }
              strokes={strokes}
              onChange={setStrokes}
              onClose={() => setBoard(false)}
            />
          )}
          {!docMode && shown?.dots && <Dots {...shown.dots} />}
          {!docMode && shown?.clock && <Clock {...shown.clock} />}
          {!docMode && shown?.column && <Hissan {...shown.column} />}
          {!docMode && shown?.tape && <TapeFig {...shown.tape} />}
        </section>

        <section className="hand">
          {phase === "choose" ? (
            <div className="choices">
              <Btn autoFocus onClick={() => resume(false)}>
                もう一度考える
              </Btn>
              {hintStep < hints.length && <Btn onClick={() => resume(true)}>{hintStep ? "つぎのヒントを見る" : "ヒントを見る"}</Btn>}
              <Btn
                onClick={() => {
                  setPhase("explain");
                  finish({ inputs, explained: true });
                }}
              >
                <T>{"{正解|せいかい}と{解説|かいせつ}を見る"}</T>
              </Btn>
            </div>
          ) : (phase === "explain" || (phase === "timeout" && !tower) || (phase === "right" && linked)) && !canNext ? (
            <div key={`${phase}${docMode}`} className="next-wait" role="status" style={{ "--wait": `${waitMs}ms` } as CSSProperties}>
              <i />
              <span>
                <T>{"よく{読|よ}んでね"}</T>
              </span>
            </div>
          ) : phase === "explain" || (phase === "timeout" && !tower) || (phase === "right" && linked) ? (
            <Btn kind="main" className="next" autoFocus onClick={() => void next()}>
              <T>{phase === "right" && won ? "つぎへ" : "{次|つぎ}の{問題|もんだい}へ"}</T>
            </Btn>
          ) : (
            <div className="keys">
              {["7", "8", "9", "4", "5", "6", "1", "2", "3", "0"].map((k) => (
                <button key={k} type="button" className="key" onClick={() => phase === "answer" && press(k)}>
                  {k}
                </button>
              ))}
              <button type="button" className="key word" onClick={() => press("del")} disabled={(!raws[typed.at] && typed.at === 0) || phase !== "answer"}>
                <T>{"{消|け}す"}</T>
              </button>
              <button type="button" className="key word go" onClick={submit} disabled={(!full && !raws[typed.at]) || phase !== "answer"}>
                {full || count === 1 ? "こうげき" : "つぎの□"}
              </button>
            </div>
          )}
        </section>
      </div>
    </main>
  );
}

/** くわしい解説を、見出しごとに分ける。main：さいしょから見せる行（考え方・たしかめ。未来の大陸は「3年で習ったこと」も） */
function docParts(text: string) {
  const secs: { title: string; lines: string[] }[] = [];
  for (const line of text.split("\n")) {
    const h = line.match(/^【(.+)】$/);
    if (h) secs.push({ title: h[1], lines: [] });
    else secs.at(-1)?.lines.push(line);
  }
  const isMain = (t: string) => /考|たしかめ/.test(t) || t.startsWith("3年");
  return { secs, isMain, main: secs.filter((x) => isMain(x.title)).flatMap((x) => x.lines) };
}

/**
 * くわしい解説：図を いちばん上に。読むのは「考え方」と「たしかめ」だけにして、
 * 「前に習ったこと」「この先」は ボタンで ひらく（読む量を へらす）。
 */
function ExplainDoc({ text, fig, mks = [] }: { text: string; fig?: Hint; mks?: Mikata[] }) {
  const { secs, isMain } = docParts(text);
  const [open, setOpen] = useState<string | null>(null);
  const more = secs.filter((x) => !isMain(x.title));
  const figure = fig && (fig.dots || fig.clock || fig.column || fig.tape);
  return (
    <div className="explain-doc">
      {mks.length > 0 && (
        <div className="mikata-box">
          <span className="mk-title">
            <T>{"{見方|みかた}・{考|かんが}え{方|かた}"}</T>
          </span>
          <MikataTag m={mks[0]} big />
          {mks.length > 1 && (
            <div className="mk-also">
              {mks.slice(1).map((m) => (
                <MikataTag key={m.id} m={m} lead="＋ " />
              ))}
            </div>
          )}
        </div>
      )}
      {figure && (
        <div className="doc-fig">
          {fig.dots && <Dots {...fig.dots} />}
          {fig.clock && <Clock {...fig.clock} />}
          {fig.column && <Hissan {...fig.column} />}
          {fig.tape && <TapeFig {...fig.tape} />}
        </div>
      )}
      {secs
        .filter((x) => isMain(x.title) || open === x.title)
        .map((x) => (
          <section key={x.title} className={`doc-sec${/考/.test(x.title) ? " steps" : ""}`}>
            <h3>
              <T>{x.title}</T>
            </h3>
            {x.lines.map((l, i) => (
              <p key={i}>
                <T>{l}</T>
              </p>
            ))}
          </section>
        ))}
      {more.length > 0 && (
        <div className="doc-more">
          {more.map((x) => (
            <button key={x.title} type="button" className="chip" aria-pressed={open === x.title} onClick={() => setOpen((o) => (o === x.title ? null : x.title))}>
              <T>{x.title}</T>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
