/**
 * 算数の「見方・考え方」。どの問題で、どの見方・考え方を使うかを、子供のことばで出す。
 * 解説・ヒント・正解の時に、いつも同じ名前と しるしで出して、「この考え方、前にも使った！」と気づけるようにする。
 */
import type { Question, UnitId } from "./types";
import { CONVS } from "./units/tani";

export type MikataId = "matomari" | "ikutsu" | "wakeru" | "gyaku" | "kimari" | "kurai";
export const MIKATA: Record<MikataId, { name: string; hint: string }> = {
  matomari: { name: "まとまりで 見る", hint: "10や100の まとまりが いくつか 見てみよう" },
  ikutsu: { name: "いくつ分で 見る", hint: "何の いくつ分か 考えてみよう" },
  wakeru: { name: "分けて 考える", hint: "知っている数に 分けてみよう" },
  gyaku: { name: "ぎゃくに 考える", hint: "かけ算に もどして 考えてみよう" },
  kimari: { name: "きまりを 使う", hint: "入れかえたり、ならび方を 見たりしてみよう" },
  kurai: { name: "位を そろえる", hint: "一の位・十の位を そろえてみよう" },
};
/** say：その問題の数で言うと、どういうことか */
export type Mikata = { id: MikataId; say: string };

/** 九九で、2つに分ける時の分け方（解説と同じ） */
const split = (b: number): [number, number] => (b > 5 ? [5, b - 5] : [Math.ceil(b / 2), Math.floor(b / 2)]);

/** その問題で使う 見方・考え方（いちばん大事なものが さいしょ） */
export function mikataOf(q: Question): Mikata[] {
  const { a, b } = q;
  switch (q.unit as UnitId) {
    case "kuku": {
      if (a === 0 || b === 0) return [{ id: "ikutsu", say: a === 0 ? `0が ${b}つ分` : `${a}が 0こ分` }];
      if (a === 10 || b === 10) return [{ id: "matomari", say: `10の まとまりが ${a === 10 ? b : a}こ` }];
      const out: Mikata[] = [{ id: "ikutsu", say: `${a}の ${b}つ分` }];
      if (b > 2) {
        const [x, y] = split(b);
        out.push({ id: "wakeru", say: `${a}×${x}と ${a}×${y}に 分ける` });
      }
      return out;
    }
    case "gyaku": {
      const [k, x] = q.blank === "front" ? [b, a] : [a, b];
      return [{ id: "gyaku", say: `${k}の段で、答えが ${k * x}に なるところを さがす` }, ...(q.blank === "front" ? [{ id: "kimari" as const, say: `入れかえて ${k}×□と 考える` }] : [])];
    }
    case "warizan":
      return [{ id: "gyaku", say: `${b}×□＝${a}と、かけ算に もどす` }];
    case "amari":
      return [{ id: "gyaku", say: `${b}×□が ${a}を こえない ところを さがす` }];
    case "nanju": {
      const ua = a % 100 === 0 ? 100 : a % 10 === 0 ? 10 : 1;
      return [{ id: "matomari", say: ua > 1 ? `${a}は ${ua}の まとまりが ${a / ua}こ` : `${b}は 10の まとまりが ${b / 10}こ` }];
    }
    case "tashizan":
    case "hikizan":
      // 2けた＋1けた などは、10の まとまりを 作って 考える
      if (b < 10 && a < 100) {
        const t = a - (a % 10);
        if (q.unit === "tashizan") return [{ id: "matomari", say: a % 10 === 0 ? `10の まとまりが ${t / 10}こと ${b}` : a % 10 + b < 10 ? `一の位だけ たす：${a % 10}＋${b}` : `${a}は あと ${10 - (a % 10)}で ${t + 10}。10の まとまりを 作る` }];
        return [{ id: "wakeru", say: a % 10 >= b ? `一の位だけ ひく：${a % 10}−${b}` : `${b}を ${a % 10}と ${b - (a % 10)}に 分けて、まず ${t}に する` }];
      }
      return [{ id: "kurai", say: "一の位から、位ごとに 計算する" }, { id: "matomari", say: q.unit === "tashizan" ? "10 あつまったら、上の位に 1 くり上げる" : "ひけない 時は、上の位の 1を 10に して くり下げる" }];
    case "tani": {
      const c = q.conv ? CONVS[q.conv] : undefined;
      return [{ id: "ikutsu", say: c ? `1${c.big}（${c.rate}${c.small}）の いくつ分か 考える` : "大きい 単位の いくつ分か 考える" }];
    }
    case "tokei": {
      const before = q.blank === "front";
      const m0 = a % 60;
      const end = before ? a - b : a + b;
      const cross = Math.floor(a / 60) !== Math.floor(end / 60);
      const need = before ? m0 : 60 - m0;
      return cross ? [{ id: "wakeru", say: `${b}分を ${need}分と ${b - need}分に 分ける` }, { id: "matomari", say: "60分で 1時間" }] : [{ id: "matomari", say: "60分で 1時間。時は そのまま、分だけ かわる" }];
    }
    case "kake2": {
      const x = a - (a % 10);
      return [{ id: "wakeru", say: `${a}を ${x}と ${a % 10}に 分けて、あとで あわせる` }, { id: "matomari", say: `${x}は 10の まとまりが ${x / 10}こ` }];
    }
    case "waru10":
      return [{ id: "matomari", say: `${q.conv ?? 10}の まとまりのまま 分ける` }];
    case "shokake":
    case "showari":
      return [{ id: "matomari", say: "0.1の まとまりが いくつか で 考える" }];
    case "shotashi":
      return [{ id: "kurai", say: "小数点の 位を そろえる" }, { id: "matomari", say: "0.1が 10こで 1" }];
    case "bunsu":
      return [{ id: "ikutsu", say: `1/${b}の いくつ分か で 考える` }];
    case "oki":
      return [{ id: "matomari", say: "1万や 1億の まとまりで 見る" }];
    case "menseki":
      return [{ id: "ikutsu", say: "1cm²の 正方形の いくつ分か で 考える" }];
    case "jikan":
      return [{ id: "matomari", say: "60を ひとまとまりに して 考える" }];
    default:
      return [];
  }
}
