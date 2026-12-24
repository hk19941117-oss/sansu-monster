/**
 * BGM と 効果音。音のファイルは使わず、ブラウザの中で 昔のゲーム機のような音（パルス波・三角波・ノイズ）を作って鳴らす。
 * 曲はすべて このアプリのための オリジナル（songs.ts）。
 * はじめて画面にさわった時に 音を出せるようになる（ブラウザのきまり）。
 */
import { SONGS, JINGLES, type Song, type SongId, type JingleId } from "./songs";

type Ctx = { ac: AudioContext; master: GainNode; bgm: GainNode; sfx: GainNode; pulse: PeriodicWave; noise: AudioBuffer };
let ctx: Ctx | null = null;
let bgmOn = true;
let sfxOn = true;
let want: SongId | null = null;
let playing: { id: SongId; stop: () => void } | null = null;

function make(): Ctx | null {
  const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AC) return null;
  const ac = new AC();
  const master = ac.createGain();
  master.gain.value = 0.9;
  master.connect(ac.destination);
  const bgm = ac.createGain();
  bgm.gain.value = 0.4;
  bgm.connect(master);
  const sfx = ac.createGain();
  sfx.gain.value = 0.6;
  sfx.connect(master);
  // 25%のパルス波（昔のゲーム機の音）
  const n = 32;
  const re = new Float32Array(n), im = new Float32Array(n);
  for (let k = 1; k < n; k++) im[k] = (2 / (k * Math.PI)) * Math.sin(k * Math.PI * 0.25);
  const pulse = ac.createPeriodicWave(re, im);
  const noise = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
  const d = noise.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  return { ac, master, bgm, sfx, pulse, noise };
}

/**
 * 画面に さわった時に よぶ。
 * タブレットやスマホでは、指を「はなした」時（pointerup・touchend・click）でないと 音を出す許可が出ない。
 * 許可が出て 音が出せるようになったら、流すはずだった曲を 鳴らしはじめる。
 */
export function unlock() {
  // iPhone・iPad：マナーモードでも 音が出るようにする（対応している Safari だけ）
  const nav = navigator as Navigator & { audioSession?: { type: string } };
  if (nav.audioSession && nav.audioSession.type !== "playback") nav.audioSession.type = "playback";
  if (!ctx) ctx = make();
  if (!ctx) return;
  const c = ctx;
  if (c.ac.state !== "running") {
    // 古い iPhone・iPad 用：さわった時に 無音を1回 鳴らすと、音が出せるようになる
    const s = c.ac.createBufferSource();
    s.buffer = c.ac.createBuffer(1, 1, 22050);
    s.connect(c.ac.destination);
    s.start(0);
    void c.ac.resume().then(() => {
      if (want && (!playing || playing.id !== want)) start(want);
    }, () => undefined);
    return;
  }
  if (want && (!playing || playing.id !== want)) start(want);
}

export function setSound(o: { bgm: boolean; sfx: boolean }) {
  sfxOn = o.sfx;
  if (bgmOn !== o.bgm) {
    bgmOn = o.bgm;
    if (!bgmOn) stopBgm();
    else if (want) start(want);
  }
}

const NOTE: Record<string, number> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
export function freq(name: string): number {
  const m = /^([A-G])([#b]?)(-?\d)$/.exec(name);
  if (!m) return 0;
  const semi = NOTE[m[1]] + (m[2] === "#" ? 1 : m[2] === "b" ? -1 : 0) + (Number(m[3]) + 1) * 12;
  return 440 * Math.pow(2, (semi - 69) / 12);
}

type Voice = "pulse" | "square" | "triangle" | "noise";
/** 1つの音。at は秒、dur は秒 */
function tone(c: Ctx, out: AudioNode, voice: Voice, f: number, at: number, dur: number, vol: number, opt: { slide?: number; decay?: boolean } = {}) {
  const g = c.ac.createGain();
  g.connect(out);
  const a = 0.005;
  g.gain.setValueAtTime(0, at);
  g.gain.linearRampToValueAtTime(vol, at + a);
  if (opt.decay) g.gain.exponentialRampToValueAtTime(0.001, at + dur);
  else {
    g.gain.setValueAtTime(vol, at + Math.max(a, dur - 0.03));
    g.gain.linearRampToValueAtTime(0, at + dur);
  }
  if (voice === "noise") {
    const s = c.ac.createBufferSource();
    s.buffer = c.noise;
    const hp = c.ac.createBiquadFilter();
    hp.type = "bandpass";
    hp.frequency.setValueAtTime(f, at);
    if (opt.slide) hp.frequency.exponentialRampToValueAtTime(opt.slide, at + dur);
    s.connect(hp).connect(g);
    s.start(at, Math.random() * 0.5, dur + 0.05);
    return;
  }
  const o = c.ac.createOscillator();
  if (voice === "pulse") o.setPeriodicWave(c.pulse);
  else o.type = voice;
  o.frequency.setValueAtTime(f, at);
  if (opt.slide) o.frequency.exponentialRampToValueAtTime(opt.slide, at + dur);
  o.connect(g);
  o.start(at);
  o.stop(at + dur + 0.02);
}

/** 曲を くり返し鳴らす。少し先まで 予約して、すきまなく つなげる */
function start(id: SongId) {
  stopBgm();
  if (!ctx || !bgmOn || ctx.ac.state !== "running") return;
  const c = ctx;
  const song: Song = SONGS[id];
  const beat = 60 / song.tempo;
  const loopBeats = Math.max(...song.tracks.map((t) => t.notes.reduce((n, [, b]) => n + b, 0)));
  let loopStart = c.ac.currentTime + 0.08;
  const pos = song.tracks.map(() => ({ i: 0, t: 0 }));
  const timer = window.setInterval(() => {
    const until = c.ac.currentTime + 0.25;
    for (;;) {
      let any = false;
      song.tracks.forEach((tr, k) => {
        const p = pos[k];
        while (p.i < tr.notes.length) {
          const at = loopStart + p.t * beat;
          if (at > until) return;
          const [n, b] = tr.notes[p.i];
          if (n !== "-") {
            const f = tr.voice === "noise" ? Number(n) : freq(n);
            tone(c, c.bgm, tr.voice, f, at, b * beat * (tr.gate ?? 0.9), tr.vol, { decay: tr.voice === "noise" || tr.decay });
          }
          p.t += b;
          p.i++;
          any = true;
        }
      });
      // ぜんぶの パートが おわったら、つぎの くり返しへ
      if (pos.every((p, k) => p.i >= song.tracks[k].notes.length)) {
        loopStart += loopBeats * beat;
        pos.forEach((p) => ((p.i = 0), (p.t = 0)));
        if (loopStart > until) break;
        continue;
      }
      if (!any) break;
    }
  }, 60);
  playing = { id, stop: () => clearInterval(timer) };
  c.bgm.gain.cancelScheduledValues(c.ac.currentTime);
  c.bgm.gain.setValueAtTime(0, c.ac.currentTime);
  c.bgm.gain.linearRampToValueAtTime(0.4, c.ac.currentTime + 0.4);
}

function stopBgm() {
  playing?.stop();
  playing = null;
  if (ctx) {
    // 予約ずみの音を 止めるため、BGM の出口を いったん切りかえる
    const old = ctx.bgm;
    old.gain.cancelScheduledValues(ctx.ac.currentTime);
    old.gain.setValueAtTime(old.gain.value, ctx.ac.currentTime);
    old.gain.linearRampToValueAtTime(0, ctx.ac.currentTime + 0.15);
    window.setTimeout(() => old.disconnect(), 400);
    ctx.bgm = ctx.ac.createGain();
    ctx.bgm.gain.value = 0;
    ctx.bgm.connect(ctx.master);
  }
}

/** 流す曲を決める（同じ曲なら そのまま）。null で止める */
export function bgm(id: SongId | null) {
  want = id;
  if (!id) return stopBgm();
  if (playing?.id === id) return;
  start(id);
}

/** みじかい曲（勝った・レベルアップ・宝箱 など）。BGM は少し小さくして、終わったら もどす */
export function jingle(id: JingleId) {
  if (!ctx || !sfxOn || ctx.ac.state !== "running") return;
  const c = ctx;
  const j: Song = JINGLES[id];
  const beat = 60 / j.tempo;
  const t0 = c.ac.currentTime + 0.02;
  let len = 0;
  for (const tr of j.tracks) {
    let t = 0;
    for (const [n, b] of tr.notes) {
      if (n !== "-") tone(c, c.sfx, tr.voice, tr.voice === "noise" ? Number(n) : freq(n), t0 + t * beat, b * beat * (tr.gate ?? 0.92), tr.vol, { decay: tr.decay });
      t += b;
    }
    len = Math.max(len, t * beat);
  }
  c.bgm.gain.cancelScheduledValues(t0);
  c.bgm.gain.setValueAtTime(c.bgm.gain.value, t0);
  c.bgm.gain.linearRampToValueAtTime(0.06, t0 + 0.05);
  c.bgm.gain.setValueAtTime(0.06, t0 + len);
  c.bgm.gain.linearRampToValueAtTime(0.4, t0 + len + 0.6);
}

export type Sfx = "select" | "key" | "correct" | "miss" | "slash" | "waza" | "hit" | "defeat" | "hint" | "step" | "door" | "cancel";
/** 効果音 */
export function sfx(id: Sfx) {
  if (!ctx || !sfxOn || ctx.ac.state !== "running") return;
  const c = ctx;
  const t = c.ac.currentTime + 0.005;
  const o = c.sfx;
  switch (id) {
    case "select":
      tone(c, o, "pulse", 1320, t, 0.05, 0.25);
      tone(c, o, "pulse", 1760, t + 0.045, 0.06, 0.2);
      break;
    case "key":
      tone(c, o, "pulse", 990, t, 0.035, 0.18);
      break;
    case "cancel":
      tone(c, o, "pulse", 660, t, 0.05, 0.2);
      tone(c, o, "pulse", 440, t + 0.05, 0.07, 0.2);
      break;
    case "correct":
      tone(c, o, "pulse", freq("E6"), t, 0.07, 0.25);
      tone(c, o, "pulse", freq("A6"), t + 0.07, 0.14, 0.25, { decay: true });
      break;
    case "miss":
      tone(c, o, "square", 220, t, 0.16, 0.18, { slide: 110 });
      break;
    case "slash":
      tone(c, o, "noise", 6000, t, 0.16, 0.5, { slide: 1200, decay: true });
      tone(c, o, "pulse", 1800, t, 0.08, 0.12, { slide: 600 });
      break;
    case "waza":
      tone(c, o, "noise", 7000, t, 0.18, 0.55, { slide: 1500, decay: true });
      tone(c, o, "noise", 7000, t + 0.16, 0.2, 0.55, { slide: 1200, decay: true });
      [0, 0.06, 0.12, 0.18].forEach((d, i) => tone(c, o, "pulse", freq(["C6", "E6", "G6", "C7"][i]), t + 0.3 + d, 0.08, 0.18));
      break;
    case "hit":
      tone(c, o, "noise", 400, t, 0.2, 0.6, { slide: 120, decay: true });
      tone(c, o, "square", 140, t, 0.15, 0.25, { slide: 60 });
      break;
    case "defeat":
      tone(c, o, "noise", 1600, t, 0.5, 0.45, { slide: 100, decay: true });
      tone(c, o, "square", 330, t, 0.45, 0.15, { slide: 60 });
      break;
    case "hint":
      tone(c, o, "triangle", freq("A5"), t, 0.12, 0.35, { decay: true });
      tone(c, o, "triangle", freq("E6"), t + 0.1, 0.2, 0.35, { decay: true });
      break;
    case "step":
      tone(c, o, "noise", 900, t, 0.04, 0.12, { decay: true });
      break;
    case "door":
      tone(c, o, "noise", 300, t, 0.3, 0.35, { slide: 900, decay: true });
      break;
  }
}
