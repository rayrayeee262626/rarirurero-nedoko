# ダメ感トレーナー　〜どれだけダメージ入るかな〜

『Pokémon Champions』の非公式対戦練習ツール。レギュレーション M-D（2026年12月10日更新）のダブルバトルを想定した全10問のダメージ予想クイズです。

## ローカルと Cloudflare Pages

Node.js 22 以降で `npm ci`、`npm test`、`npm run build` を実行します。生成された `dist/index.html` をブラウザーで開くと遊べます。実行時の外部通信やログインは不要です。

Cloudflare Pages の Git 連携では、ルートディレクトリをこのプロジェクトのルート、ビルドコマンドを `npm run build`、出力ディレクトリを `dist` に設定します。Direct Upload の場合はビルド済みの `dist` ディレクトリまたはその内容を収録した ZIP をアップロードします。Functions や環境変数は不要です。公開版は GitHub Actions から専用の Cloudflare Pages プロジェクトへ配置します。[Cloudflare Pages のビルド設定](https://developers.cloudflare.com/pages/configuration/build-configuration/) · [Direct Upload](https://developers.cloudflare.com/pages/get-started/direct-upload/)

## エンジンとデータ

- npm 公開版 `@smogon/calc` 0.12.0 を固定。パッケージの `Generations.get(0)` は Champions データと `calculateChampions` に接続します。旧 API 名の `evs` に能力ポイントを等倍で渡し、Champions 専用のステータス式を使います。種族値・性格・タイプ相性・特性・持ち物・メガシンカ後のフォルム・ダブルの範囲補正・85〜100の16段階乱数は、従来の245対面をこの経路で計算します。追加3,111対面は、パッケージに未収録のデータ・効果を扱うため、固定したM-D版の Pokémon Showdown で全乱数を事前計算し、結果を同梱しています。[npm](https://www.npmjs.com/package/@smogon/calc/v/0.12.0) · [専用の計算処理](https://github.com/smogon/damage-calc/blob/master/calc/src/mechanics/champions.ts)
- M-Dで新たに使用可能になった32フォルムを追加し、かえんだまの例としてローブシンも追加しました。45セット・40種類の攻撃技から3,356通りの対面を用意し、毎回重複なしで10問を出題します。配分は練習用の固定セットです。[公式の追加ポケモン一覧](https://champions-news.pokemon-home.com/ja/page/883.html) · [M-Dの追加一覧](https://www.serebii.net/pokemonchampions/rankedbattle/regulationm-d.shtml) · [M-Dの対戦ルール実装](https://github.com/smogon/pokemon-showdown/blob/59d1ddf8aa3d01bb54ad3a5a0721b8543f5ceeb4/config/formats.ts)
- 追加道具8種類（こだわりハチマキ・こだわりメガネ・とつげきチョッキ・ビビりだま・かえんだま・どくどくだま・ものまねハーブ・じゃくてんほけん）と、新たに使用可能なメガストーン4種類を収録しています。オーブで発動済みの状態異常は対面カードに表示します。ものまねハーブ・じゃくてんほけんの効果が発動済みの出題では、消費した道具と上がった能力ランクを表示します。
- 正解範囲は `ダメージ ÷ 防御側の最大HP × 100` の両端を小数第1位に丸めた値です。最大HPを超える計算ダメージも表示します。範囲内は100点、範囲外は最も近い端までの差をそのまま100点から引きます（1パーセントポイントにつき1点、最低0点）です。スライダーの右端は「200%以上」です。正解範囲に200%以上が含まれる場合は100点、含まれない場合は上限と200%の差を減点します。

## 検証と対応範囲

- `npm test` で能力値・乱数範囲の整合性・代表対面・出題の重複防止・採点境界を検証できます。
- M-Dの対戦シミュレーター（コミット `59d1ddf8aa3d01bb54ad3a5a0721b8543f5ceeb4`）で45セットの合法性を検証しました。従来の3,920乱数結果はシミュレーターと一致し、追加49,776の乱数結果は同シミュレーターで生成しています。Showdown ソースの同コミットを別途用意して依存関係をインストールすると、`node scripts/verify-showdown.cjs /path/to/pokemon-showdown` で再照合できます。生成し直す場合は `--write` を付けます。
- 出題条件は、防御側HP満タン、非急所、メガシンカ済みのダブルでの1回の攻撃です。登場時特性・道具によるやけど、もうどくを該当対面に反映します。天候・味方の補助（しれいとうの合体を含む）・連続技・複数ターン・メガシンカと「いかく」が重なる対面は対象外です。「もらいび」発動後のメガシンカなど、過去ターンの状態の持ち越しも対象外です。公式の12月2日更新で変更された技の命中率・追加効果は、命中時のダメージを問うため採点には含めません。実機でのダメージ比較は未実施です。[公式の更新内容](https://champions-news.pokemon-home.com/ja/page/882.html)

## ライセンス

- `@smogon/calc` とパッケージに含まれる計算用データは上流の MIT ライセンスに従います。配布物に上流のライセンス表示を同梱しています。ゲームに関する権利は各権利者に帰属します。[上流のライセンス](https://github.com/smogon/damage-calc/blob/master/LICENSE)
- ビルド時に MIT の esbuild を使用します。照合に使用した Pokémon Showdown は MIT で、その計算結果を同梱し、ライセンス表示を配布物に含めています。[esbuild](https://github.com/evanw/esbuild/blob/main/LICENSE.md) · [Pokémon Showdown](https://github.com/smogon/pokemon-showdown/blob/master/LICENSE)
- 使用率の集計ファイルには再配布条件を確認できる明示的なライセンスを見つけられなかったため、集計ファイルと数値は同梱せず、セット選定の参照元としてリンクしています。公式画像・ロゴ・音楽・効果音は使用していません。
