import type { Growth } from "../../engine/progress";
import { GAME } from "../../config/game";
import { SPECIES, STAGE_NAME } from "../../monsters/catalog";
import type { Snapshot } from "../../storage/db";
import { Bar, Btn, MonsterArt, T } from "../bits";
import { Scene } from "../Scene";
import { describe } from "./describe";

export function Home(p: { snap: Snapshot; growth: Growth; onContinue: () => void; onPrepare: () => void; onSettings: () => void; onHatch: () => void }) {
  const m = p.snap.monster!;
  const { open, settings } = p.snap;
  const ready = m.seenStage === "egg" && p.growth.stage === "baby";
  const form = SPECIES[m.species].forms[m.seenStage];
  const egg = m.seenStage === "egg";
  const left = open ? open.questions.length - open.index : 0;
  return (
    <main className="home">
      <Scene>
        <button type="button" className="gear" onClick={p.onSettings}>
          <T>{"{設定|せってい}"}</T>
        </button>
        <MonsterArt species={m.species} stage={m.seenStage} size={240} idle />
      </Scene>
      <section className="window status">
        <div className="who">
          <h1>
            <T>{form.name}</T>
          </h1>
          <span>
            <T>{STAGE_NAME[m.seenStage]}</T>
          </span>
          {!egg && <b>レベル {p.growth.level}</b>}
        </div>
        {ready ? (
          <p>たまごが、ことこと動いているよ。</p>
        ) : (
          <>
            <Bar value={p.growth.into} max={p.growth.need} label="けいけんち" />
            <p className="small">
              <T>{egg ? `かえるまで、あと${p.growth.need - p.growth.into}の{経験値|けいけんち}` : `つぎのレベルまで、あと${p.growth.need - p.growth.into}の{経験値|けいけんち}`}</T>
            </p>
            {!egg && p.growth.level >= GAME.growthLevel && (
              <p className="small">
                <T>{"{次|つぎ}の{進化|しんか}は、アプリの{次|つぎ}の{更新|こうしん}でできるようになるよ。それまでの学びも、ちゃんとのこるよ。"}</T>
              </p>
            )}
          </>
        )}
      </section>
      <nav className="menu">
        {ready ? (
          <Btn kind="main" onClick={p.onHatch}>
            たまごを見る
          </Btn>
        ) : (
          (open || settings.last) && (
            <Btn kind="main" onClick={p.onContinue}>
              つづきから
              <small>
                <T>{open ? `${describe(open.setting)}　のこり${left}{問|もん}` : describe(settings.last!)}</T>
              </small>
            </Btn>
          )
        )}
        <Btn kind={open || settings.last || ready ? "plain" : "main"} onClick={p.onPrepare}>
          <T>{"算数の{練習|れんしゅう}"}</T>
          <small>
            <T>{"{段|だん}と{問題|もんだい}の数をえらぶ"}</T>
          </small>
        </Btn>
      </nav>
    </main>
  );
}
