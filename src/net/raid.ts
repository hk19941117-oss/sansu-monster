import Peer, { type DataConnection, type PeerOptions } from "peerjs";
import type { UnitId } from "../engine/types";

/**
 * みんなでボス：先生の大画面（ホスト）と、子供の端末を つなぐ。
 * つなぎ役のサーバー（PeerJS）は、はじめの あいさつだけを中つぎする。
 * やりとりするのは「モンスターの見た目」と「正解の回数」だけ。名前・番号・答えの中身は 送らない。
 */
export type Look = { species: string; seenStage: string; branch?: string | null; partner?: string | null };
export type Phase = "lobby" | "fight" | "end";
export type ToKid = { t: "state"; phase: Phase; boss: string; unit: UnitId; hp: number; max: number; left: number; players: number; mine: number; total: number; win?: boolean };
export type ToHost = { t: "join"; look: Look } | { t: "hit" };

export const ROOM = (code: string) => `masmon-boss-${code}`;

/** テスト用に ?peer=localhost:9100 で、自分のサーバーを使える */
export function peerOptions(): PeerOptions {
  const q = new URLSearchParams(location.search).get("peer");
  if (!q) return { debug: 0 };
  const [host, port] = q.split(":");
  return { host, port: Number(port), path: "/", secure: false, debug: 0, config: { iceServers: [] } };
}

export function newCode(): string {
  return String(1000 + Math.floor(Math.random() * 9000));
}

export { Peer, type DataConnection };
