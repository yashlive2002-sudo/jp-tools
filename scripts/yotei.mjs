// 時期が来たら直すことの一覧。check-site.mjs が、from の日（日本時間）を過ぎた分を「⏰」で知らせる。
// 直したら消す。毎年あるものは from を次の年に進める。詳しい手順は ROADMAP.md の各ツールのメモを見る。
// slugs は点検するページ、todo はすること。まだ公表されていない数字は作らず、出るまで待つ。
export const yotei = [
  { from: '2027-01-01', slugs: ['yakudoshi', 'wareki', 'age', 'hoyo', 'kinzoku', 'sankyu'], todo: '年が明けてから1回公開する（表は公開した日の年で作られる）' },
  { from: '2027-01-02', slugs: ['hinode'], todo: '初日の出の表と description・本文の冒頭を2028年の元日に直す（generators.mjs の hinodeGantan）。月ごとの表は年の後半に2028年へ' },
  { from: '2027-01-05', slugs: ['shien'], todo: '「1月4日までに届けば10月分から」を、過ぎた後の案内に直す（ガイド kigen の先頭も）' },
  { from: '2027-01-05', slugs: ['shinkoku', 'iryohi'], todo: '国税庁の確定申告期のQ&Aが令和8年分に変わったら、還付の期間を見直す' },
  { from: '2027-01-10', slugs: ['tsumitate'], todo: 'こどもNISAの公式ページが出ていたら、説明と出典を直す' },
  { from: '2027-02-04', slugs: ['setsubun', 'higan', 'tsuki'], todo: '令和10年の暦要項で、2028年の節分・春分・秋分と満月・新月を足す（tests/nao-koyomi.json も）' },
  { from: '2027-02-04', slugs: ['kyuryobi', 'eigyobi', 'calprint', 'kekkin'], todo: '内閣府が2028年の祝日を出したら holidays.js に足す。12月下旬までに必ず入れる（入れないと kyuryobi の次の支払日が出なくなる）' },
  { from: '2027-03-01', slugs: ['tedori', 'shoyo', 'shakaihoken', 'nenshu', 'ninikeizoku', 'taishokubi'], todo: '協会けんぽ・雇用保険・子ども子育て支援金の令和9年度の料率に直す' },
  { from: '2027-03-16', slugs: ['shinkoku', 'haito', 'kabu', 'fudosan', 'angoshisan', 'fx', 'fukugyo', 'jigyo'], todo: '2026年分の申告期限が過ぎた。「2027年3月15日まで」を、期限後の案内か2027年分に直す（ガイド kakutei も）' },
  { from: '2027-03-25', slugs: ['zoyo', 'touki', 'inshi', 'kotei'], todo: '令和9年度の税制改正の法律が成立したら、「案」と書いた所と REDUCED_UNTIL、3月31日までの軽減を直す' },
  { from: '2027-03-25', slugs: ['shitsugyo'], todo: '雇止めの暫定措置（2027年3月31日まで）が延びたか確かめる' },
  { from: '2027-04-01', slugs: ['nenkingaku', 'nenkin', 'kokunen', 'kakyu', 'zaishoku', 'izoku', 'shogai', 'kafu', 'nenkintedori'], todo: '年金の満額・加算・国民年金保険料・在職老齢年金の基準額を2027年度に直す' },
  { from: '2027-04-01', slugs: ['shien', 'tokuji', 'jifu', 'dattai'], todo: '給付金と手当の2027年度の額、脱退一時金の新しい年度の行（HOKENRYO）を足す' },
  { from: '2027-04-01', slugs: ['kokuho', 'kouki', 'kaigohoken', 'kaigoservice', 'shisetsu'], todo: '2027年度の保険料と軽減の基準、第10期の介護保険料、介護報酬の改定を、自治体と厚労省のページで確かめる（出そろうのは6〜7月）' },
  { from: '2027-04-01', slugs: ['shohizei', 'shobyo', 'kei'], todo: '食品1%を初期の値と早見表に入れる。傷病手当金の上限（SHORT_CAP）と軽自動車税の額を確かめる' },
  { from: '2027-04-01', slugs: ['nencho'], todo: 'ガイド kigen（2027年1〜3月の期限）を、4〜6月の期限に書き直す' },
  { from: '2027-06-01', slugs: ['juminzei', 'kabe', 'hikazei'], todo: '住民税の年度と、非課税の基準を自治体の原文で確かめる' },
  { from: '2027-08-01', slugs: ['shitsugyo', 'saishushoku', 'ikuji', 'jitan', 'kaigo', 'koyokeizoku', 'rosai'], todo: '雇用保険の給付と労災の、上限・下限の額を直す' },
  { from: '2027-08-01', slugs: ['kogaku', 'gassan', 'madoguchi', 'kaigoservice', 'shisetsu', 'tokuji'], todo: '高額療養費の区分、介護の2割負担の範囲、食費・部屋代、手当の所得の限度額を直す' },
  { from: '2027-09-01', slugs: ['shakaihoken', 'tedori', 'nenkingaku'], todo: '厚生年金の月給の上限が68万円に上がる分を直す' },
  { from: '2027-09-01', slugs: ['jikyu'], todo: '令和9年度の最低賃金（額と発効日）を都道府県ごとに直す' },
  { from: '2027-10-01', slugs: ['kabe', 'shien'], todo: '社会保険に入る会社の人数（36人以上）と、給付金の所得の基準を直す' },
  { from: '2027-12-01', slugs: ['shinkoku', 'jigyo', 'shohinouzei', 'entai', 'yakudoshi'], todo: '2027年分の申告の日程と振替日、2028年の延滞税の率に直す。yakudoshi の画面のテストの決め打ちも直す' },
  { from: '2027-12-01', slugs: ['tochu', 'iryohi'], todo: '還付申告の例を2027年分（2032年12月31日まで）にし、さかのぼれる年の例（2022年分）を1年進める' },
  { from: '2027-12-01', slugs: ['gensenhyo', 'juminzei'], todo: '令和9年分の手引と様式で、源泉徴収票の欄の名前と出典・「2026年分」の書き方を直す（juminzei の「源泉徴収票から」の節も）' },
  { from: '2027-12-01', slugs: ['jigyo', 'shohinouzei', 'nencho'], todo: '冒頭や本文の「2026年分は2027年◯月◯日」の申告の日付を2027年分にする' },
  { from: '2027-12-01', slugs: ['jutaku', 'iryohi'], todo: '冒頭の「2026年に住み始めた人・2026年に払った医療費」の段落と例、jutaku の h1・description と入力欄の初めの年を2027年分にする' },
  { from: '2027-12-01', slugs: ['furusato'], todo: '「2026年に寄附した人が、年明けにすること」と「控除されたかを確かめる」の節、締め切りの表を2027年の寄附の分に直す' },
  { from: '2027-12-01', slugs: ['wareki'], todo: '「2027年の年齢早見表」の h1・description・FAQの例と NENREI_YEAR（generators.mjs）を2028年にする' },
  { from: '2027-12-01', slugs: ['sekki'], todo: '本文と早見表の2027年（generators.mjs の sekki、page の説明と title）を2028年に直す' },
  { from: '2028-01-01', slugs: ['nenshu', 'shotokuzei', 'juminzei', 'yoteinozei'], todo: '2028年分からの基礎控除と、予定納税の日程を直す' },
  { from: '2028-04-01', slugs: ['izoku', 'kakyu', 'bunkatsu'], todo: '遺族厚生年金と加給年金の見直し。bunkatsu の「2年以内」の説明を短くする' },
];
/** その日（YYYY-MM-DD）までに時期が来たもの。 */
export const due = (today, list = yotei) => list.filter((y) => y.from <= today);
