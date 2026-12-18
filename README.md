# マスモンスター（マスモン）

九九・わり算・時こくなどの反復練習に取り組むとモンスターが育つ、小学3年生向けの算数学習アプリです。現在は Phase 1（基本機能）です。

- アカウント・ログイン・外部への通信はありません。記録は、使っている端末のブラウザの中だけに残ります。
- 1台を1人で使う前提です。

## GitHub Pages で公開する

1. GitHub で新しい公開リポジトリを作り、このフォルダーの中身を `main` に入れます。
2. リポジトリの Settings → Pages → Source を「GitHub Actions」にします。
3. `main` が更新されるたびに、テストに通った版だけが自動で公開されます。

## 開発

```
npm ci
npm run dev      # 手元で動かす
npm test         # 計算・保存の自動テスト
npm run build    # 公開用に組み立てる
npm run e2e      # 組み立てた版を4種類の画面サイズで操作する（初回は npx playwright install chromium）
```

## どこに何があるか

| 場所 | 中身 |
| --- | --- |
| `src/config/game.ts` | 経験値・レベルの目安値 |
| `src/engine/units/` | 単元ごとの出題・答え・ヒント・解説。1単元1ファイル |
| `src/engine/progress.ts` | 経験値・レベル・解答状況の判定 |
| `src/engine/battle.ts` | バトルのHPと勝ち負けのルール |
| `src/storage/db.ts` | 端末内の保存。データの版番号もここ |
| `src/monsters/catalog.ts` | モンスターの名前・説明・絵の指定 |
| `src/assets/monsters/` | モンスターと卵の絵（SVG） |
| `art/` | 絵を描くプログラム。`node art/build.mjs` で作り直せる |
| `src/ui/` | 画面 |

**絵を差し替える**：`src/assets/monsters/` の同じ名前のSVGを上書きします。PNGを使う時は、`src/monsters/catalog.ts` の読み込み先も変えます。背景は透明にします。

**文言を変えた時**：同梱フォントには、使っている文字だけを入れています。新しい漢字を使ったら `scripts/fonts.sh` でフォントを作り直します。

**ふりがな**：文の中に `{問題|もんだい}` と書くと、ふりがなになります。3年生以上で習う漢字に付けています。

## フォント

M PLUS Rounded 1c（SIL Open Font License 1.1）から、使う文字だけを取り出しています。
