import { useState } from "react";
import { SPECIES, type SpeciesId } from "../../monsters/catalog";
import { Btn, MonsterArt, T } from "../bits";
import { Scene } from "../Scene";

export function ChooseEgg({ onChoose }: { onChoose: (id: SpeciesId) => void }) {
  const [id, setId] = useState<SpeciesId | null>(null);
  const [busy, setBusy] = useState(false);
  return (
    <main className="choose">
      <Scene>
        <div className="eggs" role="radiogroup" aria-label="たまごをえらぶ">
          {Object.values(SPECIES).map((s) => (
            <button key={s.id} type="button" role="radio" aria-checked={id === s.id} className="egg" onClick={() => setId(s.id)}>
              <MonsterArt species={s.id} stage="egg" size={144} idle={id === s.id} />
              <span>
                <T>{s.forms.egg.name}</T>
              </span>
            </button>
          ))}
        </div>
      </Scene>
      <section className="window talk">
        <h1>
          <T>{id ? SPECIES[id].eggHint : "どのたまごを{育|そだ}てる？"}</T>
        </h1>
        <p>
          <T>{id ? "このたまごにする？" : "たまごは、算数の{問題|もんだい}に取り組むとかえるよ。"}</T>
        </p>
        <Btn
          kind="main"
          disabled={!id || busy}
          onClick={() => {
            if (!id) return;
            setBusy(true);
            onChoose(id);
          }}
        >
          このたまごにする
        </Btn>
      </section>
    </main>
  );
}
