import type { ChapterNews as News } from "../../storage/db";
import { Btn, Medal, T } from "../bits";

/** 第2章の はじまりの お知らせ（1回だけ）。第1章の メダルと ごほうび、何が のこるかを 見せる */
export function ChapterNews({ news, onGo, onClose }: { news: News; onGo: () => void; onClose: () => void }) {
  return (
    <div className="chapter-news" role="dialog" aria-label="第2章 はじまり">
      <section className="window">
        <p className="ch-eyebrow">
          <T>{"{第|だい}2{章|しょう}"}</T>
        </p>
        <h2>
          <T>{"あたらしい {冒険|ぼうけん}が はじまる！"}</T>
        </h2>
        {news.medals + news.trues > 0 && (
          <div className="ch-medals">
            <span>
              <Medal size={40} />×{news.medals}
            </span>
            {news.trues > 0 && (
              <span>
                <Medal size={40} true />×{news.trues}
              </span>
            )}
          </div>
        )}
        <p>
          <T>{news.medals + news.trues > 0 ? `{第|だい}1{章|しょう}の メダルは「{第|だい}1{章|しょう}の{記録|きろく}」として、ずかんに ずっと のこるよ。ごほうびに ${news.gold}ゴールド！` : "{第|だい}1{章|しょう}の {冒険|ぼうけん}は ここまで。"}</T>
        </p>
        {news.medals > 0 && (
          <p className="ch-gift">
            <T>{news.medals >= 10 ? "そうび「はじまりのけん」「ゆうしゃのたて」と、{称号|しょうごう}「{第|だい}1{章|しょう}の {英雄|えいゆう}」を もらった！" : "そうび「はじまりのけん」と、{称号|しょうごう}「はじまりの{勇者|ゆうしゃ}」を もらった！"}</T>
          </p>
        )}
        <ul className="ch-rules">
          <li>
            <T>{"レベル・仲間・そうび・ゴールドは、そのまま！ {今|いま}までの {力|ちから}で すすめるよ"}</T>
          </li>
          <li>
            <T>{"こんどの バトルは ターン{制|せい}。{時間|じかん}{内|ない}に たくさん {正解|せいかい}して こうげき！ {相手|あいて}も こうげきしてくる"}</T>
          </li>
          <li>
            <T>{"{仲間|なかま} 2{体|たい}と いっしょに たたかえる。{属性|ぞくせい}の {相性|あいしょう}も だいじ"}</T>
          </li>
        </ul>
        <div className="row two">
          <Btn onClick={onClose}>あとで</Btn>
          <Btn kind="main" onClick={onGo}>
            <T>{"{冒険|ぼうけん}へ"}</T>
          </Btn>
        </div>
      </section>
    </div>
  );
}
