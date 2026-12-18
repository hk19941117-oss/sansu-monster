import { useMemo } from "react";
import { ENEMIES } from "../../monsters/catalog";
import { THINGS } from "../../monsters/things";
import type { Monster } from "../../storage/db";
import { MonsterArt } from "../bits";
import { Backdrop } from "../Scene";

/** 1文字ずつ色をかえる（属性の色） */
const COLORS = ["#f26b4a", "#e0a21a", "#4fae3e", "#3e9fe6", "#8a74dc", "#35b4a0", "#f26b4a"];
const NAME = [..."マスモンスター"];

/** ゲームスタート画面。どこを押しても始まる */
export function Title({ monster, onStart }: { monster: Monster | null | undefined; onStart: () => void }) {
  // 開くたびに、身近なもののモンスターが何体かちがうものに入れかわる
  const crowd = useMemo(() => {
    const xs = [...THINGS].sort(() => Math.random() - 0.5).slice(0, 4);
    return xs.map((t) => ({ id: t.id, image: ENEMIES[t.id].image, name: t.name }));
  }, []);
  return (
    <main className="title" onClick={onStart}>
      <Backdrop />
      <div className="logo" role="img" aria-label="マスモンスター">
        <h1 aria-hidden>
          {NAME.map((c, i) => (
            <span key={i} style={{ color: COLORS[i], animationDelay: `${i * 0.08}s` }}>
              {c}
            </span>
          ))}
        </h1>
        <p className="nick">マスモン</p>
      </div>
      <div className="crowd" aria-hidden>
        {crowd.slice(0, 2).map((m, i) => (
          <img key={m.id} src={m.image} alt="" className={`walk w${i}`} />
        ))}
        <span className="star">
          {monster ? <MonsterArt species={monster.species} stage={monster.seenStage} branch={monster.branch} size={190} idle /> : <img src={ENEMIES.moyan.image} alt="" className="walk" />}
        </span>
        {crowd.slice(2).map((m, i) => (
          <img key={m.id} src={m.image} alt="" className={`walk w${i + 2}`} />
        ))}
      </div>
      <button type="button" className="start" autoFocus onClick={onStart}>
        スタート
      </button>
    </main>
  );
}
