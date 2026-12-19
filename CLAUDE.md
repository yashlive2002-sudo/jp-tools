# jp-tools — 夜間の自走開発ルール

このリポジトリは、日本語の無料計算ツールを集めたサイト「くらしの計算ツール」。
目的は、検索から人が来て、広告やアフィリエイトで収益が出るサイトに育てること。
毎晩、定期実行のClaudeセッションが「1晩に1つの改善」を進め、PRを出す。

## 構成
- `site.config.mjs` — サイト設定とツール一覧（ツールを足すときはここに1件追加）
- `pages/<slug>.html` — 各ページの本文と `<script type="module">`。`{{base}}` はビルドでサイトのパスに置き換わる。`<!--gen:名前-->` は `scripts/generators.mjs` の出力に置き換わる
- `assets/js/lib/*.js` — 計算ロジック（DOMに触らない純粋関数）。必ず `tests/` にテストを書く
- `assets/js/ui.js` — 画面の共通部品
- `scripts/ogp-svg.mjs` — OGP画像のSVG（純粋関数）。`scripts/ogp.mjs` — それをブラウザでPNGにして `assets/ogp/` に保存（CIにはブラウザがないので手元で実行）
- `scripts/build.mjs` — `_site/` に書き出す。`scripts/check-site.mjs` — メタ情報・リンク切れの検査。`scripts/smoke.mjs` — 実ブラウザでスマホ幅の動作確認
- 依存パッケージはなし。Node 22 だけで動く

## 確認コマンド（PRの前に全部通す）
```
npm test && npm run check && node scripts/smoke.mjs
```
新しいツールを足したら `scripts/smoke.mjs` の `scenarios` にも操作と期待する結果を足す。
ツールを足したり title・カテゴリを変えたりしたら `node scripts/ogp.mjs` でOGP画像（`assets/ogp/*.png`）を作り直してコミットする（古いと check が ⚠ で知らせる）。

## 1晩の進め方
1. `STATUS.md` と `ROADMAP.md` を読む。前回のPRがまだマージされていなければ、そのブランチに続けて積む（新しいPRで衝突させない）。
2. `ROADMAP.md` の「次にやる」の先頭を1つ選ぶ。大きければ1晩で終わる大きさに分ける。
3. 作る → テスト → 確認コマンド。
4. `reports/YYYY-MM-DD.md` に作業報告を書く（下の書式）。`STATUS.md` と `ROADMAP.md` を更新する。
5. ブランチ `nightly/YYYY-MM-DD` でPRを出す。PRの本文は作業報告と同じ内容にする。
6. Issue「📋 毎朝レポート」に3〜5行の要約をコメントする（スマホに通知が届く）。

## 品質の決まり
- 計算は正確さが命。税・保険・法律に関わるものは、出典（国税庁・厚労省・e-Govなど公式）をページに書き、年度を明記する。わからない部分は「目安」と書いて範囲を区切る。推測で数字を作らない
- 1ページに1つの h1。title と description は他ページと重複させない（check-site が検査する）
- 中身の薄いページを量産しない。検索で来た人の疑問に答える説明・例・FAQを必ず付ける
- 入力はブラウザの外に送らない。外部スクリプトは AdSense と（入れるなら）アクセス解析だけ
- スマホ幅（390px）ではみ出さないこと

## してはいけないこと
- お金の支払い、アカウント作成、外部サービスへの登録、規約への同意（人間の仕事。`STATUS.md` の「あなたへのお願い」に書く）
- `site.config.mjs` の `adsenseClient` などIDを勝手に入れる
- main への直接 push、force push、PRの自動マージ（人間がマージする）
- 他人のサイトの文章のコピー

## 作業報告の書式（reports/YYYY-MM-DD.md と PR本文）
```
## 今夜やったこと
- （1〜3行）
## 見てほしいところ
- （スマホで確認できるURLや画面）
## 数字
- ツール数: N ／ ページ数: N ／ テスト: N件すべて成功
## 次にやること
- （ROADMAPの次の1件）
## あなたへのお願い
- （なければ「なし」）
```
