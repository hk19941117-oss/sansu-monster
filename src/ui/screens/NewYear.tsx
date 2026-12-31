import type { Monster } from "../../storage/db";
import { GAME } from "../../config/game";
import { Btn, Buddy, buddyOf, T } from "../bits";

/** 新年の あいさつ（1月1日〜7日に 1回だけ）。モンスターから ひとこと、お年玉の ゴールド */
export function NewYear({ year, monster, onClose }: { year: number; monster: Monster; onClose: () => void }) {
  return (
    <div className="chapter-news new-year" role="dialog" aria-label="あけまして おめでとう">
      <section className="window">
        <div className="ny-sun" aria-hidden />
        <p className="ny-year">{year}</p>
        <h2>
          <T>{"あけまして おめでとう！"}</T>
        </h2>
        <div className="ny-buddy">
          <Buddy monster={monster} size={96} />
        </div>
        <p className="ny-say">
          <T>{`${buddyOf(monster).name}「ことしも いっしょに {学|まな}ぼうね。{自分|じぶん}に あった {学|まな}び{方|かた}を、たくさん {見|み}つけよう！」`}</T>
        </p>
        {GAME.newYear.teacher[year] && (
          <div className="ny-teacher">
            <p>
              <T>{GAME.newYear.teacher[year].text}</T>
            </p>
            <p className="ny-from">
              <T>{GAME.newYear.teacher[year].from}</T>
            </p>
          </div>
        )}
        <p className="ch-gift">
          <T>{`お{年玉|としだま}に ${GAME.newYear.gold}ゴールド！`}</T>
        </p>
        <Btn kind="main" onClick={onClose}>
          <T>{"ことしも よろしく！"}</T>
        </Btn>
      </section>
    </div>
  );
}
