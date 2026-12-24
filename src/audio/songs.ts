/**
 * このアプリのための オリジナル曲（ほかのゲームの曲は つかわない）。
 * 書き方："音:はく" を ならべる。音は C4・F#5・Bb3 など、休みは "-"。ノイズは 数（Hz）。
 */
export type Track = { voice: "pulse" | "square" | "triangle" | "noise"; vol: number; gate?: number; decay?: boolean; notes: [string, number][] };
export type Song = { tempo: number; tracks: Track[] };

const seq = (s: string): [string, number][] =>
  s
    .trim()
    .split(/\s+/)
    .map((x) => {
      const [n, b] = x.split(":");
      return [n, Number(b ?? 1)];
    });
const rep = (s: string, n: number) => Array.from({ length: n }, () => s).join(" ");

/** ホーム（町）：ゆったりした3びょうし。ヘ長調 */
const town: Song = {
  tempo: 126,
  tracks: [
    {
      voice: "pulse",
      vol: 0.16,
      notes: seq(`
        C5 F5 A5  G5:2 F5  E5 F5 G5  C5:3
        D5 G5 Bb5  A5:2 G5  F5 E5 G5  F5:3
        A5 C6 A5  Bb5:2 G5  G5 Bb5 G5  A5:2 F5
        D5 F5 E5  D5:2 Bb4  C5 E5 G5  F5:3`),
    },
    {
      voice: "triangle",
      vol: 0.3,
      notes: seq(`
        F3 A3 C4  C3 G3 Bb3  C3 G3 Bb3  C3 E3 G3
        Bb2 D3 F3  F3 A3 C4  C3 G3 Bb3  F3 A3 C4
        F3 A3 C4  G3 Bb3 D4  C3 E3 G3  F3 A3 C4
        Bb2 D3 F3  Bb2 D3 F3  C3 E3 G3  F3:3`),
    },
  ],
};

/** せかいちず（フィールド）：元気な行進曲。ハ長調 */
const field: Song = {
  tempo: 120,
  tracks: [
    {
      voice: "pulse",
      vol: 0.15,
      notes: seq(`
        G4 C5 E5 G5  F5:1.5 E5:0.5 D5:2  E5 D5 C5 A4  G4:4
        A4 B4 C5 D5  E5:1.5 F5:0.5 G5:2  A5 G5 F5 D5  C5:4
        E5:1.5 E5:0.5 F5 G5  A5:2 G5:2  F5 E5 D5 E5  F5:3 -
        D5:1.5 D5:0.5 E5 F5  G5:2 C6:2  B5 A5 G5 B5  C6:4`),
    },
    {
      voice: "square",
      vol: 0.05,
      gate: 0.6,
      notes: seq(`
        E4 E4 G4 G4  A4 A4 F4 F4  C4 C4 F4 F4  D4 D4 B3 B3
        F4 F4 G4 G4  C4 C4 E4 E4  F4 F4 D4 D4  E4 E4 G4 G4
        C4 C4 C4 C4  F4 F4 E4 E4  A4 A4 G4 G4  F4 F4 F4 F4
        B3 B3 B3 B3  E4 E4 E4 E4  D4 D4 F4 F4  E4 E4 G4 G4`),
    },
    {
      voice: "triangle",
      vol: 0.32,
      notes: seq(`
        C3:2 G2:2  F2:2 G2:2  A2:2 F2:2  G2:2 G2:2
        F2:2 G2:2  C3:2 E3:2  F2:2 G2:2  C3:4
        A2:2 A2:2  F2:2 C3:2  D3:2 G2:2  F2:2 F2:2
        G2:2 G2:2  E2:2 A2:2  F2:2 G2:2  C3:4`),
    },
  ],
};

/** どうくつ：しずかで ふしぎな曲。ホ短調 */
const cave: Song = {
  tempo: 92,
  tracks: [
    {
      voice: "pulse",
      vol: 0.11,
      notes: seq(`
        E5:2 B4:2  C5 B4 A4:2  G4:2 F#4:2  E4:4
        G4:2 A4:2  B4 C5 D5:2  C5:2 A4:2  B4:4
        E5:2 D5:2  C5 B4 A4:2  F#4:2 G4 A4  B4:4
        C5:2 B4:2  A4 G4 F#4:2  D#4:2 F#4:2  E4:4`),
    },
    {
      voice: "triangle",
      vol: 0.28,
      notes: seq(rep("E2:1 B2:1 E3:1 B2:1", 3) + " " + rep("A2:1 E3:1 A3:1 E3:1", 1) + " " + rep("C3:1 G3:1 C4:1 G3:1", 2) + " " + rep("B2:1 F#3:1 B3:1 F#3:1", 2) + " " + rep("E2:1 B2:1 E3:1 B2:1", 2) + " " + rep("A2:1 E3:1 A3:1 E3:1", 2) + " " + rep("B2:1 F#3:1 B3:1 F#3:1", 2) + " " + rep("E2:1 B2:1 E3:1 B2:1", 2)),
    },
  ],
};

/** バトル：いきおいのある曲。イ短調 */
const battle: Song = {
  tempo: 158,
  tracks: [
    {
      voice: "pulse",
      vol: 0.15,
      notes: seq(`
        A4:.5 C5:.5 E5:.5 A5:.5 G5 E5  F5:.5 E5:.5 D5:.5 C5:.5 B4:2
        A4:.5 C5:.5 E5:.5 A5:.5 B5 G5  A5:4
        D5:.5 F5:.5 A5:.5 D6:.5 C6 A5  B5:.5 A5:.5 G5:.5 F5:.5 E5:2
        F5 E5 D5 B4  C5:.5 D5:.5 B4:.5 G#4:.5 A4:2`),
    },
    {
      voice: "triangle",
      vol: 0.34,
      gate: 0.7,
      notes: seq(rep("A2:.5 A3:.5", 4) + " " + rep("D2:.5 D3:.5", 2) + " " + rep("E2:.5 E3:.5", 2) + " " + rep("A2:.5 A3:.5", 4) + " " + rep("A2:.5 A3:.5", 4) + " " + rep("D2:.5 D3:.5", 4) + " " + rep("E2:.5 E3:.5", 4) + " " + rep("F2:.5 F3:.5", 2) + " " + rep("G2:.5 G3:.5", 2) + " " + rep("E2:.5 E3:.5", 2) + " " + rep("A2:.5 A3:.5", 2)),
    },
    { voice: "noise", vol: 0.12, decay: true, notes: seq(rep("6000:.5 2000:.5 6000:.5 6000:.5", 16)) },
  ],
};

/** ボス：おもくて はげしい曲。ニ短調 */
const boss: Song = {
  tempo: 172,
  tracks: [
    {
      voice: "pulse",
      vol: 0.15,
      notes: seq(`
        D5:.5 D5:.5 F5:.5 D5:.5 G#5 A5  -:.5 A5:.5 G5:.5 F5:.5 E5:2
        D5:.5 D5:.5 F5:.5 D5:.5 G#5 A5  Bb5:.5 A5:.5 G5:.5 E5:.5 F5:2
        A5:.5 A5:.5 Bb5:.5 A5:.5 C#6 D6  C6:.5 Bb5:.5 A5:.5 G5:.5 F5:2
        E5 F5 G5 A5  Bb5:.5 A5:.5 G5:.5 E5:.5 D5:2`),
    },
    {
      voice: "square",
      vol: 0.06,
      gate: 0.5,
      notes: seq(rep("D4:.5 F4:.5", 4) + " " + rep("C#4:.5 E4:.5", 4) + " " + rep("D4:.5 F4:.5", 4) + " " + rep("D4:.5 G4:.5", 4) + " " + rep("F4:.5 A4:.5", 4) + " " + rep("E4:.5 G4:.5", 4) + " " + rep("C#4:.5 G4:.5", 4) + " " + rep("D4:.5 F4:.5", 4)),
    },
    {
      voice: "triangle",
      vol: 0.36,
      gate: 0.6,
      notes: seq(rep("D2:.5", 8) + " " + rep("A1:.5", 8) + " " + rep("D2:.5", 8) + " " + rep("Bb1:.5", 8) + " " + rep("F2:.5", 8) + " " + rep("G2:.5", 8) + " " + rep("A1:.5", 8) + " " + rep("D2:.5", 8)),
    },
    { voice: "noise", vol: 0.14, decay: true, notes: seq(rep("5000:.25 5000:.25 1500:.5 5000:.5 1500:.5", 16)) },
  ],
};

/** タイトル・たまご：わくわくする はじまりの曲。ト長調 */
const title: Song = {
  tempo: 112,
  tracks: [
    {
      voice: "pulse",
      vol: 0.15,
      notes: seq(`
        D5:1.5 G5:.5 B5:2  A5 G5 F#5 G5  E5:1.5 A5:.5 C6:2  B5:4
        G5:1.5 B5:.5 D6:2  C6 B5 A5 G5  F#5 A5 D5 F#5  G5:4`),
    },
    {
      voice: "triangle",
      vol: 0.3,
      notes: seq(`G2:2 D3:2  G2:2 B2:2  C3:2 A2:2  G2:2 D3:2  E2:2 B2:2  C3:2 A2:2  D3:2 D2:2  G2:4`),
    },
  ],
};

export const SONGS = { town, field, cave, battle, boss, title } satisfies Record<string, Song>;
export type SongId = keyof typeof SONGS;

/** みじかい曲 */
export const JINGLES = {
  /** 勝った */
  win: {
    tempo: 150,
    tracks: [
      { voice: "pulse", vol: 0.2, notes: seq("G5:.5 G5:.5 G5:.5 C6:.5 -:.25 E6:.25 D6:.5 C6:.5 E6:2") },
      { voice: "triangle", vol: 0.32, notes: seq("C3:.5 E3:.5 G3:.5 C4:.5 -:.5 G3:.5 F3:.5 G3:.5 C3:2") },
    ],
  },
  /** レベルアップ・しゅぎょうの せいか */
  level: {
    tempo: 180,
    tracks: [
      { voice: "pulse", vol: 0.2, notes: seq("C5:.5 E5:.5 G5:.5 C6:.5 B5:.5 D6:.5 G6:2") },
      { voice: "triangle", vol: 0.3, notes: seq("C3:1 G3:1 G2:.5 B2:.5 C3:2") },
    ],
  },
  /** 宝箱・そうび */
  treasure: {
    tempo: 200,
    tracks: [
      { voice: "pulse", vol: 0.2, notes: seq("A5:.5 C#6:.5 E6:.5 A6:.5 -:.5 E6:.5 A6:2") },
      { voice: "triangle", vol: 0.28, notes: seq("A3:2 -:.5 E3:.5 A2:2") },
    ],
  },
  /** たまごが かえる・進化 */
  evolve: {
    tempo: 140,
    tracks: [
      { voice: "pulse", vol: 0.18, notes: seq("C5:.25 D5:.25 E5:.25 F5:.25 G5:.25 A5:.25 B5:.25 C6:.25 E6:1 D6:.5 E6:.5 G6:2") },
      { voice: "triangle", vol: 0.3, notes: seq("C3:2 F3:1 G3:1 C3:2") },
    ],
  },
  /** 負けた・時間切れで にげた */
  lose: {
    tempo: 100,
    tracks: [
      { voice: "pulse", vol: 0.16, notes: seq("E5:.5 D#5:.5 D5:.5 C#5:.5 C5:2") },
      { voice: "triangle", vol: 0.28, notes: seq("A2:1 G#2:1 A2:2") },
    ],
  },
} satisfies Record<string, Song>;
export type JingleId = keyof typeof JINGLES;
