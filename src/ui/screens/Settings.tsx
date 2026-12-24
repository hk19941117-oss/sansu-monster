import { useState } from "react";
import { localDay } from "../../engine/progress";
import type { Settings, Store } from "../../storage/db";
import { Btn, T } from "../bits";

export function SettingsScreen({ settings, store, onChange, onBack, onWiped }: { settings: Settings; store: Store; onChange: (s: Settings) => void; onBack: () => void; onWiped: () => void }) {
  const [step, setStep] = useState(0);
  const [note, setNote] = useState("");
  const json = async () => JSON.stringify(await store.exportAll(), null, 1);
  const toggle = (k: "ruby" | "motion" | "bgm" | "sfx", name: string) => {
    const on = settings[k] ?? true;
    return (
      <button type="button" role="switch" aria-checked={on} className="switch" onClick={() => onChange({ ...settings, [k]: !on })}>
        <span>
          <T>{name}</T>
        </span>
        <b>{on ? "オン" : "オフ"}</b>
      </button>
    );
  };
  return (
    <main className="page">
      <header>
        <Btn kind="quiet" onClick={onBack}>
          もどる
        </Btn>
        <h1>
          <T>{"{設定|せってい}"}</T>
        </h1>
      </header>
      {toggle("ruby", "ふりがな")}
      {toggle("motion", "モンスターの{動|うご}き")}
      {toggle("bgm", "BGM（{音楽|おんがく}）")}
      {toggle("sfx", "{効果音|こうかおん}")}
      <section>
        <h2>
          <T>{"{記録|きろく}を書き出す"}</T>
        </h2>
        <p>
          <T>{"今までの{記録|きろく}を、ファイルにのこせるよ。"}</T>
        </p>
        <div className="row two">
          <Btn
            onClick={async () => {
              const url = URL.createObjectURL(new Blob([await json()], { type: "application/json" }));
              const a = document.createElement("a");
              a.href = url;
              a.download = `sansu-monster_${localDay(new Date())}.json`;
              a.click();
              setTimeout(() => URL.revokeObjectURL(url), 5000);
            }}
          >
            ファイルに書き出す
          </Btn>
          <Btn
            onClick={async () => {
              const text = await json();
              navigator.clipboard
                .writeText(text)
                .then(() => setNote("コピーしたよ。メモなどに、はりつけてね。"))
                .catch(() => setNote("コピーできなかったよ。「ファイルに書き出す」を使ってね。"));
            }}
          >
            コピーする
          </Btn>
        </div>
        <p className="small" role="status">
          {note}
        </p>
      </section>
      <section>
        <h2>
          <T>{"{先生用|せんせいよう}：みんなで ボス"}</T>
        </h2>
        <p>
          <T>{"{教室|きょうしつ}の {大|おお}きな {画面|がめん}で ひらくと、{合言葉|あいことば}が {出|で}て、みんなの {端末|たんまつ}と つながるよ。"}</T>
        </p>
        <Btn onClick={() => location.assign(`${location.pathname}?sensei=1`)}>
          <T>{"{先生|せんせい}の {画面|がめん}を ひらく"}</T>
        </Btn>
      </section>
      <section className="danger">
        <h2>
          <T>{"この{端末|たんまつ}の{記録|きろく}を{消|け}す"}</T>
        </h2>
        {step === 0 && (
          <Btn onClick={() => setStep(1)}>
            <T>{"{記録|きろく}を{消|け}す"}</T>
          </Btn>
        )}
        {step === 1 && (
          <>
            <p>
              <T>{"モンスターと、学んだ{記録|きろく}が、ぜんぶ{消|き}えるよ。{消|け}すと、もとにもどせないよ。"}</T>
            </p>
            <div className="row two">
              <Btn onClick={() => setStep(0)}>
                <T>{"{消|け}さない"}</T>
              </Btn>
              <Btn onClick={() => setStep(2)}>つぎへ</Btn>
            </div>
          </>
        )}
        {step === 2 && (
          <>
            <p>
              <T>{"本当に{消|け}していい？"}</T>
            </p>
            <div className="row two">
              <Btn onClick={() => setStep(0)}>
                <T>{"{消|け}さない"}</T>
              </Btn>
              <Btn className="red" onClick={() => void store.wipe().then(onWiped)}>
                <T>{"ぜんぶ{消|け}す"}</T>
              </Btn>
            </div>
          </>
        )}
      </section>
    </main>
  );
}
