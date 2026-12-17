// サイト全体の設定とツールの一覧。ツールを足すときは tools に1件足し、pages/<slug>.html を作る。
export const site = {
  name: 'くらしの計算ツール',
  tagline: '登録不要・入力はブラウザの中だけで計算する、無料の便利ツール集',
  // 公開URL。GitHub Pages の場合は https://<ユーザー名>.github.io/jp-tools
  // 独自ドメインにしたらここを書き換える。
  baseUrl: 'https://yashlive2002-sudo.github.io/jp-tools',
  // Google AdSense のパブリッシャーID（例: ca-pub-1234567890123456）。空なら広告を出さない。
  adsenseClient: '',
  // Google Search Console の所有権確認コード。空なら出さない。
  googleSiteVerification: 'pRoA9iLH0QkDjEA9iJnrALtpQn5ZOvZf1YnQyvikvHk',
};

export const categories = [
  { id: 'date', name: '日付・年齢' },
  { id: 'text', name: '文章' },
  { id: 'money', name: 'お金' },
  { id: 'calc', name: '数・割合' },
];

export const tools = [
  {
    slug: 'wareki',
    category: 'date',
    title: '和暦・西暦 変換',
    h1: '和暦⇔西暦 変換ツール（令和・平成・昭和・大正・明治）',
    description: '西暦を和暦に、和暦を西暦に変換します。改元の年（平成31年と令和元年など）も日付まで正確に判定。早見表つき。',
    updated: '2026-12-11',
  },
  {
    slug: 'days',
    category: 'date',
    title: '日数計算',
    h1: '日数計算ツール（日付から日付まで何日・何日後）',
    description: '2つの日付の間が何日かを計算します。「今日から100日後は何日？」のような日付の足し算・引き算や、曜日もわかります。',
    updated: '2026-12-11',
  },
  {
    slug: 'eigyobi',
    category: 'date',
    title: '営業日計算',
    h1: '営業日計算ツール（土日祝を除く日数・○営業日後）',
    description: '期間内の営業日数（土日・祝日を除いた日数）と、○営業日後・○営業日前の日付を計算します。2026〜2027年の祝日・振替休日に対応。土曜営業や年末年始休みも選べます。',
    updated: '2026-12-13',
  },
  {
    slug: 'age',
    category: 'date',
    title: '年齢計算',
    h1: '年齢計算ツール（満年齢・数え年・干支・入学年）',
    description: '生年月日から満年齢・数え年・干支、小学校から大学までの入学年・卒業年を計算します。早生まれの判定にも対応しています。',
    updated: '2026-12-11',
  },
  {
    slug: 'mojisu',
    category: 'text',
    title: '文字数カウント',
    h1: '文字数カウント（スペース・改行を除く文字数／原稿用紙換算）',
    description: '文章の文字数をその場で数えます。スペースや改行を除いた文字数、行数、バイト数、400字詰め原稿用紙の枚数も表示。',
    updated: '2026-12-11',
  },
  {
    slug: 'tedori',
    category: 'money',
    title: '給料の手取り計算',
    h1: '給料の手取り計算ツール（月給から社会保険料・税金を引いた額）',
    description: '月給（額面）から手取り額を計算します。協会けんぽの都道府県別料率（2026年度）、厚生年金、雇用保険、子ども・子育て支援金、所得税（2026年分・2027年分）の内訳つき。',
    updated: '2026-12-14',
  },
  {
    slug: 'jikyu',
    category: 'money',
    title: '時給・月給・年収 換算',
    h1: '時給⇔月給⇔年収 換算ツール（最低賃金チェックつき）',
    description: '時給から月給・年収、月給や年収から時給を計算します。1日の労働時間・月の出勤日数・年間休日・賞与に対応。2026年度（令和8年度）の都道府県別最低賃金を下回っていないかも確かめられます。',
    updated: '2026-12-16',
  },
  {
    slug: 'shohizei',
    category: 'money',
    title: '消費税計算',
    h1: '消費税計算ツール（税込⇔税抜・8%と10%・端数処理）',
    description: '税抜価格から税込価格、税込価格から税抜価格と消費税額を計算します。10%・8%（軽減税率）に対応し、端数の切り捨て・四捨五入・切り上げを選べます。8%と10%が混ざった合計もインボイスと同じ方法で計算。',
    updated: '2026-12-15',
  },
  {
    slug: 'warikan',
    category: 'money',
    title: '割り勘計算',
    h1: '割り勘計算ツール（端数の切り上げ・幹事負担・傾斜配分）',
    description: '飲み会や旅行の割り勘を計算します。100円単位の切り上げ、幹事が端数を払う方式、上司は多めといった傾斜配分にも対応。',
    updated: '2026-12-11',
  },
  {
    slug: 'percent',
    category: 'calc',
    title: 'パーセント計算',
    h1: 'パーセント計算ツール（割合・○%引き・増減率）',
    description: '「AはBの何%？」「Bの○%はいくつ？」の割合計算、○%引き・○割引の値段と2段階の割引、割引後の価格から元の値段の逆算、前年比・増減率をまとめて計算。割・分・厘の歩合にも換算します。',
    updated: '2026-12-17',
  },
  {
    slug: 'tsubo',
    category: 'calc',
    title: '坪・㎡・畳 換算',
    h1: '坪⇔㎡⇔畳 換算ツール（坪単価・地域で違う畳の大きさに対応）',
    description: '坪を㎡に、㎡を坪や畳に換算します。京間・江戸間・団地間など地域で違う畳の大きさ、不動産広告の1畳1.62㎡の基準、縦×横からの面積、坪単価と㎡単価の換算、反・畝・アールにも対応。',
    updated: '2026-12-18',
  },
];
