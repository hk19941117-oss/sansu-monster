import { describe, expect, it } from "vitest";
import { battleOf, foeMaxOf, maxHpOf, teamDmgOf, type Member } from "../src/engine/battle";
import { effOf } from "../src/monsters/elements";
import { baseLevelOf, DUNGEONS, foeLevelOf, healTeam, newRun, recommendOf } from "../src/engine/adventure";

const mem = (id: string, level: number, element: Member["element"], me = false): Member => ({ id, level, element, max: maxHpOf(level), me });
const right = { outcome: "first" as const, again: false, inputs: [1] };
const wrong = { outcome: "retry" as const, again: false, inputs: [2, 1] };
const shown = { outcome: "explained" as const, again: false, inputs: [2] };
const run = (n: number, a: typeof right | typeof wrong | typeof shown = right) => Array.from({ length: n }, () => a);

describe("冒険のバトル（ターン制・手持ち3体・相性）", () => {
  it("相性：炎は草に強く、水に弱い", () => {
    expect(effOf("honoo", "kusa")).toBe("good");
    expect(effOf("honoo", "mizu")).toBe("bad");
    expect(effOf("honoo", "denki")).toBe(null);
    expect(effOf("kami", "tsuchi")).toBe("good");
  });
  it("同じレベルなら、10回 正解で たおせる（1問ずつの ターン）。相手は 毎ターン こうげきしてくる", () => {
    const foe = { level: 5, element: "denki" as const };
    const team = [mem("me", 5, "honoo", true), mem("a", 5, "tetsu")];
    const nine = battleOf(0, 0, run(9), { team, foe });
    expect(nine.end).toBe(null);
    expect(nine.foeLast).toBeGreaterThan(0);
    expect(battleOf(0, 0, run(10), { team, foe })).toMatchObject({ end: "win", enemyHp: 0 });
  });
  it("時間で区切る ターン：時間内に 正解した数で、ターンの おわりの 1回の こうげきの 大きさが きまる", () => {
    const foe = { level: 5, element: "denki" as const };
    const team = [mem("me", 5, "honoo", true)];
    const at = (turn: number) => ({ ...right, turn });
    // ターンの とちゅう：ちからを ためるだけ（まだ こうげきしない・されない）
    const a = battleOf(0, 0, [at(0), at(0), at(0)], { team, foe, turns: 0 });
    expect(a).toMatchObject({ turnHits: 3, myHp: team[0].max, enemyHp: a.enemyMax });
    // ターンが おわると、3問分の 1回の こうげき。そのあと 相手が 1回
    const b = battleOf(0, 0, [at(0), at(0), at(0)], { team, foe, turns: 1 });
    expect(b.lastHits).toBe(3);
    expect(b.enemyHp).toBe(b.enemyMax - b.last);
    expect(b.myHp).toBe(team[0].max - b.foeLast!);
    // たくさん 正解するほど 1回の ダメージが 大きい（2問目から ボーナス）
    const one = battleOf(0, 0, [at(0)], { team, foe, turns: 1 });
    expect(b.last).toBeGreaterThan(one.last * 3);
    // 正解0：こうげき できない
    expect(battleOf(0, 0, [], { team, foe, turns: 1 }).last).toBe(0);
    // 速く たくさん 正解すると、少ない ターンで たおせる（うける こうげきが へる）
    const big = [mem("me", 8, "honoo", true)];
    const fast = battleOf(0, 0, [0, 0, 0, 0, 1, 1, 1, 1].map(at), { team: big, foe, turns: 2 });
    expect(fast.end).toBe("win");
    const slow = battleOf(0, 0, [0, 1, 2, 3, 4, 5, 6, 7, 8].map(at), { team: big, foe, turns: 9 });
    expect(slow.end).toBe("win");
    expect(fast.myHp).toBeGreaterThan(slow.myHp);
    // まちがえても、上乗せの ダメージは ない
    const w = battleOf(0, 0, [{ ...wrong, turn: 0 }], { team, foe, turns: 1 });
    expect(w.foeLast).toBe(battleOf(0, 0, [at(0)], { team, foe, turns: 1 }).foeLast);
  });
  it("レベルが 足りないと 勝てない（だから しゅぎょうや 冒険で レベルを 上げる）", () => {
    const foe = { level: 15, element: "denki" as const };
    const weak = battleOf(0, 0, run(40), { team: [mem("me", 3, "honoo", true)], foe });
    expect(weak.end).toBe("rest");
    const strong = battleOf(0, 0, run(40), { team: [mem("me", 18, "honoo", true)], foe });
    expect(strong.end).toBe("win");
  });
  it("まちがえた ターンは、相手の こうげきが 強い。まちがえる前に 見せた ダメージと 同じ", () => {
    const foe = { level: 5, element: "denki" as const };
    const team = [mem("me", 5, "honoo", true)];
    const before = battleOf(0, 0, run(1), { team, foe });
    const a = battleOf(0, 0, [right, right], { team, foe });
    const b = battleOf(0, 0, [right, wrong], { team, foe });
    expect(b.foeLast).toBe(before.next!.missed);
    expect(a.foeLast).toBe(before.next!.normal);
    expect(b.foeLast!).toBeGreaterThan(a.foeLast!);
    // 解説を見た ターンは こうげきできない
    expect(battleOf(0, 0, [shown], { team, foe }).last).toBe(0);
  });
  it("相性が いいと ダメージが ふえ、わるいと へる", () => {
    const team = [mem("me", 5, "honoo", true)];
    const good = battleOf(0, 0, [right], { team, foe: { level: 5, element: "kusa" } });
    const bad = battleOf(0, 0, [right], { team, foe: { level: 5, element: "mizu" } });
    const even = battleOf(0, 0, [right], { team, foe: { level: 5, element: "denki" } });
    expect(good).toMatchObject({ eff: "good" });
    expect(bad).toMatchObject({ eff: "bad" });
    expect(good.last).toBeGreaterThan(even.last);
    expect(bad.last).toBeLessThan(even.last);
  });
  it("たおれたら 次の手持ちが 出る。みんな たおれたら 入口へ", () => {
    const foe = { level: 12, element: "denki" as const };
    const team = [mem("me", 3, "honoo", true), mem("a", 3, "mizu"), mem("b", 3, "kusa")];
    let fellAt = -1;
    for (let n = 1; n < 40; n++) {
      const s = battleOf(0, 0, run(n, shown), { team, foe });
      if (s.fell === 0 && fellAt < 0) {
        fellAt = n;
        expect(s.active).toBe(1);
      }
      if (s.end) {
        expect(s.end).toBe("rest");
        expect(s.team!.every((m) => m.hp === 0)).toBe(true);
        break;
      }
    }
    expect(fellAt).toBeGreaterThan(0);
  });
  it("うけた ダメージは 持ちこし、たからばこで 回復、いずみで 満タン", () => {
    const foe = { level: 5, element: "denki" as const };
    const team = [mem("me", 5, "honoo", true), mem("a", 5, "mizu")];
    const s = battleOf(0, 0, run(3), { team, foe });
    const dmg = teamDmgOf(s);
    expect(dmg.me).toBeGreaterThan(0);
    const next = battleOf(0, 0, [], { team, foe, teamDmg: dmg });
    expect(next.myHp).toBe(s.myHp);
    expect(healTeam({ me: 30, a: 5 }, 20)).toEqual({ me: 10 });
    expect(healTeam({ me: 30 })).toEqual({});
  });
  it("ダンジョンが すすむほど 相手は 強く、ボスは さらに 強い", () => {
    const home = DUNGEONS.filter((d) => !d.land && d.id !== "ura");
    // 第2章：みんな レベルが 上がっているので 強め（Lv4から 3ずつ）
    expect(home.map(baseLevelOf).slice(0, 3)).toEqual([4, 7, 10]);
    const d = home[3];
    expect(foeLevelOf(d, newRun(d.id), true)).toBe(baseLevelOf(d) + 3);
    expect(foeLevelOf(d, { ...newRun(d.id), clears: 1 }, false)).toBe(baseLevelOf(d) + 5);
    expect(recommendOf(d, newRun(d.id))).toBe(baseLevelOf(d) + 3);
    expect(foeMaxOf({ level: 1, element: "honoo" }, true)).toBeGreaterThan(foeMaxOf({ level: 1, element: "honoo" }));
  });
});

describe("冒険の わざゲージ", () => {
  it("ターン制は 12問 正解で 満タン（しゅぎょうは 6問）", () => {
    const team = [{ id: "me", level: 30, element: "honoo" as const, max: 100, me: true }];
    const foe = { level: 30, element: "kami" as const };
    const at = (t: number) => ({ id: "s:1", sessionId: "s", outcome: "first", inputs: [1], turn: t, unit: "kuku" }) as never;
    expect(battleOf(0, 0, Array(11).fill(0).map(at), { team, foe, turns: 0, trueBoss: true }).gauge).toBe(11);
    expect(battleOf(0, 0, Array(14).fill(0).map(at), { team, foe, turns: 0, trueBoss: true }).gauge).toBe(12);
  });
});
