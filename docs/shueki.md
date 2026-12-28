# 広告・アフィリエイトを始めるまで

2026-12-28 にまとめた。**今は広告もアフィリエイトもなく、収益は0円**。申し込み・規約への同意・支払いは、すべてオーナーがする。

## 結論
**先に独自ドメインを取る**。検索に載るページが増えてから変えるほど、引っ越しの影響が大きくなる。広告の申請は、検索から人が来はじめてからでよい。

## オーナーがする順番
| 順 | すること | 費用の目安 |
|---|---|---|
| 1 | 独自ドメインを1つ取る。登録者の情報を代わりに出してくれるサービス（Whois代理公開）が付くものを選ぶ | 年1,500円前後（未確認。1年目が安くても、2年目からの更新料を見る） |
| 2 | ドメインの名前を Claude に伝える。設定の手順はそのとき案内する | 0円 |
| 3 | 置き場所を決める（下の「置き場所」） | 0円の候補あり |
| 4 | Search Console に新しいアドレスを登録する | 0円 |
| 5 | 検索からの訪問が出てきたら、AdSense に申し込む（18歳以上） | 0円 |
| 6 | もらったID（`ca-pub-` で始まる）を Claude に伝える | 0円 |

## 置き場所（申請の前に決める）
GitHub Pages の規約は、オンラインの商売や、商取引をおもな目的とするサイトに使うことを認めていない。認める収益化の例は「寄付ボタンやクラウドファンディングのリンク」で、**広告を載せてよいかは書かれていない**。独自ドメインを付けても、GitHub Pages に置くかぎり同じ。
- ア：GitHub のサポートに、広告を載せてよいか聞く
- イ：別の無料の置き場所に移す。候補は Cloudflare Pages（無料の枠は月500回の公開、2万ファイルまで。このサイトは約630ファイル）。広告についての規約は未確認

## 今のアドレス（github.io/jp-tools）のままだと
- ads.txt は、ドメインの一番上に置く。このリポジトリからは `/jp-tools/` の下にしか置けない。`yashlive2002-sudo.github.io` という名前のリポジトリを別に作れば一番上に置けるが、規約の問題は残る
- github.io は、AdSense がサイトとして受け付ける種類（Public Suffix List にあるサービス）に入っている。実際に審査を通るかは未確認
- アドレスに GitHub のユーザー名が出る

## 準備の状態
| 項目 | 状態 |
|---|---|
| 独自の内容（計算ツールと説明） | できている。審査の合否は Google が決める |
| 運営者・連絡先のページ | ある。連絡は GitHub のアカウントが必要。だれでも送れるフォームは、オーナーが作れば載せられる（任意） |
| プライバシーポリシー | Google が求める3点（Cookieで過去の訪問に基づく広告を出す、広告設定で止められる、ほかの配信事業者のCookie）を書いた |
| 広告のコードと ads.txt | `site.config.mjs` の `adsenseClient` に本物のIDを入れると、両方とも自動で出る（2026-12-28 に別の場所で試した） |
| 共有リンクの入力内容 | 開いたらすぐURLから外す（2026-12-28 に直した）。`scripts/build.mjs` の `hideInput` は、必ず広告のコードより前に置く。入力欄の中身は、同じページの外部のプログラムから技術的には読めるので、入れるのは信頼できるものだけにする |
| ドメインの変更 | `baseUrl` を1か所変えると、全ページの内部リンク・canonical・sitemap が変わる（同じく試した）。QRコードのページの見本だけは手で直す |

## Claude がする準備（広告を始めるとき）
- プライバシーポリシーの「今は広告を載せていません」を書き直す
- アフィリエイトのリンクの近くに「広告」と書く（消費者庁の告示。サイトの最初に1行書くだけでは、足りないことがある）
- GitHub Pages に独自ドメインを付ける場合は、古いアドレスから新しいアドレスへの転送を確かめる。Search Console の「アドレス変更」は、`/jp-tools/` のような途中のアドレスには使えない

## 未確認
審査にかかる日数、必要な訪問数、EU などから見た人への同意の表示、アフィリエイト各社の条件、電気通信事業法の「外部送信」の決まりがこのサイトに当たるか。

## 根拠
原文を読んだもの：[GitHub Pages の追加規約](https://docs.github.com/en/site-policy/github-terms/github-terms-for-additional-products-and-features)、[GitHub Pages の制限](https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits)、[Cloudflare Pages の制限](https://developers.cloudflare.com/pages/platform/limits/)、[Public Suffix List](https://publicsuffix.org/list/public_suffix_list.dat)

検索結果で確かめたもの（原文は通信の制限で開けていない。申し込む前に読む）：[AdSense の資格](https://support.google.com/adsense/answer/9724?hl=ja)、[サイトの種類](https://support.google.com/adsense/answer/12170421?hl=ja)、[ads.txt](https://support.google.com/adsense/answer/9785052?hl=ja)、[プライバシーポリシーに書くこと](https://support.google.com/adsense/answer/1348695?hl=ja)、[アドレス変更ツール](https://support.google.com/webmasters/answer/9370220?hl=ja)、[ステルスマーケティングのQ&A](https://www.caa.go.jp/policies/policy/representation/fair_labeling/faq/stealth_marketing/)
