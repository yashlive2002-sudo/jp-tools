// _site を /jp-tools/ 配下で配信し、実際のブラウザで各ページを開いて動作を確かめる。
// 使い方: node scripts/smoke.mjs [スクリーンショットの保存先フォルダ]
import http from 'node:http';
import { readFileSync, existsSync, statSync, mkdirSync } from 'node:fs';
import { join, extname, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { site, tools, noShare } from '../site.config.mjs';
import { guides } from '../guides.config.mjs';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const root = join(dirname(fileURLToPath(import.meta.url)), '..', '_site');
const basePath = new URL(site.baseUrl + '/').pathname.replace(/\/+$/, '/');
const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.xml': 'application/xml', '.txt': 'text/plain', '.png': 'image/png', '.json': 'application/json' };
const shots = process.argv[2];
if (shots) mkdirSync(shots, { recursive: true });

const server = http.createServer((req, res) => {
  let p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  if (!p.startsWith(basePath)) { res.writeHead(404).end(); return; }
  p = join(root, p.slice(basePath.length));
  if (existsSync(p) && statSync(p).isDirectory()) p = join(p, 'index.html');
  if (!existsSync(p)) { res.writeHead(404).end('404'); return; }
  // 同じファイルを何百回も読み直さないように、ブラウザに覚えさせる（_site は検査中に変わらない）
  res.writeHead(200, { 'cache-control': 'max-age=600', 'content-type': types[extname(p)] || 'application/octet-stream' }).end(readFileSync(p));
}).listen(0);
const origin = `http://127.0.0.1:${server.address().port}${basePath}`;

// ページごとの操作と、結果に含まれるべき文字列。
const scenarios = {
  '': async (pg) => {
    const names = () => pg.$$eval('.card:not([hidden]) strong', (els) => els.map((e) => e.textContent).join('/'));
    const month = await pg.evaluate(() => new Date().getMonth() + 1), season = await pg.$$eval('#season > div:not([hidden])', (els) => els.map((e) => e.innerText));
    if (season.length !== 1 || !season[0].startsWith(`${month}月に`)) throw new Error(`今月の案内が出ない: ${season}`);
    await pg.fill('#find', 'ローン　繰上');
    if (await pg.isVisible('#season')) throw new Error('検索中に月の案内が残る');
    if (!(await names()).startsWith('繰上返済')) throw new Error(`検索の結果が違う: ${await names()}`);
    await pg.fill('#find', '引越し');
    if (!(await names()).includes('持ち物リスト')) throw new Error('「引越し」で見つからない');
    await pg.fill('#find', '年金');
    if ((await pg.evaluate(() => [...document.querySelectorAll('main section .card')].filter((c) => c.offsetParent).sort((a, b) => a.getBoundingClientRect().top - b.getBoundingClientRect().top)[0].textContent)).startsWith('年金はいくら') === false) throw new Error('題名に合うツールが先頭に出ない');
    await pg.fill('#find', '月給20万');
    if (!(await names()).includes('給料の手取り計算') || await pg.isVisible('#near')) throw new Error('「月給20万」で見つからない');
    await pg.fill('#find', '年金 zzzz');
    if (!(await pg.isVisible('#near'))) throw new Error('近いものを出していることの案内が出ない');
    await pg.fill('#find', 'zzz');
    if (await names() || !(await pg.isVisible('#none'))) throw new Error('見つからないときの案内が出ない');
    await pg.fill('#find', '');
    if ((await names()).split('/').length < tools.length) throw new Error('検索を消しても全ツールが戻らない');
  },
  'days#big': async (pg) => { await pg.click('[data-tab="add"]'); await pg.fill('#n', '99999999999'); return '0〜1,000,000の整数'; },
  wareki: async (pg) => { await pg.fill('#sy', '2019'); await pg.fill('#sm', '5'); await pg.fill('#sd', '1'); return '令和元年5月1日'; },
  'wareki#birth': async (pg) => { await pg.click('[data-tab="birth"]'); await pg.selectOption('#bera', '平成'); await pg.fill('#by', '2'); await pg.fill('#bm', '4'); await pg.fill('#bd', '1'); return '1990年4月1日／平成2年4月1日'; },
  // 最初は今年の和暦が出る。タブを替えたり年を消したりしたら、前の答えを残さない
  'wareki#tab': async (pg) => {
    const text = () => pg.textContent('#out');
    if (!/^[^\d]+\d+年$/.test(await text())) return `最初に今年の和暦が出ない: ${await text()}`;
    await pg.click('[data-tab="birth"]'); if (/\d/.test(await text())) return '前のタブの答えが残っている';
    await pg.click('[data-tab="s2w"]'); await pg.fill('#sy', ''); return '年を入力すると';
  },
  'wareki#overflow': async (pg) => { await pg.click('[data-tab="w2s"]'); await pg.selectOption('#era', '平成'); await pg.fill('#wy', '32'); return '今の書き方では 令和2年 にあたります'; },
  'wareki#year': async (pg) => { await pg.click('[data-tab="birth"]'); await pg.fill('#by', '2012'); return '4月2日〜12月31日生まれは'; },
  'wareki#grade': async (pg) => { await pg.click('[data-tab="grade"]'); await pg.fill('#fy', '2026'); return '2019年4月2日〜2020年4月1日'; },
  days: async (pg) => {
    const rows = await pg.$$eval('#from-today tbody tr', (els) => els.map((e) => e.textContent));
    const yd = await pg.textContent('#yearday');
    if (!/\d{4}年の\d+日目です。大みそかまで残り\d+日/.test(yd)) throw new Error(`何日目が出ない: ${yd}`);
    if (rows.length !== 15 || !rows.some((t) => /^100日\d{4}年/.test(t))) throw new Error(`今日からの早見表が出ない: ${rows.length}行`);
    await pg.fill('#a', '2026-01-01'); await pg.fill('#b', '2026-12-31'); return '364日';
  },
  eigyobi: async (pg) => { await pg.fill('#a', '2026-05-01'); await pg.fill('#b', '2026-05-31'); return '18営業日'; },
  'eigyobi#own': async (pg) => { await pg.click('#tool summary >> nth=1'); await pg.fill('#own', '8/13〜8/16 お盆'); await pg.fill('#a', '2026-08-01'); await pg.fill('#b', '2026-08-31'); return '18営業日'; },
  'eigyobi#teikyu': async (pg) => { await pg.click('#tool summary >> nth=0'); for (const s of ['#sat', '#sun', '#hol']) await pg.uncheck(s); await pg.check('#w3'); await pg.fill('#a', '2026-08-01'); await pg.fill('#b', '2026-08-31'); return '27営業日'; },
  'eigyobi#add': async (pg) => { await pg.click('[data-tab="add"]'); await pg.fill('#c', '2026-09-18'); await pg.fill('#n', '1'); return '2026年9月24日（木）'; },
  age: async (pg) => { await pg.fill('#birth', '2000-04-02'); await pg.fill('#on', '2026-04-02'); return '満26歳'; },
  'age#hatachi': async (pg) => { await pg.fill('#birth', '2006-04-02'); return '2027年1月（目安）'; },
  'taishoku#same': async (pg) => { await pg.fill('#man', '400'); await pg.check('#same'); await pg.fill('#s1from', '2017-04-01'); await pg.fill('#s1to', '2026-03-31'); await pg.fill('#s2man', '180'); await pg.fill('#s2from', '2019-04-01'); await pg.fill('#s2to', '2026-07-31'); return '2か所の合計 5,800,000円'; },
  taishoku: async (pg) => { await pg.fill('#man', '800'); await pg.fill('#years', '10'); await pg.fill('#months', '2'); return '手取り 7,728,110円'; },
  'taishoku#mixed': async (pg) => { await pg.fill('#man', '1500'); await pg.check('#officer'); await pg.check('#same'); await pg.fill('#s1from', '2022-05-01'); await pg.fill('#s1to', '2026-05-31'); await pg.fill('#s2man', '500'); await pg.fill('#s2from', '2022-08-01'); await pg.fill('#s2to', '2026-05-31'); return '16,500,000円'; },
  'renritsu#wide': async (pg) => { await pg.fill('#a00', '9999999'); await pg.fill('#a01', '9999998'); await pg.fill('#a10', '9999997'); await pg.fill('#a11', '1234567'); return 'x ＝'; },
  'taishoku#zero': async (pg) => { await pg.fill('#man', '2000'); await pg.fill('#years', '38'); return '税金はかかりません'; },
  'taishoku#short': async (pg) => { await pg.fill('#man', '800'); await pg.fill('#years', '4'); await pg.fill('#months', '2'); return '4,500,000円'; },
  'taishoku#past': async (pg) => { await pg.fill('#man', '2000'); await pg.check('#past'); await pg.fill('#year', '2030'); await pg.fill('#from', '1995-04-01'); await pg.fill('#to', '2030-03-31'); await pg.selectOption('#pkind', 'dc'); await pg.fill('#pyear', '2027'); await pg.fill('#pman', '500'); await pg.fill('#pfrom', '2010-04-01'); await pg.fill('#pto', '2027-03-31'); return '手取り 19,462,933円'; },
  'taishoku#past2': async (pg) => { await pg.fill('#man', '1000'); await pg.check('#past'); await pg.fill('#year', '2030'); await pg.fill('#from', '2012-04-01'); await pg.fill('#to', '2030-03-31'); await pg.selectOption('#pkind', 'company'); await pg.fill('#pyear', '2022'); await pg.fill('#pman', '600'); await pg.fill('#pfrom', '2010-04-01'); await pg.fill('#pto', '2022-03-31'); await pg.check('#past2'); await pg.selectOption('#qkind', 'dc'); await pg.fill('#qyear', '2027'); await pg.fill('#qman', '200'); await pg.fill('#qfrom', '2015-04-01'); await pg.fill('#qto', '2027-03-31'); return '5,200,000円'; },
  'taishoku#err': async (pg) => { await pg.fill('#years', '0'); await pg.fill('#months', ''); return '勤続期間を入れてください'; },
  shitsugyo: async () => '総額の目安 519,750円',
  'shitsugyo#kaiko': async (pg) => { await pg.selectOption('#reason', 'kaiko'); await pg.fill('#age', '50'); await pg.selectOption('#period', '4'); await pg.fill('#man', '40'); return '330日分'; },
  'shitsugyo#date': async (pg) => { await pg.fill('#applied', '2027-01-12'); return '2027年2月19日（金）から'; },
  'shitsugyo#senior': async (pg) => { await pg.fill('#age', '66'); return '50日分（高年齢求職者給付金の一時金）'; },
  'shitsugyo#none': async (pg) => { await pg.selectOption('#period', '0'); return '原則として受給できません'; },
  zangyo: async () => '45,925円',
  'zangyo#rei': async (pg) => { const empty = async (...ids) => { for (const id of ids) if ((await pg.inputValue(id)) !== '') throw new Error(`例の数字が残っている: ${id}`); }; await pg.fill('#holiday', '8'); await empty('#over'); return '残業代'; },
  'zangyo#night': async (pg) => { await pg.fill('#over', '70'); await pg.fill('#night', '10'); return '残業代 169,923円'; },
  'zangyo#hourly': async (pg) => { await pg.click('[data-tab="hourly"]'); return '30,000円'; },
  nenkin: async (pg) => { await pg.selectOption('#sy', '70'); return '81歳11か月'; },
  'nenkin#early': async (pg) => { await pg.fill('#kosei', '100'); await pg.selectOption('#sy', '60'); return '80歳10か月'; },
  'nenkin#old': async (pg) => { await pg.selectOption('#sy', '60'); await pg.selectOption('#born', 'old'); return '30.0%減'; },
  'nenkin#err': async (pg) => { await pg.selectOption('#sy', '65'); await pg.selectOption('#sm', '3'); return '66歳0か月から'; },
  yakudoshi: async (pg) => { await pg.fill('#by', '1986'); return '2027年は数え42歳：本厄（大厄）'; },
  'yakudoshi#female': async (pg) => { await pg.selectOption('#bera', '平成'); await pg.fill('#by', '7'); await pg.check('[value="female"]'); return '2027年は数え33歳：本厄（大厄）'; },
  'yakudoshi#choju': async (pg) => { await pg.click('[data-tab="choju"]'); await pg.selectOption('#bera', '昭和'); await pg.fill('#by', '42'); return '次は還暦2027年'; },
  'yakudoshi#err': async (pg) => { await pg.selectOption('#bera', '平成'); await pg.fill('#by', '32'); return '平成の期間にありません'; },
  mojisu: async (pg) => { await pg.fill('#text', 'あいう えお'); return null; },
  romaji: async () => '姓 SATO',
  'romaji#long': async (pg) => { await pg.fill('#sei', 'おおの'); await pg.fill('#mei', 'じゅんいちろう'); return '名 JUNICHIRO'; },
  'romaji#text': async (pg) => { await pg.click('[data-tab="text"]'); await pg.check('#upper'); return 'TOUKYOUTO SHINJUKUKU'; },
  'romaji#err': async (pg) => { await pg.fill('#sei', '佐藤'); return '漢字は変換できません'; },
  tedori: async (pg) => { await pg.fill('#pay', '300000'); await pg.selectOption('#pref', '東京都'); await pg.selectOption('#year', '2026'); return '手取り 249,590円'; },
  'tedori#unit': async (pg) => { // 「30」と入れたときだけ、直すボタンを出す。打つ途中では出さない
    await pg.selectOption('#year', '2026');
    await pg.fill('#pay', '30'); await pg.waitForTimeout(200); await pg.fill('#pay', '310000'); await pg.waitForTimeout(1100);
    if (await pg.locator('.unit-slip').count()) throw new Error('打つ途中の数で注意が出ている');
    await pg.fill('#pay', '30'); await pg.waitForSelector('.unit-slip');
    if (!(await pg.textContent('#out')).includes('月給は円で入れてください')) throw new Error('手取りがマイナスのまま出ている');
    await pg.click('.unit-slip button'); if (await pg.locator('.unit-slip').count()) throw new Error('注意が消えない');
    return '額面 300,000円'; },
  'sozoku#unit': async (pg) => { await pg.fill('#estate', '80000000'); await pg.waitForSelector('.unit-slip'); await pg.click('text=8,000万円に直す'); return '175万円'; },
  'genka#small': async (pg) => { await pg.fill('#cost', '1'); return '2円以上の整数で'; },
  'nenkinzei#empty': async (pg) => { await pg.fill('#income', ''); return '年金の額を入れてください'; },
  'tedori#40': async (pg) => { await pg.fill('#pay', '300000'); await pg.selectOption('#age', '40to64'); await pg.selectOption('#year', '2026'); await pg.fill('#jumin', '10000'); return '17,205円'; },
  // 健康保険組合：同じ4.5%でも、本人負担の率なら13,500円、全体の率なら6,750円。取り違えには注意が出る
  'tedori#kumiai': async (pg) => { await pg.selectOption('#hoken', 'kumiai'); await pg.selectOption('#year', '2026'); await pg.fill('#kRate', '4.5'); return '13,500円'; },
  'tedori#kumiai-total': async (pg) => { await pg.selectOption('#hoken', 'kumiai'); await pg.selectOption('#age', '40to64'); await pg.check('#basisTotal'); await pg.fill('#kRate', '9'); await pg.fill('#kKaigo', '1.8'); return '本人負担 5.4%'; },
  'tedori#kumiai-low': async (pg) => { await pg.selectOption('#hoken', 'kumiai'); await pg.check('#basisTotal'); await pg.fill('#kRate', '4.5'); return '全体の率としては低めです'; },
  'tedori#kumiai-err': async (pg) => { await pg.selectOption('#hoken', 'kumiai'); await pg.fill('#kRate', '9'); return '「全体の率」を選んでください'; },
  juminzei: async () => '175,500円',
  'juminzei#june': async () => '14,900円',
  'juminzei#elder': async (pg) => { await pg.fill('#man', '500'); await pg.click('summary'); await pg.fill('#elderHome', '1'); return '191,500円'; },
  'juminzei#gensenhyo': async (pg) => { await pg.fill('#man', '500'); await pg.fill('#shakai', '750000'); return '240,500円'; },
  'juminzei#zero': async (pg) => { await pg.fill('#man', '100'); return '住民税はかかりません'; },
  'juminzei#shakai': async (pg) => { await pg.fill('#shakai', '700000'); return '（入力した額）'; },
  nenshu: async (pg) => { await pg.fill('#man', '500'); await pg.click('summary'); return '3,942,268円'; },
  'nenshu#spouse': async (pg) => { await pg.fill('#man', '500'); await pg.check('#spouse'); return '3,994,668円'; },
  'nenshu#bonus': async (pg) => { await pg.fill('#bonus', '100'); return '3,922,844円'; },
  'nenshu#need': async (pg) => { await pg.click('[data-tab="need"]'); await pg.selectOption('#unit', 'year'); await pg.fill('#want', '300'); return '年収 約378万円'; },
  'nenshu#err': async (pg) => { await pg.fill('#man', '2001'); return '100万円〜2,000万円'; },
  'nenshu#kojo': async (pg) => { await pg.fill('#man', '900'); await pg.click('summary'); await pg.fill('#teen', '1'); await pg.fill('#spousePay', '150'); await pg.fill('#lifeGeneral', '120000'); return '所得金額調整控除 50,000円'; },
  'nenshu#elder': async (pg) => { await pg.fill('#man', '500'); await pg.click('summary'); await pg.fill('#elderHome', '1'); return '4,023,368円'; },
  'nenshu#spouseOld': async (pg) => { await pg.fill('#man', '500'); await pg.check('#spouse'); await pg.click('summary'); await pg.check('#spouseOld'); return '4,008,468円'; },
  'nenshu#spouseOldOnly': async (pg) => { await pg.fill('#man', '500'); await pg.click('summary'); await pg.check('#spouseOld'); return '4,008,468円'; },
  'nenshu#ideco': async (pg) => { await pg.fill('#man', '500'); await pg.click('summary'); await pg.fill('#ideco', '240000'); return 'iDeCoで減る税金 年 36,200円、掛金を払った後は年 3,738,468円'; },
  'nenshu#kumiai': async (pg) => { await pg.selectOption('#hoken', 'kumiai'); await pg.fill('#man', '500'); await pg.fill('#kRate', '9.85'); await pg.check('#basisTotal'); return '3,942,268円'; },
  'nenshu#kumiai-err': async (pg) => { await pg.selectOption('#hoken', 'kumiai'); await pg.fill('#kRate', '9'); return '「全体の率」を選んでください'; },
  'nenshu#idecoMax': async (pg) => { await pg.click('summary'); await pg.fill('#ideco', '744001'); return '年74万4,000円'; },
  furusato: async (pg) => { await pg.fill('#man', '500'); return '上限の目安 約58,000円'; },
  'furusato#family': async (pg) => { await pg.fill('#man', '700'); await pg.check('#spouse'); await pg.click('summary'); await pg.fill('#student', '1'); return '上限の目安 約75,000円'; },
  'furusato#gift': async (pg) => { await pg.fill('#man', '500'); await pg.fill('#gift', '100000'); return '上限を超えています'; },
  'furusato#edge': async (pg) => { await pg.fill('#man', '677'); return '税率の区分が下がる'; },
  'furusato#zero': async (pg) => { await pg.fill('#man', '100'); return '控除を受けられない見込み'; },
  'furusato#err': async (pg) => { await pg.fill('#man', '2001'); return '100万円〜2,000万円'; },
  jikyu: async (pg) => { await pg.fill('#hourly', '1200'); await pg.fill('#hpd', '8'); await pg.fill('#days', '20'); return '月給 192,000円'; },
  'jikyu#monthly': async (pg) => { await pg.click('[data-tab="monthly"]'); await pg.selectOption('#unit', 'year'); await pg.fill('#days', '250'); await pg.fill('#monthly', '180000'); return '時給 1,080円'; },
  'jikyu#annual': async (pg) => { await pg.click('[data-tab="annual"]'); await pg.fill('#annual', '4000000'); await pg.fill('#bonus', '1000000'); return '月給 250,000円'; },
  'jikyu#min': async (pg) => { await pg.fill('#hourly', '1200'); await pg.selectOption('#pref', '東京都'); return '下回っています'; },
  loan: async (pg) => { await pg.fill('#man', '3000'); await pg.fill('#rate', '1.5'); await pg.fill('#years', '35'); await pg.click('summary'); return '毎月 91,855円'; },
  'loan#gankin': async (pg) => { await pg.selectOption('#method', 'gankin'); return '毎月 108,928円'; },
  'loan#bonus': async (pg) => { await pg.fill('#bonus', '600'); await pg.fill('#income', '500'); return 'さらに 110,487円'; },
  'loan#max': async (pg) => { await pg.click('[data-tab="max"]'); await pg.fill('#budget', '100000'); return '約3,266万円'; },
  'loan#err': async (pg) => { await pg.fill('#months', '5'); await pg.fill('#bonus', '600'); return '6か月単位'; },
  kuriage: async (pg) => { await pg.fill('#fee', '5500'); return '436,952円の得'; },
  'kuriage#gankin': async (pg) => { await pg.selectOption('#method', 'gankin'); return '1年早く'; },
  'kuriage#err': async (pg) => { await pg.fill('#amount', '2500'); return '残高より少なく'; },
  shohizei: async (pg) => { await pg.fill('#excl', '980'); await pg.selectOption('#rate', '8'); return '税込 1,058円'; },
  'shohizei#paste': async (pg) => { await pg.evaluate(() => { const d = new DataTransfer(); d.setData('text/plain', '１万5,000円'); document.querySelector('#excl').dispatchEvent(new ClipboardEvent('paste', { clipboardData: d, bubbles: true, cancelable: true })); }); await pg.selectOption('#rate', '10'); return '税込 16,500円'; },
  'shohizei#incl': async (pg) => { await pg.click('[data-tab="incl"]'); await pg.fill('#incl', '1000'); await pg.selectOption('#rate', '10'); return '税抜 910円'; },
  'shohizei#mix': async (pg) => { await pg.click('[data-tab="mix"]'); return '合計 1,961円'; },
  'shohizei#food': async (pg) => { await pg.click('[data-tab="food"]'); await pg.fill('#food', '54000'); return '3,500円安くなる計算'; },
  'shohizei#one': async (pg) => { await pg.fill('#excl', '88'); await pg.selectOption('#rate', '1'); return '税込 88円'; },
  'percent#tabkey': async (pg) => { await pg.focus('[data-tab]'); await pg.keyboard.press('ArrowRight'); const ok = await pg.evaluate(() => { const t = document.querySelectorAll('[role=tab]'); return t[1].getAttribute('aria-selected') === 'true' && document.activeElement === t[1]; }); if (!ok) throw new Error('矢印キーでタブが切り替わらない'); return ''; },
  percent: async (pg) => { await pg.fill('#part', '38'); await pg.fill('#whole', '50'); return '76%'; },
  'percent#of': async (pg) => { await pg.click('[data-tab="of"]'); await pg.fill('#base', '3'); await pg.fill('#pct', '10'); return '0.3'; },
  'percent#off': async (pg) => { await pg.click('[data-tab="off"]'); await pg.fill('#price', '10000'); await pg.selectOption('#unit', 'wari'); await pg.fill('#rate1', '2'); await pg.fill('#rate2', '1'); return '7,200円'; },
  'percent#orig': async (pg) => { await pg.click('[data-tab="orig"]'); await pg.fill('#after', '1683'); await pg.fill('#rate1', '15'); return '1,980円'; },
  'percent#tax': async (pg) => { await pg.click('[data-tab="tax"]'); await pg.fill('#taxPrice', '101'); await pg.selectOption('#taxRate', '8'); await pg.fill('#rate1', '30'); return '税込 75円〜76円'; },
  'percent#change': async (pg) => { await pg.click('[data-tab="change"]'); await pg.fill('#from', '80'); await pg.fill('#to', '100'); return '25%増'; },
  tsubo: async (pg) => { await pg.fill('#val', '10'); await pg.selectOption('#from', 'tsubo'); return '約33.06㎡'; },
  'tsubo#jo': async (pg) => { await pg.fill('#val', '6'); await pg.selectOption('#from', 'jo'); await pg.selectOption('#jo', 'edoma'); return '約9.29㎡'; },
  'tsubo#rect': async (pg) => { await pg.click('[data-tab="rect"]'); await pg.fill('#len', '3.6'); await pg.fill('#wid', '2.7'); return '6畳まで'; },
  'tsubo#price': async (pg) => { await pg.click('[data-tab="price"]'); await pg.fill('#price', '1000000'); await pg.fill('#parea', '30'); return '302,500円'; },
  shaku: async (pg) => { await pg.fill('#val', '1'); await pg.selectOption('#from', 'ken'); return '約181.82 cm'; },
  'shaku#combo': async (pg) => { await pg.click('[data-tab="combo"]'); await pg.fill('#cshaku', '5'); await pg.fill('#csun', '3'); return '約160.61 cm'; },
  'shaku#kujira': async (pg) => { await pg.click('[data-tab="combo"]'); await pg.selectOption('#kind', 'kujira'); await pg.fill('#cshaku', '4'); await pg.fill('#csun', ''); return '約151.52 cm'; },
  'shaku#split': async (pg) => { await pg.click('[data-tab="split"]'); await pg.fill('#cm', '160'); return '5尺2寸8分'; },
  denki: async (pg) => { await pg.fill('#watts', '1200'); await pg.fill('#mins', '10'); await pg.fill('#price', '31'); return '1か月 186円'; },
  'denki#hours': async (pg) => { await pg.fill('#watts', '600'); await pg.fill('#hours', '8'); return '1か月 4,464円'; },
  'denki#taiki': async (pg) => { await pg.fill('#watts', '1'); await pg.fill('#price', '31'); return '1時間あたり：0.031円'; },
  'denki#year': async (pg) => { await pg.click('[data-tab="year"]'); await pg.fill('#akwh', '500'); await pg.fill('#bkwh', '300'); return '1年で6,200円安く'; },
  'denki#bill': async (pg) => { await pg.click('[data-tab="bill"]'); await pg.fill('#yen', '9300'); await pg.fill('#used', '300'); return '1kWhあたり 31円'; },
  shoyo: async () => '手取り 409,130円',
  'shoyo#kumiai': async (pg) => { await pg.selectOption('#hoken', 'kumiai'); await pg.selectOption('#year', '2026'); await pg.fill('#kRate', '4'); return '20,000円'; },
  'shoyo#kumiai-wait': async (pg) => { await pg.selectOption('#hoken', 'kumiai'); return '組合の健康保険料率を入れると'; },
  'shoyo#2027': async (pg) => { await pg.selectOption('#year', '2027'); await pg.fill('#pay', '0'); return '前月の給料がないため'; },
  'shoyo#prev': async (pg) => { await pg.click('summary'); await pg.fill('#prev', '50000'); await pg.selectOption('#year', '2026'); return '社会保険料を引いて 250,000円'; },
  sakanobori: async () => '戻る所得税 約15,290円',
  'sakanobori#rei': async (pg) => { const empty = async (...ids) => { for (const id of ids) if ((await pg.inputValue(id)) !== '') throw new Error(`例の数字が残っている: ${id}`); }; await pg.fill('#gensen', '80000'); await empty('#paid'); return '戻る所得税'; },
  'sakanobori#2024': async (pg) => { await pg.selectOption('#year', '2024'); await pg.fill('#gensen', '87200'); await pg.fill('#paid', '250000'); return '戻る所得税 約15,220円'; },
  'sakanobori#check': async (pg) => { await pg.fill('#kojo', '1530000'); return '写し間違いがないか'; },
  'sakanobori#none': async (pg) => { await pg.fill('#paid', '90000'); return '出し忘れた控除を入れてください'; },
  nenkinkyuyo: async () => '納める所得税 約37,300円',
  'nenkinkyuyo#small': async (pg) => { await pg.fill('#p1', '2400000'); await pg.fill('#kojo', '1370000'); await pg.fill('#g1', '11700'); await pg.fill('#np', '1300000'); return '年金とほかの所得の合計が20万円以下だから'; },
  'nenkinkyuyo#low': async (pg) => { await pg.fill('#p1', '900000'); await pg.fill('#kojo', '1370000'); await pg.fill('#g1', '0'); await pg.fill('#np', '2900000'); return '年金が400万円以下で、ほかの所得が20万円以下だから'; },
  'nenkinkyuyo#no': async (pg) => { await pg.selectOption('#adj', 'no'); await pg.fill('#p1', '800000'); await pg.fill('#g1', '20000'); await pg.fill('#np', '2000000'); await pg.fill('#ns', '70000'); return '戻る所得税 約20,000円'; },
  kakemochi: async () => '納める所得税 約2,500円',
  'kakemochi#example': async (pg) => {
    await pg.fill('#p1', '3100000');
    const t = await pg.textContent('#out');
    if (!t.includes('2枚目の支払金額、2枚目の源泉徴収税額は、例の数字のまま')) throw new Error(`例の数字の注意が出ない: ${t}`);
    await pg.fill('#kojo', '1500000'); await pg.fill('#g1', '27000'); await pg.fill('#p2', '500000');
    await pg.fill('#g2', '0');
    if ((await pg.textContent('#out')).includes('例の数字')) throw new Error('全部入れても注意が残る');
    return '確定申告';
  },
  'kakemochi#small': async (pg) => { await pg.fill('#p2', '200000'); await pg.fill('#g2', '0'); return '確定申告は、いりません'; },
  'kakemochi#student': async (pg) => { await pg.selectOption('#adj', 'no'); await pg.fill('#p1', '900000'); await pg.fill('#g1', '0'); await pg.evaluate(() => document.querySelectorAll('.tool details').forEach((d) => { d.open = true; })); await pg.check('#kinro'); return '戻る所得税 約14,700円'; },
  'kakemochi#kojo': async (pg) => { await pg.fill('#kojo', '400000'); return '基礎控除（104万円など）を含んだ額'; },
  juminshinkoku: async () => '市区町村に、住民税の申告をします',
  'juminshinkoku#none': async (pg) => { await pg.selectOption('#other', 'no'); return '住民税の申告は、いりません'; },
  'juminshinkoku#jigyo': async (pg) => { await pg.selectOption('#kind', 'jigyo'); await pg.check('#tax'); return '税務署に、確定申告をします'; },
  'juminshinkoku#nenkin': async (pg) => { await pg.selectOption('#kind', 'nenkin'); await pg.selectOption('#other', 'no'); await pg.check('#add'); return '戻らないなら市区町村へ'; },
  junkakutei: async (pg) => { await pg.fill('#d', '2026-08-15'); return '2026年12月15日'; },
  'junkakutei#both': async (pg) => { await pg.fill('#d', '2027-01-20'); await pg.check('#unfiled'); return '2026年分と2027年分の2つ'; },
  'junkakutei#check': async (pg) => { await pg.selectOption('#kyuyo', 'one'); return '確かめます'; },
  nenkinhyo: async () => '所得税と社会保険料を引いた額',
  'nenkinhyo#jumin': async (pg) => { await pg.fill('#shiharai', '2600000'); await pg.fill('#gensen', '13273'); await pg.fill('#shakai', '200000'); await pg.fill('#jumin', '60000'); return '2,326,727円'; },
  'nenkinhyo#over': async (pg) => { await pg.fill('#shiharai', '4500000'); await pg.fill('#gensen', '120000'); return '400万円を超えています'; },
  kanpu: async () => '戻る所得税',
  'kanpu#rei': async (pg) => { const empty = async (...ids) => { for (const id of ids) if ((await pg.inputValue(id)) !== '') throw new Error(`例の数字が残っている: ${id}`); }; await pg.fill('#shiharai', '4000000'); await empty('#paid', '#furusato', '#nshakai'); return '戻る所得税'; },
  'kanpu#loan': async (pg) => { await pg.evaluate(() => document.querySelectorAll('.tool details').forEach((d) => { d.open = true; })); await pg.fill('#loan', '300000'); return '引かれた所得税の全部が戻る'; },
  'kanpu#check': async (pg) => { await pg.fill('#gensen', '191600'); return '写し間違いがないか'; },
  'kanpu#blank': async (pg) => { await pg.fill('#ato', ''); return '両方入れるか'; },
  'kanpu#family': async (pg) => { await pg.evaluate(() => document.querySelectorAll('.tool details').forEach((d) => { d.open = true; })); await pg.selectOption('#spouse', '1'); await pg.fill('#npo', '30000'); return '税額控除'; },
  'kanpu#nenkin': async (pg) => { await pg.selectOption('#who', 'nenkin'); if ((await pg.innerText('#out')).includes('上限を超えて')) throw new Error('年金の例で、ふるさと納税が上限をこえている'); return '年金の所得'; },
  'kanpu#nenkin-due': async (pg) => { await pg.selectOption('#who', 'nenkin'); await pg.fill('#gensen', '0'); await pg.fill('#paid', '0'); await pg.fill('#furusato', '0'); return '申告しなくてかまいません'; },
  yachin: async () => '増える税金 約',
  'yachin#loss': async (pg) => { await pg.fill('#interest', '100'); await pg.fill('#land', '30'); return '安くなる税金 約'; },
  'yachin#land': async (pg) => { await pg.click('[data-tab="direct"]'); await pg.fill('#interest', '90'); await pg.fill('#land', '90'); return '給料からは引けません'; },
  'yachin#small': async (pg) => { await pg.fill('#months', '6'); await pg.fill('#kanri', '10'); return '住民税の申告は必要です'; },
  shokyu: async () => '257,500円',
  'shokyu#next': async (pg) => { await pg.click('[data-tab="next"]'); await pg.fill('#price', '4'); return '260,000円'; },
  'shokyu#amount': async (pg) => { await pg.click('[data-tab="amount"]'); await pg.fill('#amount', '-10000'); return '240,000円'; },
  kifu: async () => '所得税が約11,400円安くなります',
  'kifu#rei': async (pg) => { const empty = async (...ids) => { for (const id of ids) if ((await pg.inputValue(id)) !== '') throw new Error(`例の数字が残っている: ${id}`); }; await pg.fill('#seito', '10000'); await empty('#npo'); return '政党'; },
  'kifu#mix': async (pg) => { await pg.click('[data-tab="slip"]'); await pg.fill('#shotoku', '14000000'); await pg.fill('#kojo', '2000000'); await pg.fill('#seito', '100000'); await pg.fill('#npo', '30000'); return '種類ごとに分けて選ぶと得です'; },
  'kifu#other': async (pg) => { await pg.fill('#npo', ''); await pg.fill('#other', '265000'); return '263,000円'; },
  'kifu#low': async (pg) => { await pg.fill('#man', '100'); return '安くなる所得税はありません'; },
  reform: async () => '所得税が200,000円安くなります',
  'reform#rei': async (pg) => { const empty = async (...ids) => { for (const id of ids) if ((await pg.inputValue(id)) !== '') throw new Error(`例の数字が残っている: ${id}`); }; await pg.fill('#barrier', '100'); await empty('#energy', '#other'); return 'バリアフリー'; },
  'reform#solar': async (pg) => { await pg.fill('#energy', '400'); await pg.check('#solar'); await pg.fill('#other', ''); return '所得税が375,000円安くなります'; },
  'reform#min': async (pg) => { await pg.fill('#energy', '50'); return '控除の対象外です'; },
  'reform#loan': async (pg) => { await pg.click('details summary'); await pg.fill('#loan', '1000'); await pg.fill('#other', '1000'); return '住宅ローン控除のほうが多くなります'; },
  'reform#tax': async (pg) => { await pg.fill('#tax', '10'); return '所得税が100,000円安くなります'; },
  'reform#shin': async (pg) => { await pg.click('[data-tab="shin"]'); await pg.fill('#tax', '30'); return '153,000円'; },
  'jutaku#zokai': async (pg) => { await pg.selectOption('#house', 'zokai'); return '10年間で 約'; },
  'jutaku#kaitori': async (pg) => { await pg.selectOption('#house', 'kaitori'); await pg.selectOption('#kind', 'other'); return '1年の上限 14万円'; },
  jutaku: async () => '1年の上限 14万円（借入限度額 2,000万円）',
  'jutaku#other': async (pg) => { await pg.selectOption('#kind', 'other'); return '控除の対象外です'; },
  'jutaku#tax': async (pg) => { await pg.selectOption('#kind', 'zeh'); await pg.fill('#tax', '10'); return '13年間で 約130万円'; },
  zaishoku: async (pg) => { await pg.fill('#kosei', '15'); await pg.fill('#pay', '50'); await pg.fill('#bonus', '120'); return '厚生年金は月 100,000円'; },
  'zaishoku#example': async (pg) => { await pg.fill('#kosei', '15'); await pg.fill('#pay', '50'); return '直近1年のボーナス（180万円）は、例の数字のままです'; },
  izoku: async () => '1か月 約',
  'izoku#none': async (pg) => { await pg.selectOption('#type', 'kokunen'); await pg.fill('#children', '0'); return '受け取れる年金はありません'; },
  shogai: async (pg) => { await pg.selectOption('#type', 'kokunen'); return '1年で 約847,300円'; },
  'shogai#3': async (pg) => { await pg.selectOption('#grade', '3'); return '最低保障額'; },
  gakureki: async () => '大学 卒業は 令和8年3月',
  'gakureki#s': async (pg) => { await pg.fill('#birth', '2000-05-01'); await pg.selectOption('#era', 's'); await pg.fill('#wait', '1'); return '大学 卒業は 2024年3月'; },
  'gakureki#mikomi': async (pg) => {
    // 今の年度に大学4年の人（4月始まり）。日付が進んでも同じ確認になる
    const t = new Date(Date.now() + 9 * 3600e3), fy = t.getUTCFullYear() - (t.getUTCMonth() < 3 ? 1 : 0);
    await pg.fill('#birth', `${fy - 22}-05-01`); await pg.selectOption('#era', 's');
    return `大学 卒業見込みは ${fy + 1}年3月`;
  },
  alcohol: async () => '純アルコール 約40g',
  'alcohol#rei': async (pg) => { const empty = async (...ids) => { for (const id of ids) if ((await pg.inputValue(id)) !== '') throw new Error(`例の数字が残っている: ${id}`); }; await pg.click('.tool details summary'); await pg.fill('#ml', '500'); await empty('#n1'); return '純アルコール 約20g'; },
  hayasa: async () => '4時間13分10秒',
  'hayasa#speed': async (pg) => { await pg.click('[data-tab="speed"]'); return '時速 10.549km'; },
  'hayasa#dist': async (pg) => { await pg.click('[data-tab="dist"]'); return '40km'; },
  shotokuzei: async (pg) => { await pg.click('[data-tab="kazei"]'); await pg.fill('#kazei', '7000000'); return '所得税 994,400円'; },
  'shotokuzei#s': async (pg) => { await pg.fill('#shotoku', '500'); await pg.fill('#kojo', '100'); return '3,330,000円'; },
  nenkinzei: async (pg) => { await pg.fill('#income', '150'); return '税金はかかりません'; },
  'nenkinzei#both': async (pg) => { await pg.fill('#income', '200'); await pg.fill('#salary', '240'); await pg.fill('#shakai', '40'); await pg.fill('#withheld', '11700'); return '確定申告で納める所得税 約37,300円'; },
  'nenkinzei#350': async (pg) => { await pg.fill('#income', '350'); return '2,350,000円'; },
  risoku: async () => '税引き後の利息 7,969円',
  menseki: async () => '80㎠',
  'menseki#cyl': async (pg) => { await pg.selectOption('#shape', 'cylinder'); await pg.selectOption('#unit', 'm'); return '2,513.27㎥'; },
  hiritsu: async () => '□ ＝ 15',
  'hiritsu#simple': async (pg) => { await pg.click('[data-tab="simple"]'); await pg.fill('#total', '1000'); return '16：9'; },
  'hiritsu#scale': async (pg) => { await pg.click('[data-tab="scale"]'); return '実際は 1km'; },
  'hiritsu#scale2': async (pg) => { await pg.click('[data-tab="scale"]'); await pg.selectOption('#want', 'scale'); return '縮尺 1：25,000'; },
  timer: async (pg) => { await pg.fill('#m', '0'); await pg.fill('#s', '1'); await pg.click('#go'); await pg.waitForFunction(() => document.querySelector('#out').textContent.includes('時間です'), null, { timeout: 4000 }); return '時間です'; },
  'timer#awake': async (pg) => {
    await pg.evaluate(() => { window.locks = []; Object.defineProperty(navigator, 'wakeLock', { configurable: true, value: { request: async () => { const l = new EventTarget(); l.released = false; l.release = async () => { l.released = true; l.dispatchEvent(new Event('release')); }; window.locks.push(l); return l; } } }); });
    await pg.click('#go'); await pg.waitForFunction(() => window.locks.length === 1); await pg.click('#go');
    await pg.waitForFunction(() => window.locks[0].released); await pg.click('#go'); await pg.waitForFunction(() => window.locks.length === 2 && !window.locks[1].released); await pg.click('#reset');
    await pg.waitForFunction(() => window.locks[1].released); return null;
  },
  'timer#watch': async (pg) => { await pg.click('[data-tab="watch"]'); await pg.click('#go'); await pg.waitForTimeout(150); await pg.click('#lap'); await pg.click('#go'); if ((await pg.textContent('#face')) === '00:00.00' || !(await pg.textContent('#laps'))) throw new Error('ストップウォッチが進まない'); return null; },
  'timer#until': async (pg) => { await pg.click('[data-tab="until"]'); await pg.fill('#date', '2020-01-01'); return '過ぎてから'; },
  kuji: async (pg) => { await pg.click('#go'); return '6人の中から'; },
  nenga: async (pg) => { await pg.fill('#cards', '123456 佐藤さん\n234567 鈴木さん\n345678'); await pg.fill('#g3', '56、78'); return '当せん 2枚'; },
  'nenga#warn': async (pg) => { await pg.fill('#cards', '12345'); return '6けたでない数字がある行'; },
  'kuji#team': async (pg) => { await pg.click('[data-tab="team"]'); await pg.click('#go'); return '2組3人'; },
  'kuji#num': async (pg) => { await pg.click('[data-tab="num"]'); await pg.fill('#n', '101'); await pg.click('#go'); return '100個まで'; },
  qr: async () => '33×33マス（型番4）',
  'qr#card': async (pg) => {
    await pg.click('[data-tab="wifi"]'); await pg.fill('#pass', 'ｐａｓｓｗｏｒｄ');
    const warn = await pg.textContent('#warn'); if (!warn.includes('全角')) throw new Error(`全角の注意が出ない: ${warn}`);
    await pg.fill('#pass', 'abc<12345'); await pg.emulateMedia({ media: 'print' });
    const card = await pg.isVisible('#card'), faq = await pg.isVisible('.faq'); await pg.emulateMedia({ media: 'screen' });
    if (!card || faq) throw new Error(`カードだけが印刷されない: card=${card} faq=${faq}`);
    return pg.textContent('#card code >> nth=1').then((s) => (s === 'abc<12345' ? 'abc<12345' : s));
  },
  'qr#wifi': async (pg) => { await pg.click('[data-tab="wifi"]'); await pg.fill('#pass', ''); return 'パスワードを入れてください'; },
  kojinnenkin: async () => '96,000円',
  'kojinnenkin#empty': async (pg) => { await pg.fill('#paid', ''); return '払った保険料の総額を入れてください'; },
  'kojinnenkin#lump': async (pg) => { await pg.fill('#yearly', '100'); await pg.fill('#lump', '900'); return '手取りの目安'; },
  'kojinnenkin#nenkin': async (pg) => { await pg.selectOption('#kind', 'nenkin'); return '所得税の確定申告はいりません'; },
  'kojinnenkin#cross': async (pg) => { await pg.selectOption('#kind', 'nenkin'); await pg.fill('#income', '150'); return '住民税がかからない人から、かかる人に変わります'; },
  bunkatsu: async () => '月 約22,838円',
  'bunkatsu#san': async (pg) => { await pg.selectOption('#type', 'san'); await pg.fill('#date', '2026-05-10'); return '請求の期限は2031年5月10日'; },
  'bunkatsu#err': async (pg) => { await pg.fill('#ratio', '60'); return '0〜50の数字'; },
  tochu: async () => '戻る所得税 約28,560円',
  'tochu#hyo': async (pg) => { await pg.selectOption('#mode', 'hyo'); await pg.fill('#income', '2700000'); await pg.fill('#withheld', '60000'); await pg.fill('#shakai', '400000'); await pg.fill('#jibun', '100000'); return '戻る所得税 約46,300円'; },
  'tochu#zero': async (pg) => { await pg.selectOption('#mode', 'hyo'); await pg.fill('#withheld', '0'); return '申告しても戻りません'; },
  kunren: async () => '月 約110,000円',
  'kunren#fare': async (pg) => { await pg.fill('#self', '10'); return '交通費だけ'; },
  'kunren#ng': async (pg) => { await pg.fill('#assets', '301'); return '300万円を超えています'; },
  kafu: async () => '寡婦年金のほうが約',
  'kafu#64': async (pg) => { await pg.fill('#wy', '64'); await pg.fill('#wm', '8'); return '死亡一時金のほうが約'; },
  'kafu#other': async (pg) => { await pg.selectOption('#who', 'other'); return '夫を亡くした妻だけが対象'; },
  fukugyo: async () => '所得税の確定申告が必要です',
  'fukugyo#20': async (pg) => { await pg.fill('#sales', '30'); return '住民税の申告は必要です'; },
  'fukugyo#baito': async (pg) => { await pg.selectOption('#type', 'baito'); await pg.fill('#sales', '60'); return '増える給与所得'; },
  'fukugyo#modoru': async (pg) => { await pg.fill('#withheld', '51050'); return '戻る所得税'; },
  tokuji: async () => '月 38,930円',
  'tokuji#over': async (pg) => { await pg.fill('#salary', '7000000'); return '所得制限で止まります'; },
  'tokuji#tokusho': async (pg) => { await pg.selectOption('#kind', 'tokusho'); return '月 30,450円'; },
  'tokuji#shoji': async (pg) => { await pg.selectOption('#kind', 'shoji'); await pg.fill('#famSalary', '9000000'); return '同居の家族の所得が、限度額を超えています'; },
  shien: async () => '月 4,918円',
  'shien#menjo': async (pg) => { await pg.fill('#paid', '240'); await pg.fill('#exempt', '60'); return '月 4,281円'; },
  'shien#hosoku': async (pg) => { await pg.fill('#paid', '480'); await pg.fill('#pension', '876500'); return '月 2,810円'; },
  'shien#kazei': async (pg) => { await pg.uncheck('#hikazei'); return '対象になりません'; },
  'shien#shogai': async (pg) => { await pg.click('[data-tab="shogai"]'); await pg.selectOption('#grade', '1'); return '月 7,025円'; },
  'shien#izoku': async (pg) => { await pg.click('[data-tab="izoku"]'); await pg.selectOption('#kids', '3'); return '月 1,873円'; },
  dattai: async () => '申告すると戻る税金 約168,465円',
  'dattai#koku': async (pg) => { await pg.fill('#koseiMonths', '0'); await pg.fill('#kokuMonths', '24'); return '約215,040円'; },
  'dattai#10nen': async (pg) => { await pg.fill('#koseiMonths', '120'); return '受け取れません'; },
  kakyu: async () => '加給年金 年423,700円',
  'kakyu#kids': async (pg) => { await pg.fill('#spouse', ''); await pg.fill('#kids', '3'); return '加給年金 年568,900円'; },
  madoguchi: async () => '窓口負担は 2割',
  'madoguchi#3': async (pg) => { await pg.fill('#kazei', '150'); return '窓口負担は 3割'; },
  'madoguchi#child': async (pg) => { await pg.selectOption('#age', 'child'); return '窓口で 2,000円'; },
  nencho: async () => '約19,700円 戻る',
  kazokukojo: async () => '50,300円',
  'kazokukojo#shogai': async (pg) => { await pg.click('summary'); await pg.fill('#together', '1'); return '152,600円'; },
  'kazokukojo#over': async (pg) => { await pg.fill('#income', '800'); return '500万円を超えるため'; },
  'kazokukojo#free': async (pg) => { await pg.fill('#income', '209'); return '住民税は、かからない見込み'; },
  'kazokukojo#err': async (pg) => { await pg.fill('#child', '0'); return '子の人数を入れてください'; },
  shisetsu: async () => '61,500円',
  'shisetsu#savings': async (pg) => { await pg.fill('#savings', '600'); return '550万円をこえている'; },
  'shisetsu#roken': async (pg) => { await pg.selectOption('#kind', 'roken'); await pg.selectOption('#room', 'tashoPay'); await pg.fill('#income', '150'); return '月0.5万円上がる予定'; },
  'shisetsu#short': async (pg) => { await pg.selectOption('#use', 'short'); return '7日で 16,800円'; },
  'shisetsu#kazei': async (pg) => { await pg.selectOption('#home', 'kazei'); await pg.selectOption('#rate', '3'); return '約152,730円'; },
  'shisetsu#err': async (pg) => { await pg.fill('#days', '40'); return '日数は1〜31日'; },
  zasson: async () => '雑損控除の額は 1,444,000円',
  'zasson#rei': async (pg) => { const empty = async (...ids) => { for (const id of ids) if ((await pg.inputValue(id)) !== '') throw new Error(`例の数字が残っている: ${id}`); }; await pg.fill('#loss', '900000'); await empty('#expense', '#insurance'); return '雑損控除'; },
  'zasson#genmen': async (pg) => { await pg.check('#half'); return '災害減免法のほうが多く減ります'; },
  'zasson#carry': async (pg) => { await pg.fill('#loss', '8000000'); return '翌年以後に繰り越せます'; },
  'zasson#tonan': async (pg) => { await pg.selectOption('#cause', 'tonan'); await pg.fill('#loss', '100000'); await pg.fill('#expense', '0'); await pg.fill('#insurance', '0'); return '引ける額はありません'; },
  'zasson#err': async (pg) => { await pg.fill('#income', ''); return '所得金額は0円以上'; },
  hokenryokojo: async () => '70,000円',
  'hokenryokojo#rei': async (pg) => { const empty = async (...ids) => { for (const id of ids) if ((await pg.inputValue(id)) !== '') throw new Error(`例の数字が残っている: ${id}`); }; await pg.fill('#oldGeneral', '120000'); await empty('#general', '#care'); return '50,000円'; },
  'hokenryokojo#old': async (pg) => { await pg.fill('#oldGeneral', '120000'); await pg.fill('#jishin', '30000'); return '30,000円'; },
  'nencho#life': async (pg) => { await pg.click('summary'); await pg.fill('#life', '100000'); await pg.fill('#withheld', '50000'); return '足りない'; },
  rieki: async (pg) => { await pg.fill('#off', '10'); return '1.5倍 の数'; },
  'rieki#price': async (pg) => { await pg.click('[data-tab="price"]'); return '売値 1,000円'; },
  'rieki#cost': async (pg) => { await pg.click('[data-tab="cost"]'); return '原価は 700円 まで'; },
  password: async () => 'とても強い',
  'password#err': async (pg) => { for (const id of ['lower', 'upper', 'digit', 'sym']) await pg.uncheck(`#${id}`); return '使う文字を1つ以上'; },
  zenhan: async (pg) => { if ((await pg.inputValue('#res')) !== 'ヤマダ　タロウ　様\nTEL:03-1234-5678') throw new Error('変換の結果が違う: ' + await pg.inputValue('#res')); return '文字を変換しました'; },
  'zenhan#zen': async (pg) => { await pg.selectOption('#preset', 'han'); await pg.selectOption('#preset', 'zen'); await pg.click('summary'); await pg.selectOption('#kanaType', 'hira'); if ((await pg.inputValue('#res')).split('\n')[0] !== 'やまだ\u3000たろう\u3000様') throw new Error('全角・ひらがなの結果が違う'); return '文字を変換しました'; },
  seiri: async (pg) => { if ((await pg.inputValue('#res')) !== 'りんご\nみかん\nぶどう') throw new Error('整理の結果が違う'); return '5行 → 3行'; },
  iro: async () => '26, 115, 232',
  'iro#err': async (pg) => { await pg.fill('#code', 'zzz'); return 'のように入れてください'; },
  jisa: async (pg) => { await pg.fill('#date', '2026-12-25'); return '12月24日（木）19:00'; },
  'jisa#summer': async (pg) => { await pg.fill('#date', '2026-07-01'); await pg.selectOption('#to', 'Europe/London'); return '7月1日（水）01:00'; },
  sabun: async () => '消えた行 1・増えた行 2',
  'sabun#same': async (pg) => { await pg.fill('#a', 'あ'); await pg.fill('#b', 'あ'); return '2つの文章は同じです'; },
  calendar: async (pg) => { await pg.fill('#y', '2027'); await pg.selectOption('#m', '9'); return '9月20日 敬老の日'; },
  'calendar#next': async (pg) => { await pg.fill('#y', '2026'); await pg.selectOption('#m', '12'); await pg.click('#next'); return '2027年1月'; },
  'calendar#renkyu': async (pg) => { if (!(await pg.textContent('#next-renkyu')).includes('連休')) throw new Error('次の連休が出ない'); return '月'; },
  'calendar#year': async (pg) => { await pg.fill('#y', '2027'); await pg.click('[data-tab="year"]'); return '12月'; },
  'calendar#week': async (pg) => { await pg.click('[data-tab="week"]'); await pg.fill('#y', '2027'); await pg.selectOption('#m', '2'); await pg.fill('#d', '29'); return '2028年2月29日は 火曜日'; },
  tanka: async () => 'A がいちばん安い',
  'tanka#off': async (pg) => { await pg.click('summary >> nth=1'); await pg.fill('#wB', '20'); return 'B がいちばん安い'; },
  'tanka#stack': async (pg) => { await pg.click('[data-tab="stack"]'); return '5,600円（合わせて 44%引き）'; },
  'tanka#one': async (pg) => { await pg.click('[data-tab="stack"]'); await pg.fill('#s1', '50'); return '5,000円（合わせて 50%引き）'; },
  suimin: async () => '22:15〜0:15 に寝る',
  'suimin#wake': async (pg) => { await pg.click('[data-tab="wake"]'); await pg.selectOption('#g', 'child'); return '8:15〜11:15 に起きる'; },
  'suimin#slept': async (pg) => { await pg.click('[data-tab="slept"]'); return '眠った時間 7時間15分'; },
  ribo: async () => '手数料 58,125円・30回',
  'ribo#ganri': async (pg) => { await pg.selectOption('#k', 'ganri'); await pg.fill('#pay', '3000'); return '残高が減りません'; },
  'ribo#bun': async (pg) => { await pg.click('[data-tab="bun"]'); return '手数料 24,925円'; },
  kakei: async () => '毎月 38,000円 残る（13.6%）',
  'kakei#minus': async (pg) => { await pg.fill('#income', '200000'); return '毎月 42,000円 の赤字'; },
  bunsu: async () => '29/12（2 5/12）',
  'bunsu#div': async (pg) => { await pg.fill('#a', '1/2'); await pg.selectOption('#op', '/'); await pg.fill('#b', '-1/4'); return '-2'; },
  'bunsu#conv': async (pg) => { await pg.click('[data-tab="conv"]'); await pg.fill('#a', '0.375'); return '3/8'; },
  roman: async () => 'MMXXVII',
  'roman#back': async (pg) => { await pg.fill('#x', 'mcmxciv'); return '1994'; },
  'nenkinzei#salary': async (pg) => { await pg.fill('#salary', '150'); await pg.selectOption('#spouse', 'old'); return '660,000円'; },
  'nencho#old': async (pg) => { await pg.click('summary'); await pg.fill('#lifeOld', '120000'); return '50,000円'; },
  jitan: async () => '21,000円',
  'jitan#two': async (pg) => { await pg.uncheck('#child'); return '時短の前より'; },
  'jitan#none': async (pg) => { await pg.fill('#basic', '700000'); await pg.fill('#to', '7'); return '給付金は出ません'; },
  'jitan#example': async (pg) => { await pg.fill('#basic', '320000'); return '今の労働時間（8時間）、時短のあとの時間（6時間）は、例の数字のままです'; },
  'karikae#example': async (pg) => { await pg.fill('#bal', '1800'); return '今の金利（1.5%）'; },
  'gensenhyo#example': async (pg) => { await pg.fill('#shiharai', '4,200,000'); return '源泉徴収税額（88,300円）、社会保険料等の金額（750,000円）は、例の数字のままです'; },
  pfc: async () => 'P 75g・F 56g・C 300g',
  'pfc#ate': async (pg) => { await pg.click('[data-tab="ate"]'); return '合計 1,820kcal'; },
  aspect: async () => '16:9',
  'aspect#resize': async (pg) => { await pg.click('[data-tab="resize"]'); return '1,280 × 720'; },
  'aspect#print': async (pg) => { await pg.click('[data-tab="print"]'); await pg.selectOption('#paper', 'a4'); return '約130dpi'; },
  kabe: async () => '社会保険は扶養のまま',
  'kabe#out': async (pg) => { await pg.fill('#pay', '135'); return '社会保険の扶養を外れる'; },
  'kabe#student': async (pg) => { await pg.fill('#age', '20'); await pg.selectOption('#relation', 'parent'); await pg.fill('#pay', '165'); return '特定親族特別控除'; },
  kaigo: async () => '合計 約408,700円',
  'kaigo#used': async (pg) => { await pg.click('summary'); await pg.fill('#used', '80'); return 'あと 0日'; },
  koyokeizoku: async () => '1か月 約22,000円',
  'koyokeizoku#none': async (pg) => { await pg.fill('#now', '300000'); return '給付金は出ません'; },
  kyoiku: async () => '40,000円 戻る',
  saishushoku: async () => '再就職手当 242,550円',
  'saishushoku#next': async (pg) => { await pg.fill('#left', '30'); await pg.fill('#next', '20'); return '34,650円（上限）'; },
  'saishushoku#none': async (pg) => { await pg.fill('#left', '29'); return '再就職手当は出ません'; },
  bunkiten: async () => '500個',
  'bunkiten#rate': async (pg) => { await pg.click('[data-tab="rate"]'); await pg.fill('#fixed', '700000'); await pg.fill('#now', '1250000'); return '20.0%'; },
  tsushin: async (pg) => { await pg.fill('#mbps', '100'); return '約1分20秒'; },
  'tsushin#giga': async (pg) => { await pg.click('[data-tab="giga"]'); return '約33.8GB'; },
  niji: async (pg) => { await pg.fill('#b', '－5'); await pg.fill('#c', '６'); return '(x − 2)(x − 3) = 0'; },
  'niji#eq': async (pg) => { await pg.fill('#eq', '(1) 2x^2 = 3x + 2'); return 'x = −1/2、2'; },
  'chokusen#comma': async (pg) => { await pg.fill('#x1', '1,3'); return '読めません'; },
  'niji#half': async (pg) => { await pg.fill('#a', '1/2'); await pg.fill('#b', '-5/2'); await pg.fill('#c', '3'); return 'x = 2、3'; },
  'niji#root': async (pg) => { await pg.click('[data-tab="root"]'); return '6√2'; },
  karikae: async (pg) => { await pg.fill('#r2', '1.5'); return '700,000円'; },
  'karikae#short': async (pg) => { await pg.click('details summary'); await pg.fill('#y2', '9'); return '住宅ローン控除を受けている場合は受けられなくなります'; },
  'karikae#blank': async (pg) => { await pg.fill('#r1', ''); return '今の金利を入れてください'; },
  kei: async (pg) => { await pg.selectOption('#y', '2013'); await pg.selectOption('#m', '3'); return '12,900円'; },
  'kei#bike': async (pg) => { await pg.click('[data-tab="bike"]'); await pg.selectOption('#bike', 'o250'); return '6,000円'; },
  junretsu: async (pg) => { await pg.fill('#n', '43'); await pg.fill('#r', '6'); return '6,096,454通り'; },
  kakuritsu: async () => '約63.4%',
  'kakuritsu#frac': async (pg) => { await pg.selectOption('#kind', 'frac'); await pg.fill('#p', '6'); await pg.fill('#n', '4'); return '約51.8%'; },
  rosai: async (pg) => { await pg.fill('#pay', '20'); await pg.fill('#start', '2026-10-05'); await pg.fill('#end', '2026-10-24'); return '5,217円'; },
  'rosai#day': async (pg) => { await pg.selectOption('#kind', 'd'); await pg.fill('#worked', '36'); return '働いた日数で計算した最低保障'; },
  bukka: async () => '約67.3万円分',
  'bukka#rate': async (pg) => { await pg.click('[data-tab="rate"]'); await pg.fill('#y', '10'); return '約2.66%'; },
  fire: async () => '6,000万円',
  'fire#side': async (pg) => { await pg.fill('#inc', '10'); await pg.fill('#save', '0'); await pg.fill('#ret', '0'); return '100年たっても届きません'; },
  rokuyo: async (pg) => { await pg.fill('#d', '2027-01-01'); return '仏滅'; },
  'rokuyo#tensha': async (pg) => { await pg.fill('#d', '2027-07-14'); return '天赦日・一粒万倍日'; },
  'rokuyo#next': async (pg) => { await pg.fill('#d', '2025-07-25'); return '旧暦 うるう6月1日'; },
  tsuki: async (pg) => { await pg.fill('#d', '2027-01-01'); return '2027年1月22日（金） 21:17'; },
  'tsuki#moon': async (pg) => { await pg.fill('#d', '2027-09-15'); await pg.selectOption('#place', '大阪'); return '17:34'; },
  touki: async (pg) => { await pg.selectOption('#kind', 'used'); await pg.selectOption('#later', '0'); return '285,000円'; },
  'touki#free': async (pg) => { await pg.selectOption('#kind', 'inherit'); await pg.fill('#land', '100'); return '40,000円'; },
  'touki#later': async (pg) => { await pg.selectOption('#later', '1'); return '385,000円'; },
  'seikyusho#en': async (pg) => { await pg.fill('#p1', '5万円'); await pg.fill('#p2', '¥4,000'); return '61,600円'; },
  'shutcho#man': async (pg) => { await pg.fill('#items', '新幹線 1万4000円×2'); return '41,000円'; },
  hinode: async (pg) => { await pg.selectOption('#place', '札幌'); await pg.fill('#d', '2027-01-01'); return '7:06'; },
  sekki: async (pg) => { await pg.fill('#d', '2027-02-04'); return 'この日から立春'; },
  'sekki#year': async (pg) => { await pg.selectOption('#year', '2028'); return '計算による見込み'; },
  higan: async (pg) => { await pg.selectOption('#year', '2027'); return '3月18日〜24日'; },
  'higan#doyo': async (pg) => { await pg.fill('#d', '2027-07-21'); return '夏の土用の丑の日'; },
  'higan#mikomi': async (pg) => { await pg.selectOption('#year', '2030'); return '計算による見込み'; },
  setsubun: async (pg) => { await pg.fill('#birth', '1990-02-03'); return '37〜38個'; },
  'setsubun#child': async (pg) => { await pg.fill('#birth', '2022-04-01'); return '硬い豆は食べさせないでください'; },
  gyoji: async (pg) => { await pg.fill('#d', '2027-01-01'); await pg.selectOption('#sex', 'boy'); return '2027年4月10日（土）'; },
  'gyoji#old': async (pg) => { await pg.fill('#d', '2015-01-01'); return '2021年4月'; },
  kawase: async (pg) => { await pg.fill('#amount', '153000'); return '1,000ドル'; },
  'kawase#yen': async (pg) => { await pg.selectOption('#to', 'yen'); return '44,100円'; },
  'kawase#card': async (pg) => { await pg.click('[data-tab=card]'); await pg.fill('#fee', '10'); return 'カードが 2,750円'; },
  'kawase#move': async (pg) => { await pg.click('[data-tab=move]'); return '5,000円 増える（円安）'; },
  kyuryobi: async () => '次の支払日',
  'kyuryobi#close': async (pg) => { await pg.selectOption('#close', '31'); return 'の分'; },
  suido: async () => '湯船1回 163円',
  'suido#lp': async (pg) => { await pg.selectOption('#gas', 'lp'); return 'ガスの単価を入れてください'; },
  'suido#gasbill': async (pg) => { await pg.click('[data-tab=bill]'); await pg.selectOption('#kind', 'ガス'); return '1か月：9,900円'; },
  'suido#none': async (pg) => { await pg.selectOption('#gas', 'none'); return '湯船1回 54円'; },
  'suido#save': async (pg) => { await pg.click('[data-tab=save]'); await pg.selectOption('#gas', 'none'); return '3,548円'; },
  'suido#bill': async (pg) => { await pg.click('[data-tab=bill]'); return '235.7円'; },
  shutcho: async () => '会社から受け取る 12,800円',
  'shutcho#back': async (pg) => { await pg.fill('#advance', '50000'); return '会社に返す 7,200円'; },
  hissan: async () => '25 あまり 8',
  'hissan#mul': async (pg) => { await pg.selectOption('#op', 'mul'); await pg.fill('#a', '2.4'); await pg.fill('#b', '1.35'); return '＝ 3.24'; },
  'hissan#end': async (pg) => { await pg.selectOption('#places', 'end'); await pg.fill('#a', '1'); await pg.fill('#b', '8'); return '＝ 0.125'; },
  'madoguchi#base': async (pg) => { await pg.fill('#kazei', '150'); await pg.fill('#base', '200'); return '窓口負担は 2割'; },
  seikyusho: async () => 'ご請求額 61,600円',
  'seikyusho#gensen': async (pg) => { await pg.check('#gensen'); await pg.fill('#to', '株式会社さくら'); return 'ご請求額 55,883円'; },
  'seikyusho#food': async (pg) => { await pg.fill('#n3', 'お茶'); await pg.fill('#q3', '2'); await pg.fill('#p3', '150'); await pg.check('#f3'); await pg.selectOption('#food', '8'); return '税抜56,300円・消費税5,624円'; },
  renritsu: async () => 'x ＝ 3',
  'renritsu#three': async (pg) => { await pg.selectOption('#k', '3'); for (const [k, v] of Object.entries({ a00: '1', a01: '1', a02: '1', a03: '6', a10: '2', a11: '-1', a12: '1', a13: '3', a20: '1', a21: '2', a22: '-1', a23: '2' })) await pg.fill(`#${k}`, v); return 'z ＝ 3'; },
  'renritsu#none': async (pg) => { await pg.fill('#a10', '2'); await pg.fill('#a11', '3'); return '答えはありません'; },
  ketsuatsu: async (pg) => { for (const [k, v] of [['mu0', 138], ['md0', 86], ['eu0', 128], ['ed0', 80], ['mu1', 136], ['md1', 84]]) await pg.fill(`#${k}`, String(v)); return '平均 134／83.3 mmHg（3回）'; },
  'ketsuatsu#high': async (pg) => { await pg.fill('#mu0', '142'); await pg.fill('#md0', '80'); return '高血圧の基準（135／85 以上）にあてはまります'; },
  hirei: async () => 'y ＝ 3x',
  'hirei#inverse': async (pg) => { await pg.click('[data-tab=inverse]'); return 'y ＝ 12/x'; },
  'hirei#a': async (pg) => { await pg.click('[data-tab=inverse]'); await pg.selectOption('#given', 'a'); await pg.fill('#qy', '-3'); return 'x ＝ −4'; },
  chokusen: async () => 'y ＝ 2x ＋ 1',
  'chokusen#slope': async (pg) => { await pg.click('[data-tab=slope]'); return 'y ＝ −(1/2)x ＋ 3'; },
  'chokusen#cross': async (pg) => { await pg.click('[data-tab=cross]'); return '（2，5）'; },
  // 2027年4月に開いたとき、終わった軽減や前の年度が選ばれたままにならないか
  'touki#april': async () => {
    const c = await browser.newContext({ timezoneId: 'Asia/Tokyo' }), p = await c.newPage(); // 時計を進めるので、ほかの検査と分ける
    await p.clock.setFixedTime(new Date('2027-04-01T00:30:00+09:00'));
    for (const [u, id, v] of [['seikyusho', '#food', '1'], ['kokuho', '#year', '2027'], ['kouki', '#year', '2027'], ['touki', '#later', '1']]) {
      await p.goto(`${origin}${u}/`);
      if (await p.inputValue(id) !== v) throw new Error(`${u}: 4月になっても ${id} が前のまま`);
    }
    await c.close();
  },
  yukosuji: async () => '指数表記 1.20 × 10⁻³',
  'yukosuji#round': async (pg) => { await pg.fill('#v', '6.022×10^23'); await pg.fill('#k', '2'); return '6.0 × 10²³'; },
  'yukosuji#mul': async (pg) => { await pg.click('[data-tab=two]'); return '答え 8.6'; },
  'yukosuji#add': async (pg) => { await pg.click('[data-tab=two]'); await pg.fill('#a', '12.3'); await pg.fill('#b', '4.56'); await pg.selectOption('#op', '+'); return '16.9'; },
  'yukosuji#err': async (pg) => { await pg.fill('#v', '1.2×103'); return '読めません'; },
  takakukei: async () => '5角形の内角の和 540度',
  'takakukei#angle': async (pg) => { await pg.click('[data-tab=angle]'); await pg.selectOption('#kind', 'outer'); await pg.fill('#value', '24'); return '正15角形'; },
  'takakukei#x': async (pg) => { await pg.click('[data-tab=x]'); await pg.fill('#list', '80、95、70'); return '残りの角 x ＝ 115度'; },
  sankaku: async () => '斜辺c ＝ 5',
  'sankaku#root': async (pg) => { await pg.fill('#ra', '1'); await pg.fill('#rb', '3'); return '√10（約3.1623）'; },
  'sankaku#ssa': async (pg) => { await pg.click('[data-tab=two]'); await pg.selectOption('#where', 'ssa'); await pg.fill('#t1', '6'); await pg.fill('#t2', '8'); await pg.fill('#tA', '40'); return '答えは2つあります'; },
  'sankaku#pts': async (pg) => { await pg.click('[data-tab=pts]'); return '面積 14'; },
  suretsu: async () => '第10項 39',
  'suretsu#touhi': async (pg) => { await pg.click('[data-tab=touhi]'); return '3,069'; },
  'suretsu#two': async (pg) => { await pg.click('[data-tab=two]'); return '初項 3、公差 4'; },
  'suretsu#sums': async (pg) => { await pg.click('[data-tab=sums]'); return '1から10までの和 55'; },
  ohm: async () => '0.2 A',
  'ohm#gosei': async (pg) => { await pg.click('[data-tab=gosei]'); await pg.selectOption('#kind', 'parallel'); return '12 Ω'; },
  'ohm#energy': async (pg) => { await pg.click('[data-tab=energy]'); return '1,800 J'; },
  'ohm#jikken': async (pg) => { await pg.click('[data-tab=jikken]'); return '8 ℃'; },
  'ohm#three': async (pg) => { await pg.fill('#I', '1'); return '入れるのは2つだけです'; },
  mitsudo: async () => '2.7 g/cm³',
  jishin: async () => '20 秒',
  'jishin#T': async (pg) => { await pg.fill('#d', ''); await pg.fill('#T', '15'); return '90 km'; },
  'jishin#o': async (pg) => { await pg.click('[data-tab=o]'); return '7時30分0秒'; },
  'jishin#e': async (pg) => { await pg.click('[data-tab=e]'); return '30 秒後'; },
  heihoukon: async () => '√12 + √27 ＝ 5√3',
  'heihoukon#rat': async (pg) => { await pg.fill('#expr', '1/(√5−√2)'); return '(√2 + √5)/3'; },
  'heihoukon#keys': async (pg) => { await pg.click('#clear'); for (const k of ['√', '(', ')']) await pg.click(`[data-k="${k}"]`); await pg.fill('#expr', '6÷'); await pg.click('[data-k="√"]'); await pg.type('#expr', '3'); return '2√3'; },
  'mitsudo#p': async (pg) => { await pg.click('[data-tab=p]'); return '3,000 Pa'; },
  'mitsudo#w': async (pg) => { await pg.click('[data-tab=w]'); return '12 W'; },
  'mitsudo#g98': async (pg) => { await pg.click('[data-tab=w]'); await pg.selectOption('#grav', '9.8'); return '58.8 J'; },
  teko: async () => '10 N',
  'teko#g': async (pg) => { await pg.selectOption('#unit', 'g'); await pg.fill('#f2', '300g'); return '100 g'; },
  'teko#p': async (pg) => { await pg.click('[data-tab=p]'); await pg.fill('#pw', '2'); return '16 N'; },
  'teko#s': async (pg) => { await pg.click('[data-tab=s]'); return '15 N'; },
  kairo: async () => '6V・0.2A・30Ω',
  'kairo#p': async (pg) => { await pg.selectOption('#kind', 'parallel'); await pg.fill('#R1', '20'); await pg.fill('#R2', '30'); return '6V・0.5A・12Ω'; },
  'kairo#part': async (pg) => { await pg.fill('#V', ''); return 'あと6つ'; },
  rikigaku: async () => '3：1',
  'rikigaku#j': async (pg) => { await pg.fill('#s', '2'); await pg.selectOption('#su', 'm'); await pg.fill('#pts', '0'); await pg.fill('#w', '5kg'); await pg.selectOption('#grav', '9.8'); return '6.261m/s'; },
  'rikigaku#b': async (pg) => { await pg.click('[data-tab=b]'); return '18 cm'; },
  chikara: async () => '5 N',
  'chikara#s': async (pg) => { await pg.click('[data-tab=s]'); await pg.locator('#out svg').waitFor(); return '6 N'; },
  'chikara#h': async (pg) => { await pg.click('[data-tab=h]'); await pg.fill('#ha', '90'); await pg.fill('#hb', '45度'); return '14.14 N'; },
  totsu: async (pg) => { await pg.locator('#fig svg').waitFor(); return '15 cm'; },
  'totsu#v': async (pg) => { await pg.fill('#a', '5'); await pg.locator('#fig svg').waitFor(); return '虚像'; },
  'totsu#none': async (pg) => { await pg.fill('#a', '10'); return '像はできません'; },
  'totsu#f': async (pg) => { await pg.click('[data-tab=f]'); return '10 cm'; },
  'totsu#o': async (pg) => { await pg.click('[data-tab=o]'); return '30 cm'; },
  hoshi: async () => '午後6時',
  'hoshi#pos': async (pg) => { await pg.click('[data-tab=pos]'); await pg.selectOption('#m2', '3'); await pg.fill('#h2', '午後10時'); return '90°'; },
  chuwa: async () => '酸性',
  'chuwa#n': async (pg) => { await pg.fill('#y', '12'); return '中性'; },
  'chuwa#a': async (pg) => { await pg.fill('#x', '10'); await pg.fill('#y', '16cm³'); return 'アルカリ性'; },
  kagaku: async () => '0.3 g',
  'kagaku#p': async (pg) => { await pg.click('[data-tab=p]'); return '0.8 g'; },
  'kagaku#t': async (pg) => { await pg.click('[data-tab=t]'); return '約4：1'; },
  'kagaku#own': async (pg) => { await pg.selectOption('#kind', 'own'); await pg.fill('#ra', '3'); await pg.fill('#rb', '2'); return '0.8 g'; },
  'kagaku#over': async (pg) => { await pg.click('[data-tab=p]'); await pg.fill('#after', '3'); return '増えすぎです'; },
  'kagaku#g': async (pg) => { await pg.click('[data-tab=g]'); return '固体が残る 1 g'; },
  'kagaku#gt': async (pg) => { await pg.click('[data-tab=g]'); await pg.selectOption('#gway', 'table'); return '約2 g'; },
  shitsudo: async () => '54.3%',
  'shitsudo#w': async (pg) => { await pg.fill('#w', ''); await pg.fill('#h', '60'); return '10.38 g/m³'; },
  'shitsudo#c': async (pg) => { await pg.click('[data-tab=c]'); return '170 g'; },
  'shitsudo#none': async (pg) => { await pg.click('[data-tab=c]'); await pg.fill('#cw', '4.7'); return 'できません'; },
  'shitsudo#d': async (pg) => { await pg.click('[data-tab=d]'); return '約11.4℃'; },
  'shitsudo#d2': async (pg) => { await pg.click('[data-tab=d]'); await pg.fill('#dt', '10 9.4\n20 17.3'); await pg.fill('#dh', ''); await pg.fill('#dtemp', ''); await pg.fill('#dw', '9.4'); return '露点 10℃'; },
  bane: async () => '6 cm',
  'bane#l': async (pg) => { await pg.click('[data-tab=l]'); return '10 cm'; },
  'bane#b': async (pg) => { await pg.click('[data-tab=b]'); return '0.4 N'; },
  'bane#v': async (pg) => { await pg.click('[data-tab=b]'); await pg.selectOption('#how', 'vol'); return '1.1 N'; },
  ougi: async () => '6π ㎠',
  'ougi#314': async (pg) => { await pg.selectOption('#pi', '314'); return '18.84 ㎠'; },
  'ougi#arc': async (pg) => { await pg.click('[data-tab=arc]'); return '中心角 120度'; },
  'ougi#cone': async (pg) => { await pg.click('[data-tab=cone]'); return '24π ㎠'; },
  hakohige: async () => '四分位範囲 15',
  soukan: async () => '強い正の相関',
  'soukan#row': async (pg) => { await pg.click('[data-tab="row"]'); await pg.fill('#t', '1\t2\n2\t4\n3\t5\n4\t4\n5\t5'); return 'y ＝ 0.6x ＋ 2.2'; },
  'hakohige#two': async (pg) => { await pg.fill('#b', '1 2 3 4 5 6 7 30'); return '外れ値の目安に当てはまる値：30'; },
  manki: async () => '所得税の確定申告が必要です',
  'manki#small': async (pg) => { await pg.fill('#got', '480'); return '所得税の確定申告は、原則いりません'; },
  'manki#zoyo': async (pg) => { await pg.selectOption('#payer', 'other'); return '贈与税 485,000円'; },
  'manki#shibo': async (pg) => { await pg.selectOption('#event', 'shibo'); await pg.selectOption('#payer', 'dead'); return '相続税の対象です'; },
  kinrogakusei: async () => '26,500円',
  'kinrogakusei#over': async (pg) => { await pg.fill('#pay', '170'); return '合計所得が89万円をこえている'; },
  'kinrogakusei#minor': async (pg) => { await pg.fill('#age', '17'); return '税額は変わりません'; },
  'kinrogakusei#err': async (pg) => { await pg.fill('#age', '5'); return '年齢は15〜99歳'; },
  angoshisan: async () => '1,000,000円',
  'angoshisan#small': async (pg) => { await pg.fill('#sold', '65'); return '所得税の確定申告は原則いりません'; },
  'angoshisan#loss': async (pg) => { await pg.fill('#sold', '30'); return '翌年にも繰り越せません'; },
  'angoshisan#unknown': async (pg) => { await pg.check('#unknown'); return '1,425,000円'; },
  'angoshisan#err': async (pg) => { await pg.fill('#soldQty', '1'); return '買った数量の合計より多く'; },
  gold: async () => '750,000円',
  'gold#small': async (pg) => { await pg.fill('#b1', '260'); return '税金はかかりません'; },
  'gold#two': async (pg) => { await pg.check('#more'); return '950,000円'; },
  shinkoku: async () => '確定申告はいりません',
  'shinkoku#fukugyo': async (pg) => { await pg.fill('#other', '21'); return '給与以外の所得が20万円を超えているためです。'; },
  'shinkoku#link': async (pg) => { await pg.check('#r4'); if (!(await pg.$('#out a[href$="/tochu/"]'))) return '途中で辞めた人の行き先が違う'; await pg.fill('#other', '30'); return 'もうけの種類ごとの計算ページ'; },
  'shinkoku#modoru': async (pg) => { await pg.fill('#other', '10'); await pg.check('#r1'); if (await pg.$eval('#r1', (e) => e.closest('label').getBoundingClientRect().height) < 36) return 'チェック欄が低くて押しにくい'; return '20万円以下のほかの所得も一緒に書きます'; },
  'shinkoku#kakemochi': async (pg) => { await pg.selectOption('#jobs', '2'); return '確定申告が必要です'; },
  'shinkoku#nenkin': async (pg) => { await pg.click('[data-tab=nenkin]'); return '公的年金が400万円以下で'; },
  'shinkoku#jigyo': async (pg) => { await pg.click('[data-tab=jigyo]'); return '所得税が約28,500円かかる'; },
  hosu: async () => '約5.6km',
  'hosu#km': async (pg) => { await pg.click('[data-tab=km]'); return '約4,286歩'; },
  'hosu#min': async (pg) => { await pg.click('[data-tab=min]'); return '約2,871歩'; },
  shokuensui: async () => '濃度 10%',
  'shokuensui#mix': async (pg) => { await pg.click('[data-tab=mix]'); return '濃度 8%'; },
  'shokuensui#blend': async (pg) => { await pg.click('[data-tab=blend]'); return '5%を 120g、10%を 180g'; },
  'shokuensui#target': async (pg) => { await pg.click('[data-tab=target]'); return '水を 100g 蒸発させる'; },
  'shaku#empty': async (pg) => { await pg.click('[data-tab="combo"]'); await pg.fill('#cshaku', ''); await pg.fill('#csun', ''); return '長さを入れると'; },
  nenkinbi: async (pg) => { await pg.fill('#day', '2027-08-01'); return '2027年8月13日（金）'; },
  'nenkinbi#today': async (pg) => { await pg.fill('#day', '2027-02-15'); return 'この日が支給日です'; },
  nenkintedori: async (pg) => { await pg.fill('#nen', '200'); return '82,800円'; },
  'nenkintedori#two': async (pg) => { await pg.selectOption('#age', 'old'); await pg.selectOption('#who', '2'); return '配偶者'; },
  'nenkintedori#example': async (pg) => { await pg.selectOption('#who', '2'); await pg.fill('#nen', '220'); return '配偶者の年金（80万円）は、例の数字のままです'; },
  jifu: async (pg) => { await pg.fill('#pay', '150'); await pg.fill('#kids', '2'); return '59,400円'; },
  'jifu#none': async (pg) => { await pg.fill('#pay', '500'); return '支給なし'; },
  kaigohoken: async (pg) => { await pg.fill('#nen', '155'); return '48,900円'; },
  'kaigohoken#own': async (pg) => { await pg.selectOption('#city', 'own'); await pg.fill('#base', '6000'); await pg.fill('#nen', '160'); return '約86,400円'; },
  'kaigohoken#fam': async (pg) => { await pg.selectOption('#city', 'nishinomiya'); await pg.fill('#nen', '80'); await pg.selectOption('#fam', '1'); return '67,200円'; },
  kotei: async (pg) => { await pg.fill('#land', '1200'); await pg.fill('#area', '100'); return '約210,000円'; },
  'kotei#new': async (pg) => { await pg.fill('#land', '1200'); await pg.fill('#area', '100'); await pg.check('#fresh'); return '終わると 約210,000円'; },
  'kotei#menzei': async (pg) => { await pg.fill('#land', '0'); await pg.fill('#house', '29'); return '免税点より少ない'; },
  jido: async (pg) => { await pg.fill('#from', '2027-01'); return '月 50,000円'; },
  'jido#rei': async (pg) => { await pg.fill('#b0', '2015-06-01'); await pg.fill('#b1', '2018-06-01'); return '3人目は、例の生年月日のままです'; },
  'jido#one': async (pg) => { await pg.selectOption('#n', '1'); await pg.fill('#b0', '2026-04-02'); await pg.fill('#from', '2026-05'); return '2,450,000円'; },
  'zoyo#left': async (pg) => { await pg.fill('#general', '0'); await pg.fill('#special', '76.65'); return 'あと 333,500円'; },
  hikazei: async (pg) => { await pg.fill('#pay0', '119'); return '非課税世帯に当てはまりそう'; },
  'hikazei#city': async (pg) => { await pg.selectOption('#pref', '沖縄県'); await pg.selectOption('#city', ''); await pg.fill('#pay0', '119'); return '3級地の基準'; },
  'hikazei#two': async (pg) => { await pg.selectOption('#n', '2'); await pg.fill('#pay1', '300'); return '非課税世帯ではない見込み'; },
  kouki: async (pg) => { await pg.fill('#nen', '200'); return '1年で 約91,200円'; },
  'kouki#dep': async (pg) => { await pg.fill('#nen', '300'); await pg.check('#dep'); return '約27,200円'; },
  'kouki#head': async (pg) => { await pg.selectOption('#who', 'head'); await pg.fill('#pay2', '500'); return '均等割の軽減はなし'; },
  'kouki#headage': async (pg) => { await pg.fill('#nen', '150'); await pg.selectOption('#who', 'head'); await pg.fill('#nen2', '200'); return '2割軽減'; },
  'kokuho#head': async (pg) => { await pg.click('summary'); await pg.selectOption('#hage', 'senior'); await pg.fill('#hnen', '190'); await pg.fill('#pay0', '0'); return '5割軽減'; },
  'kouki#own': async (pg) => { await pg.selectOption('#pref', 'own'); await pg.fill('#r1', '10'); await pg.fill('#k1', '50000'); return '1年で 約'; },
  shohinouzei: async () => 'いちばん少ないのは 2割特例',
  'shohinouzei#2027': async (pg) => { await pg.selectOption('#year', '2027'); await pg.selectOption('#kind', '2'); return 'いちばん少ないのは 簡易課税'; },
  'shohinouzei#8': async (pg) => { await pg.click('summary'); await pg.fill('#sales8', '600'); return '8%の売上は、1年の売上まで'; },
  'shohinouzei#back': async (pg) => { await pg.fill('#buys', '1100'); return '500,000円戻る'; },
  ideco: async () => '約36,200円',
  'ideco#jiei': async (pg) => { await pg.selectOption('#kind', 'jiei'); await pg.fill('#monthly', '76000'); return '上限は、月75,000円'; },
  'ideco#haigu': async (pg) => { await pg.selectOption('#kind', 'haigu'); await pg.fill('#income', '0'); return '1年で 0円'; },
  'ideco#age': async (pg) => { await pg.fill('#until', '30'); return '36〜70歳で入れてください'; },
  heikinchingin: async (pg) => { await pg.fill('#notice', '2026-12-31'); await pg.fill('#leave', '2026-12-31'); await pg.selectOption('#close', '15'); return '平均賃金 8,241円75銭 × 30日分'; },
  'heikinchingin#example': async (pg) => {
    await pg.fill('#leave', await pg.inputValue('#notice'));
    if (!(await pg.textContent('#out')).includes('例の数字です')) throw new Error('最初に例の数字の注意が出ない');
    await pg.fill('#w0', '300000');
    const t = await pg.textContent('#out');
    if (!t.includes('（250,000円）') || !t.includes('例の数字のまま')) throw new Error(`例の数字の注意が出ない: ${t}`);
    await pg.fill('#w1', '300000'); await pg.fill('#w2', '310000');
    if ((await pg.textContent('#out')).includes('例の数字')) throw new Error('全部入れても注意が残る');
    return '平均賃金';
  },
  'heikinchingin#30': async (pg) => { await pg.fill('#notice', '2027-03-01'); await pg.fill('#leave', '2027-03-31'); return '手当はいりません'; },
  'heikinchingin#off': async (pg) => { await pg.click('[data-tab=off]'); await pg.fill('#start', '2027-01-10'); return '休業手当は 約24,457円'; },
  'heikinchingin#hour': async (pg) => { await pg.selectOption('#type', 'hour'); await pg.fill('#worked', '20'); return '最低保障の額を使っています'; },
  'heikinchingin#err': async (pg) => { await pg.fill('#notice', '2027-02-10'); await pg.fill('#leave', '2027-02-01'); return 'それよりあとの日にしてください'; },
  okuyami: async (pg) => { await pg.fill('#d', '2027-01-06'); return '相続放棄を決める期限は 4月6日（火）'; },
  'okuyami#7': async (pg) => { await pg.fill('#d', '2026-12-27'); return '1月4日（月）までになります'; },
  'okuyami#all': async (pg) => { await pg.fill('#d', '2027-11-05'); await pg.check('#house'); await pg.check('#work'); await pg.check('#blue'); return '2月15日'; },
  'okuyami#err': async (pg) => { await pg.fill('#d', ''); return '亡くなった日を入れてください'; },
  kaigoservice: async (pg) => { await pg.fill('#pension', '200'); return '自己負担は 月 16,765円'; },
  'kaigoservice#plan': async (pg) => { await pg.selectOption('#level', 'k5'); await pg.fill('#pension', '250'); return '月43,217円（7,000円増える）'; },
  'kaigoservice#3wari': async (pg) => { await pg.selectOption('#level', 'k5'); await pg.selectOption('#rate', '3'); return 'あとで戻る分：64,251円'; },
  'kaigoservice#over': async (pg) => { await pg.selectOption('#rate', '1'); await pg.fill('#units', '17765'); return '全額で10,000円'; },
  'kaigoservice#err': async (pg) => { await pg.fill('#pension', ''); return '本人の年金を入れてください'; },
  yoteinozei: async (pg) => { await pg.fill('#base', '500000'); return '先に納める額は 333,200円'; },
  'yoteinozei#cut': async (pg) => { await pg.fill('#base', '600000'); await pg.fill('#now', '300000'); return '11月に申請：2回目が 50,000円'; },
  'yoteinozei#none': async (pg) => { await pg.fill('#base', '149999'); return '予定納税は ありません'; },
  'yoteinozei#err': async (pg) => { await pg.fill('#base', ''); return '2026年分の申告納税額を入れてください'; },
  gassan: async (pg) => { await pg.selectOption('#cls', 'low2'); await pg.fill('#iryo', '30'); await pg.fill('#kaigo', '30'); return '戻る額は 290,000円'; },
  'gassan#under': async (pg) => { await pg.selectOption('#age', 'under'); return '戻る額は 30,000円'; },
  'gassan#zero': async (pg) => { await pg.fill('#kaigo', '0'); return '両方に自己負担があるときだけ'; },
  'gassan#err': async (pg) => { await pg.fill('#iryo', ''); return '医療費の自己負担を入れてください'; },
  kekkin: async (pg) => { await pg.fill('#month', '2027-01'); return '引かれる額は 約12,244円'; },
  'kekkin#late': async (pg) => { await pg.fill('#month', '2027-01'); await pg.fill('#absent', ''); await pg.fill('#lm', '10'); return '引かれる額は 約255円'; },
  'kekkin#lateonly': async (pg) => { await pg.fill('#month', '2027-01'); await pg.fill('#lm', '10'); return '引かれる額は 約255円'; },
  'kekkin#part': async (pg) => { await pg.click('[data-tab=part]'); await pg.fill('#date', '2027-01-18'); return '1月18日〜1月31日の働く日 10日'; },
  'kekkin#close': async (pg) => { await pg.click('[data-tab=part]'); await pg.click('summary'); await pg.selectOption('#close', '20'); await pg.check('[value=out]'); await pg.fill('#date', '2027-02-05'); return '1月21日〜2月20日の計算期間'; },
  'kekkin#err': async (pg) => { await pg.fill('#month', '2031-01'); return '働く日数を入れてください'; },
  taishokubi: async (pg) => { await pg.selectOption('#after', 'nini'); return '3月31日（水）に辞めるほうが、辞める月の保険料が 5,590円 少ない'; },
  'taishokubi#spouse': async (pg) => { await pg.selectOption('#after', 'spouse'); await pg.fill('#bonus', '500000'); return '3月30日（火）に辞めるほうが、辞める月の保険料が 113,520円 少ない'; },
  'taishokubi#next': async (pg) => { await pg.selectOption('#after', 'next'); return 'どちらも同じ額'; },
  'taishokubi#err': async (pg) => { await pg.fill('#pay', ''); return '入れてください'; },
  shakaihoken: async () => '会社の負担 46,200円',
  'shakaihoken#avg': async (pg) => { await pg.click('[data-tab=avg]'); return '4〜6月の平均は320,000円'; },
  'shakaihoken#bonus': async (pg) => { await pg.click('[data-tab=bonus]'); await pg.fill('#bonus', '2000000'); return '厚生年金 1,500,000円（上限を反映）'; },
  ninikeizoku: async (pg) => { await pg.fill('#pay', '40'); await pg.fill('#income', '600'); return '32,256円'; },
  'ninikeizoku#lost': async (pg) => { await pg.check('#lost'); return '国保が安い'; },
  'ninikeizoku#next': async (pg) => { await pg.fill('#next', '100'); return '国保に切り替えるほうが安く'; },
  'ninikeizoku#own': async (pg) => { await pg.selectOption('#city', 'own'); await pg.fill('#ownYear', '500000'); return '任意継続が安い'; },
  kokuho: async (pg) => { await pg.fill('#pay0', '0'); await pg.fill('#oth0', '200'); return '約242,841円'; },
  'kokuho#family': async (pg) => { await pg.selectOption('#n', '3'); await pg.selectOption('#age2', 'pre'); await pg.selectOption('#city', 'nishinomiya'); return '兵庫県西宮市'; },
  'kokuho#own': async (pg) => { await pg.selectOption('#city', 'own'); await pg.fill('#iryoR', '8'); await pg.fill('#iryoK', '40000'); return '1年で 約'; },
  kariire: async (pg) => { await pg.fill('#other', '30000'); return '毎月の返済'; },
  'kariire#full': async (pg) => { await pg.fill('#other', '200000'); return '先に返す額を減らす'; },
  ninshin: async (pg) => { await pg.fill('#d', '2027-01-01'); return '2027年10月8日（金）'; },
  'ninshin#transfer': async (pg) => { await pg.selectOption('#method', 'transfer'); await pg.fill('#d', '2027-01-15'); return '2027年10月3日（日）'; },
  hoyo: async (pg) => { await pg.fill('#d', '2027-01-10'); return '四十九日は 2027年2月27日（土）'; },
  'days#month': async (pg) => { await pg.click('[data-tab="add"]'); await pg.fill('#c', '2027-01-31'); await pg.fill('#n', '1'); await pg.selectOption('#unit', 'm'); return '2027年2月28日'; },
  'days#bigyear': async (pg) => { await pg.click('[data-tab="add"]'); await pg.selectOption('#unit', 'y'); await pg.fill('#n', '1000000'); return '範囲を超えます'; },
  'days#first': async (pg) => { await pg.click('[data-tab="add"]'); await pg.fill('#c', '2027-01-01'); await pg.fill('#n', '100'); await pg.check('#first'); return '2027年4月10日'; },
  'age#detail': async (pg) => { await pg.fill('#birth', '2000-01-15'); await pg.fill('#on', '2026-12-26'); return '26歳11か月と11日'; },
  daiyobi: async (pg) => {
    // 今日（日本時間）か 2027-01 のうち遅いほうから、次の第2・第4火曜日を別の方法で数える
    const from = Math.max(Date.UTC(2027, 0, 1), Math.floor((Date.now() + 324e5) / 864e5) * 864e5);
    const d = Array.from({ length: 40 }, (_, i) => new Date(from + i * 864e5)).find((x) => x.getUTCDay() === 2 && [2, 4].includes(Math.ceil(x.getUTCDate() / 7)));
    await pg.fill('#from', new Date(from).toISOString().slice(0, 7));
    return `次は ${d.getUTCMonth() + 1}月${d.getUTCDate()}日`;
  },
  'daiyobi#which': async (pg) => { await pg.click('[data-tab="which"]'); await pg.fill('#date', '2027-05-09'); return '第2日曜日'; },
  calprint: async (pg) => { await pg.fill('#from', '2027-05'); return '憲法記念日'; },
  'calprint#year': async (pg) => { await pg.selectOption('#kind', 'year'); await pg.fill('#from', '2027-04'); return '2027年4月〜2028年3月'; },
  chintai: async (pg) => { await pg.fill('#move', '2027-04-16'); return '初期費用 352,000円'; },
  ryoshu: async (pg) => { await pg.fill('#std', '52800'); return '52,800円（うち消費税4,800円）　収入印紙はいりません'; },
  'ryoshu#paste': async (pg) => { await pg.fill('#std', '¥52,800-'); return '52,800円（うち消費税4,800円）'; },
  'ryoshu#stamp': async (pg) => { await pg.fill('#std', '52800'); await pg.evaluate(() => { document.querySelector('details').open = true; }); await pg.uncheck('#tax'); return '収入印紙 200円 が必要です'; },
  'ryoshu#reg': async (pg) => { await pg.evaluate(() => { document.querySelector('details').open = true; }); await pg.fill('#reg', '123'); return 'Tと13桁の数字'; },
  taisen: async (pg) => { await pg.selectOption('#mode', 'strong'); return '5試合、1回戦のない組が2組'; },
  'taisen#league': async (pg) => { await pg.click('[data-tab="league"]'); await pg.fill('#names', 'A\nB\nC\nD\nE'); return '（休み：A）'; },
  touban: async (pg) => { await pg.fill('#start', '2026-12-28'); return '12/28〜1/3'; },
  'touban#weekday': async (pg) => { await pg.fill('#start', '2026-05-01'); await pg.selectOption('#unit', 'weekday'); return '5/7（木）'; },
  bingo: async (pg) => { await pg.fill('#count', '30'); return '30枚、A4で8ページ'; },
  'bingo#draw': async (pg) => { await pg.click('[data-tab="draw"]'); await pg.click('#next'); await pg.click('#next'); await pg.reload(); await pg.click('[data-tab="draw"]'); await pg.click('#next'); return '3個目（残り72個）'; },
  seiseki: async (pg) => { await pg.fill('#target', '4.4'); return '5が10科目、4が2科目'; },
  'seiseki#gaihyo': async (pg) => { await pg.fill('#c2', '30'); return '学習成績概評なら、C段階'; },
  'seiseki#ng': async (pg) => { await pg.fill('#target', '5'); return '届きません'; },
  'seiseki#gpa': async (pg) => { await pg.click('[data-tab="gpa"]'); await pg.fill('#u4', '6'); return 'GPA 2.77'; },
  kishaku: async (pg) => { await pg.selectOption('#unit', '1000'); await pg.fill('#amount', '5'); return '原液 10ml ＋ 水 4,990ml'; },
  'kishaku#percent': async (pg) => { await pg.click('[data-tab="percent"]'); return '原液 400ml ＋ 水 1,600ml'; },
  'kishaku#parts': async (pg) => { await pg.click('[data-tab="parts"]'); await pg.selectOption('#base', 'stock'); await pg.fill('#amount', '100'); return '水 400ml'; },
  ryori: async (pg) => { await pg.fill('#to', '4'); return 'みりん 大さじ3'; },
  'ryori#spoon': async (pg) => { await pg.click('[data-tab="spoon"]'); await pg.selectOption('#unit', 'カップ'); await pg.fill('#v', '1.5'); return '＝ 300ml'; },
  yoshi: async (pg) => { await pg.fill('#size', '10'); return '横19 × 縦27マス'; },
  'yoshi#kanji': async (pg) => { await pg.selectOption('#kind', 'kanji'); await pg.fill('#sample', '学校'); return '横9 × 縦13マス'; },
  'yoshi#genko': async (pg) => { await pg.selectOption('#kind', 'genko'); return '20字 × 20行'; },
  sekigae: async (pg) => { await pg.fill('#cols', '7'); return '空き'; },
  'sekigae#ng': async (pg) => { await pg.fill('#rows', '4'); return '席が6つ足りません'; },
  amida: async (pg) => { await pg.fill('#goals', '1番\n2番\n3番\n4番\n5番'); await pg.click('[data-i="2"]'); return '高橋 → '; },
  'amida#all': async (pg) => { await pg.fill('#names', Array.from({ length: 20 }, (_, i) => `${i + 1}番`).join('\n')); await pg.click('#all'); return 'はずれ'; },
  naiso: async (pg) => { await pg.fill('#repeat', '64'); return '壁紙 35.84m'; },
  'naiso#paint': async (pg) => { await pg.click('[data-tab="paint"]'); return '25.44㎡'; },
  'naiso#floor': async (pg) => { await pg.click('[data-tab="floor"]'); return '51枚（3箱）'; },
  mochimono: async (pg) => { await pg.fill('#nights', '4'); await pg.check('#c0'); return '下着 5組'; },
  'mochimono#hospital': async (pg) => { await pg.selectOption('#kind', 'hospital'); return 'お薬手帳'; },
  kanjisu: async (pg) => { await pg.fill('#x', '1230000'); return '金壱百弐拾参万円也'; },
  'kanjisu#long': async (pg) => { await pg.fill('#x', '999999999999999'); return 'きゅうひゃくきゅうじゅうきゅうちょう'; },
  'kanjisu#back': async (pg) => { await pg.fill('#x', '金伍萬圓也'); return '50,000'; },
  anbun: async (pg) => { for (const i of [1, 2, 3]) await pg.fill(`#r${i}`, '1'); return '33,334円'; },
  'anbun#round': async (pg) => { await pg.selectOption('#count', '6'); for (const i of [1, 2, 3, 4, 5, 6]) await pg.fill(`#r${i}`, '1'); await pg.selectOption('#method', 'round'); return '元の合計より2円多く'; },
  jikanwari: async (pg) => { await pg.fill('#d1', '国語 算数 - 音楽'); return '国語5、算数5'; },
  'jikanwari#time': async (pg) => { await pg.check('#sat'); await pg.check('#time'); await pg.fill('#d6', '自習'); return '13:20'; },
  kami: async () => 'A4 → A3 は 141%',
  'kami#swap': async (pg) => { await pg.click('#swap'); return 'A3 → A4 は 70%'; },
  drill: async () => '(20)',
  'drill#masu': async (pg) => { await pg.selectOption('#kind', 'masumul'); await pg.check('#ans'); return '81'; },
  'kyoiku#senmon': async (pg) => { await pg.selectOption('#type', 'senmon'); await pg.fill('#entrance', '100000'); await pg.fill('#fee', '400000'); await pg.selectOption('#years', '2'); return '最大 1,280,000円 戻る'; },
  baito: async () => '1か月 88,800円',
  'baito#list': async (pg) => { await pg.click('[data-tab="list"]'); await pg.fill('#list', '22:00-5:00 60\n1日 9時〜18時 60'); return '合計 18,600円'; },
  'baito#goal': async (pg) => { await pg.click('[data-tab="goal"]'); return '月 66時間40分'; },
  nenreisa: async () => '3年9か月10日差',
  'nenreisa#same': async (pg) => { await pg.fill('#a', '2000-04-01'); await pg.fill('#b', '1999-04-02'); return '学年は 同じ'; },
  kenpei: async () => '延べ床 240㎡まで',
  'kenpei#now': async (pg) => { await pg.click('[data-tab="now"]'); return '建ぺい率 50%・容積率 91.67%'; },
  point: async () => '実質 9,500円',
  'point#year': async (pg) => { await pg.click('[data-tab="year"]'); return 'カードBが 年900円 得'; },
  speech: async () => '約3分',
  'speech#text': async (pg) => { await pg.fill('#t', 'あいうえお'.repeat(30)); return '約30秒'; },
  'speech#len': async (pg) => { await pg.click('[data-tab="len"]'); return '約900字'; },
  kinzoku: async (pg) => { await pg.fill('.e >> nth=0', '2026-06-10'); return '10年2か月10日'; },
  'kinzoku#sum': async (pg) => { await pg.fill('.e >> nth=0', '2026-03-31'); await pg.click('summary'); await pg.fill('.s >> nth=1', '2010-04-01'); await pg.fill('.e >> nth=1', '2012-03-31'); return '合計 12年0か月'; },
  kokunen: async () => '半額免除の基準に入ります',
  'kokunen#tsuino': async (pg) => { await pg.click('[data-tab="tsuino"]'); return '年金が1年に 21,183円 増える'; },
  'kokunen#fuka': async (pg) => { await pg.click('[data-tab="fuka"]'); return '年金が1年に 24,000円 増える'; },
  kabu: async () => '税金 20,315円',
  haito: async () => '総合課税で約',
  'haito#slip': async (pg) => { await pg.click('[data-tab="slip"]'); await pg.fill('#after', '8620000'); await pg.fill('#kojo', '620000'); return '申告しないのがおすすめ'; },
  fx: async () => '税金 101,575円',
  'fx#carry': async (pg) => { await pg.fill('#profit', '70'); await pg.fill('#carry', '40'); return '税金 60,945円'; },
  'fx#loss': async (pg) => { await pg.fill('#profit', '-30'); return '300,000円の損'; },
  'kabu#target': async (pg) => { await pg.click('[data-tab="target"]'); return '3,255円 以上で売る'; },
  'kabu#avg': async (pg) => { await pg.click('[data-tab="avg"]'); return '平均 1,750円'; },
  'kabu#own': async (pg) => { await pg.click('[data-tab="avg"]'); await pg.fill('#n1', '200'); await pg.fill('#p1', '3000'); return '平均 3,000円'; },
  entai: async (pg) => { await pg.fill('#tax', '1000000'); await pg.fill('#paid', '2026-07-16'); return '延滞税 約19,800円'; },
  'entai#late': async (pg) => { await pg.selectOption('#kind', 'late'); await pg.fill('#tax', '1000000'); await pg.fill('#filed', '2026-07-16'); await pg.fill('#paid', '2026-07-16'); return '延滞税 約9,300円'; },
  jigyo: async (pg) => { await pg.fill('#sales', '600'); await pg.fill('#expenses', '150'); await pg.fill('#kokuho', '40'); return '所得税 124,400円'; },
  shinsu: async () => '2進数 1111 1111',
  'shinsu#neg': async (pg) => { await pg.fill('#val', '-1'); return '2の補数（8ビット）'; },
  yakusu: async () => '最小公倍数 36',
  'yakusu#one': async (pg) => { await pg.click('[data-tab="one"]'); return '約数は24個'; },
  iryomeisai: async () => '医療費の合計 197,760円',
  'iryomeisai#all': async (pg) => { await pg.fill('#list', '日付\t氏名\t病院\t金額\t戻った額\n2026/2/18\t国税太郎\t○△病院\t6,500\n2026/5/28\t国税太郎\t○△病院\t5,500\n国税太郎\tJR・○○バス\t1,560'); return '領収書3枚 → 明細書は2行'; },
  'iryomeisai#kojo': async (pg) => { await pg.fill('#shotoku', '3560000'); return '17,760円'; },
  'iryomeisai#over': async (pg) => { await pg.fill('#list', '花子 病院 80,000円 100,000円\n花子 薬局 3000'); return '払った額より20,000円多い'; },
  'iryomeisai#bad': async (pg) => { await pg.fill('#list', '花子 病院\n太郎 病院 500'); return '読めない行が1行'; },
  'iryomeisai#notice': async (pg) => { await pg.click('#clear'); await pg.click('details summary'); await pg.fill('#npaid', '120000'); await pg.fill('#nback', '5000'); return '115,000円'; },
  'iryohi#handoff': async (pg) => { await pg.evaluate(() => { location.hash = '#s=_paid=197760&_back=80000'; }); await pg.waitForFunction(() => document.querySelector('#paid').value === '197760'); return '医療費控除の額 17,760円'; },
  shusseki: async (pg) => { await pg.fill('#onset', '2027-01-18'); return '早くて 1月24日（日）から登校'; },
  'shusseki#well': async (pg) => { await pg.fill('#onset', '2027-01-18'); await pg.fill('#well', '2027-01-22'); return '1月25日（月）から登校'; },
  'shusseki#infant': async (pg) => { await pg.fill('#onset', '2027-01-18'); await pg.fill('#well', '2027-01-22'); await pg.selectOption('#who', '1'); return '1月26日（火）から登園'; },
  'shusseki#covid': async (pg) => { await pg.selectOption('#kind', 'covid'); await pg.fill('#onset', '2027-01-18'); await pg.fill('#well', '2027-01-23'); return '1月25日（月）から登校'; },
  'shusseki#bad': async (pg) => { await pg.fill('#onset', '2027-01-18'); await pg.fill('#well', '2027-01-17'); return '発症した日より後'; },
  kyotsu: async () => '670点 ／ 1,000点',
  'kyotsu#keisha': async (pg) => { await pg.fill('#w-kokugo', '１００点'); return '600点 ／ 900点（66.67%）'; },
  'kyotsu#niji': async (pg) => { await pg.click('details summary'); await pg.fill('#compress', '400'); await pg.fill('#second', '600'); await pg.fill('#goal', '620'); return '352点（58.67%）'; },
  'kyotsu#over': async (pg) => { await pg.fill('#s-kokugo', '201'); return '200点までです'; },
  'nenkinzei#high': async (pg) => { await pg.fill('#income', '200'); await pg.fill('#salary', '1300'); return '1,000,000円'; },
  gensenhyo: async (pg) => { await pg.waitForSelector('#out >> text=一致'); return '年収 5,000,000円'; },
  'gensenhyo#jumin': async (pg) => { await pg.fill('#jumin', '240,000'); return '手取りは 3,921,700円'; },
  'gensenhyo#blank': async (pg) => { await pg.fill('#ato', ''); await pg.fill('#kojo', ''); return '年末調整を受けていない'; },
  'gensenhyo#paste': async (pg) => { await pg.fill('#gensen', '９０，０００円'); return '1,700円多い'; },
  'gensenhyo#man': async (pg) => { await pg.fill('#shiharai', '¥600万'); return '年収 6,000,000円'; },
  gensen: async () => '振り込まれる額 99,790円',
  'gensen#net': async (pg) => { await pg.click('[data-tab="net"]'); await pg.selectOption('#tax', '0'); return '報酬（税抜）を 111,370円 に'; },
  genka: async (pg) => { await pg.fill('#start', '2026-07'); return '2026年の経費 56,250円'; },
  'genka#used': async (pg) => { await pg.selectOption('#asset', { label: '普通自動車：6年' }); await pg.check('#used'); await pg.fill('#uy', '4'); return '耐用年数 2年（新品なら6年）'; },
  fudosan: async (pg) => { await pg.fill('#sold', '2026-12'); return '長期（5年超）の税率'; },
  'fudosan#home': async (pg) => { await pg.check('#home'); return '税金はかかりません'; },
  nenkingaku: async (pg) => { await pg.fill('#kosei', '40'); await pg.fill('#pay', '30'); await pg.fill('#bonus', '120'); return '1か月 約158,300円'; },
  undo: async () => '約90kcalうち、動いて増えた分 約60kcal',
  'undo#fat': async (pg) => { await pg.click('[data-tab="fat"]'); await pg.fill('#weight', '70'); await pg.fill('#days', '50'); return '1日 約60分'; },
  heikin: async () => '平均 5',
  'heikin#w': async (pg) => { await pg.click('[data-tab="weighted"]'); return '加重平均 575'; },
  tani: async () => '1 インチ は2.54 cm',
  'tani#temp': async (pg) => { await pg.selectOption('#kind', 'temp'); await pg.fill('#val', '350'); return '350 華氏（°F） は176.67 摂氏（°C）'; },
  'tani#height': async (pg) => { await pg.selectOption('#kind', 'height'); return '170.18cm'; },
  sozoku: async (pg) => { await pg.fill('#estate', '20000'); return '家族の合計 約1,350万円'; },
  'sozoku#home': async (pg) => { await pg.fill('#estate', '8000'); await pg.uncheck('#spouse'); await pg.check('#home'); await pg.fill('#land', '4000'); await pg.fill('#area', '200'); return '家族の合計 約60万円'; },
  'sozoku#home0': async (pg) => { await pg.fill('#estate', '6000'); await pg.check('#home'); await pg.fill('#land', '3000'); await pg.fill('#area', '100'); return '相続税の申告は必要です'; },
  'sozoku#none': async (pg) => { await pg.fill('#estate', '4800'); return '相続税はかかりません'; },
  'sozoku#sibling': async (pg) => { await pg.uncheck('#spouse'); await pg.selectOption('#kind', 'sibling'); return '兄弟姉妹（1人あたり）4,620,000円'; },
  zoyo: async () => '贈与税 485,000円',
  'zoyo#mix': async (pg) => { await pg.fill('#special', '400'); await pg.fill('#general', '100'); return '贈与税 494,000円'; },
  'zoyo#seisan': async (pg) => { await pg.click('[data-tab="seisan"]'); return '贈与税 780,000円'; },
  inshi: async (pg) => { await pg.fill('#copies', '3'); return '印紙税 200円（1通）3通で 600円'; },
  'inshi#land': async (pg) => { await pg.selectOption('#doc', 'land'); await pg.fill('#date', '2026-12-25'); await pg.fill('#amount', '30000000'); return '印紙税 10,000円（1通）軽減措置が使われた額です（もとの税額は 20,000円）'; },
  tsumitate: async (pg) => { await pg.fill('#rate', '5'); return '20年後 約1,233万円'; },
  'tsumitate#goal': async (pg) => { await pg.click('[data-tab="goal"]'); await pg.fill('#goal', '360'); await pg.fill('#rate', '0'); await pg.fill('#years', '10'); return '毎月 30,000円'; },
  'tsumitate#draw': async (pg) => { await pg.click('[data-tab="draw"]'); await pg.fill('#rate', '0'); return '16年8か月でなくなります'; },
  jikan: async () => '8時間8:00 ／ 480分 ／ 8時間',
  'jikan#night': async (pg) => { await pg.fill('#start', '2200'); await pg.fill('#end', '7:00'); await pg.fill('#wage', '1200'); return '9,600円'; },
  'jikan#sum': async (pg) => { await pg.click('[data-tab="sum"]'); return '合計 22時間10分'; },
  'jikan#conv': async (pg) => { await pg.click('[data-tab="conv"]'); return '465分 ／ 7.75時間'; },
  tsukin: async (pg) => { await pg.fill('#km', '50'); await pg.fill('#parking', '8000'); await pg.fill('#paid', '40300'); return '3,000円 が課税'; },
  nenpi: async (pg) => { await pg.fill('#people', '4'); await pg.fill('#extra', '3000'); return '1人あたり 1,284円'; },
  'nenpi#commute': async (pg) => { await pg.click('[data-tab="commute"]'); return '月 7,300円'; },
  'nenpi#economy': async (pg) => { await pg.click('[data-tab="economy"]'); return '燃費 15 km/L'; },
  'hensachi#paste': async (pg) => { await pg.click('[data-tab="list"]'); await pg.fill('#scores', '85点\n72点\n64点'); return '平均 73.7点'; },
  'hiritsu#paste': async (pg) => { await pg.click('[data-tab="simple"]'); await pg.fill('#list', '1,920：1,080'); return '16：9'; },
  hensachi: async (pg) => { await pg.fill('#n', '1000'); return '偏差値 58.0上から約21.2%の位置（目安）1,000人中 212番くらい'; },
  'hensachi#need': async (pg) => { await pg.click('[data-tab="need"]'); return '75.0点'; },
  'hensachi#list': async (pg) => { await pg.click('[data-tab="list"]'); return '平均 69.0点'; },
  kinshu: async (pg) => { await pg.fill('#a4', '2000'); await pg.fill('#c4', '2'); return '合計 4,000円2人分'; },
  'kinshu#example': async () => '合計 23,000円4人分',
  'kinshu#edit': async (pg) => { await pg.fill('#a1', '3000'); await pg.fill('#c1', '5'); return '合計 15,000円5人分'; },
  warikan: async (pg) => { await pg.fill('#total', '10000'); await pg.fill('#people', '3'); return '3,400円'; },
  bmi: async (pg) => { await pg.fill('#cm', '170'); await pg.fill('#kg', '65'); return 'BMI 22.5　普通体重標準体重（BMI 22）：63.6kg（今の体重は1.4kg多い）'; },
  'bmi#25': async (pg) => { await pg.fill('#cm', '160'); await pg.fill('#kg', '64'); return 'BMI 25.0　肥満（1度）'; },
  'bmi#65': async (pg) => { await pg.fill('#cm', '160'); await pg.fill('#kg', '51.2'); await pg.selectOption('#age', '65'); return '65歳以上の目標BMI 21.5〜24.9：範囲より低めです'; },
  'bmi#target': async (pg) => { await pg.click('[data-tab="target"]'); await pg.fill('#cm', '160'); return '約56.3kg'; },
  'bmi#err': async (pg) => { await pg.fill('#cm', '1.7'); await pg.fill('#kg', '65'); return '100〜250cm'; },
  taisha: async (pg) => { await pg.fill('#age', '30'); await pg.fill('#cm', '158'); await pg.fill('#kg', '50'); return '基礎代謝量約1,130kcal1日に必要なエネルギー約1,970kcal'; },
  'taisha#75': async (pg) => { await pg.selectOption('#level', 'high'); await pg.fill('#age', '80'); await pg.fill('#cm', '150'); await pg.fill('#kg', '50'); return '約1,760kcal基礎代謝量 × 身体活動レベル 1.70（75歳以上）'; },
  'taisha#child': async (pg) => { await pg.fill('#age', '12'); await pg.fill('#cm', '150'); await pg.fill('#kg', '40'); return '18歳未満は'; },
  yukyu: async (pg) => { await pg.fill('#on', '2026-12-24'); await pg.fill('#hire', '2025-04-01'); return '次の付与 12日2027年10月1日（金）・あと281日直近の付与2026年10月1日に11日2025/10/1分の期限2027年9月30日まで2026/10/1分の期限2028年9月30日まで持てる日数の上限1日も使っていない場合21日年5日の取得2027年9月30日まで'; },
  'yukyu#part': async (pg) => { await pg.fill('#on', '2026-12-24'); await pg.selectOption('#type', 'd3'); await pg.fill('#hire', '2026-10-01'); return '次の付与 5日2027年4月1日'; },
  'yukyu#err': async (pg) => { await pg.fill('#hire', ''); return '入社日を入れてください'; },
  ikuji: async () => '1か月（67%）開始から180日まで167,493円',
  'ikuji#father': async (pg) => { await pg.selectOption('#who', 'father'); await pg.selectOption('#length', 'w2'); await pg.fill('#man', '30'); return '総額の目安 112,000円'; },
  'ikuji#encho': async (pg) => { await pg.selectOption('#length', 'y15'); return '2028/7/13'; },
  'ikuji#plus': async (pg) => { await pg.selectOption('#who', 'father'); await pg.selectOption('#length', 'plus'); await pg.fill('#from', '2027-12-01'); return '2028/3/13'; },
  'ikuji#wage': async (pg) => { await pg.fill('#wage', '12'); return '給料による減額'; },
  'ikuji#err': async (pg) => { await pg.fill('#man', ''); return '月給を入れてください'; },
  shobyo: async (pg) => { await pg.fill('#start', '2027-01-04'); await pg.fill('#end', '2027-02-02'); return '総額の目安 180,009円'; },
  'shobyo#short': async (pg) => { await pg.fill('#man', '50'); await pg.check('#short'); return '1日あたり7,113円'; },
  'shobyo#wait': async (pg) => { await pg.fill('#start', '2027-01-04'); await pg.fill('#end', '2027-01-06'); return '待期'; },
  'shobyo#pay': async (pg) => { await pg.fill('#start', '2027-01-04'); await pg.fill('#end', '2027-01-31'); await pg.fill('#pay', '2000'); return '総額の目安 116,675円'; },
  'shobyo#over': async (pg) => { await pg.fill('#pay', '10000'); return '支給されません'; },
  'shobyo#err': async (pg) => { await pg.fill('#man', ''); return '月給を入れてください'; },
  iryohi: async () => '税金が約30,200円安くなります',
  'iryohi#slip': async (pg) => { await pg.click('[data-tab="slip"]'); await pg.fill('#after', '5200000'); await pg.fill('#kojo', '1710000'); return '税金が約59,800円安くなります'; },
  'iryohi#low': async (pg) => { await pg.fill('#paid', '80000'); return '医療費控除は受けられません'; },
  'iryohi#self': async (pg) => { await pg.fill('#paid', '80000'); await pg.click('summary'); await pg.fill('#otc', '50000'); return '控除額 38,000円'; },
  'iryohi#err': async (pg) => { await pg.fill('#paid', ''); return '医療費は0円〜10億円で入れてください'; },
  kogaku: async () => '自己負担の目安 92,940円',
  'kogaku#rei': async (pg) => { const empty = async (...ids) => { for (const id of ids) if ((await pg.inputValue(id)) !== '') throw new Error(`例の数字が残っている: ${id}`); }; await pg.click('[data-tab="o70"]'); await pg.fill('#stay1', '100'); await empty('#out1'); return '入院'; },
  'kogaku#gassan': async (pg) => { await pg.fill('#cost', '20'); await pg.click('#tool [data-panel="u70 mix"] summary'); await pg.fill('#cost2', '20'); await pg.fill('#cost3', '5'); return '33,060円 が戻ります'; },
  'kogaku#o70': async (pg) => { await pg.click('[data-tab="o70"]'); await pg.fill('#stay1', '50'); await pg.click('#tool [data-panel="o70 mix"] summary'); await pg.fill('#out2', '5'); return '自己負担の目安 61,500円'; },
  'kogaku#75': async (pg) => { await pg.click('[data-tab="o70"]'); await pg.fill('#stay1', '50'); await pg.check('#turn1'); return '自己負担の目安 30,750円'; },
  'kogaku#mix': async (pg) => { await pg.click('[data-tab="mix"]'); return '世帯の自己負担の目安 94,940円'; },
  'kogaku#old': async (pg) => { await pg.selectOption('#period', 'old'); return '自己負担の目安 87,430円'; },
  'kogaku#many': async (pg) => { await pg.check('#many'); return '自己負担の目安 44,400円'; },
  'kogaku#small': async (pg) => { await pg.fill('#cost', '10'); return '高額療養費はありません'; },
  'kogaku#err': async (pg) => { await pg.fill('#cost', ''); return '医療費を入れてください'; },
  sankyu: async (pg) => { await pg.fill('#date', '2027-07-01'); return '産休 2027/5/21（金） 〜 2027/8/26（木）'; },
  'sankyu#lmp': async (pg) => { await pg.selectOption('#mode', 'lmp'); await pg.fill('#date', '2026-09-24'); return '2027/7/1（木）'; },
  'sankyu#twin': async (pg) => { await pg.fill('#date', '2027-07-01'); await pg.check('#multiple'); return '1,000,000円（双子の場合）'; },
  'sankyu#err': async (pg) => { await pg.fill('#date', ''); return '出産予定日を入れてください'; },
  about: async () => {},
  privacy: async () => {},
};

/** すべての入力欄に、空・0・負・巨大な数などを入れ、例外・NaN などの表示・横のはみ出しがないか調べる（ページの中で動く）。 */
async function fuzz() {
  const bad = new Set();
  const tool = document.querySelector('.tool');
  if (!tool) return [];
  const fire = (e) => { for (const t of ['input', 'change']) e.dispatchEvent(new Event(t, { bubbles: true })); };
  const check = (why) => {
    // でたらめに作ったパスワードには、偶然「NaN」という並びができることがあるので、その文字列だけを除いて調べる
    const made = location.pathname.includes('/password/') ? [...tool.querySelectorAll('code')].map((x) => x.innerText) : [];
    const m = /NaN|undefined|Infinity|\[object|Invalid/.exec(made.reduce((s, x) => s.replace(x, ''), tool.innerText));
    if (m) bad.add(`${why} で「${m[0]}」と表示`);
    if (tool.querySelector('.xss')) bad.add(`${why} の入力がHTMLとして動く`);
    if (document.documentElement.scrollWidth > innerWidth + 1) bad.add(`${why} で横にはみ出し`);
  };
  const tabs = [...tool.querySelectorAll('[data-tab]')];
  for (const tab of tabs.length ? tabs : [null]) {
    tab?.click();
    for (const e of [...tool.querySelectorAll('input,select,textarea')].filter((x) => x.offsetParent)) {
      const key = ['checkbox', 'radio'].includes(e.type) ? 'checked' : 'value';
      const old = e[key];
      const picked = e.type === 'radio' && tool.querySelector(`input[name="${e.name}"]:checked`);
      const values = e.type === 'radio' ? [true] : key === 'checked' ? [true, false] : e.tagName === 'SELECT' ? [...e.options].map((o) => o.value)
        : e.type === 'date' ? ['', '0001-01-01', '2024-02-29', '9999-12-31']
        : e.type === 'number' ? ['', '0', '-1', '0.5', '99999999999999', '1e300'] : ['', '<b class="xss">x</b>'];
      for (const v of values) { e[key] = v; fire(e); check(`${e.id || e.className}=${v}`); }
      if (picked) { picked.checked = true; fire(picked); } else { e[key] = old; fire(e); }
    }
  }
  return [...bad];
}

// 「この入力のリンク」を新しいページで開いて、同じ結果になるか。URLから入る文字がHTMLとして動かないかは fuzz で見る。
const LIVE = ['timer'];
async function shareCheck(pg, slug) {
  const read = (p) => p.evaluate(() => [...document.querySelectorAll('.tool .result')].map((e) => e.innerText).join('\n'));
  if (!(await pg.$('#share'))) return ['「この入力のリンクをコピー」がない'];
  await pg.click('#share');
  await pg.waitForFunction(() => document.querySelector('#share').textContent !== 'この入力のリンクをコピー');
  const link = pg.url().split('#')[0] + await pg.evaluate(() => history.state.s);
  const p2 = await ctx.newPage(), errs = [];
  // head のいちばん後ろに置いた外部のプログラムの代わり。ここで入力内容が URL に残っていたら読まれてしまう
  await p2.addInitScript(() => { new MutationObserver((_, o) => { if (document.body) { window.seen = location.href; o.disconnect(); } }).observe(document, { childList: true, subtree: true }); });
  p2.on('pageerror', (e) => errs.push(`共有リンク: ${e.message}`));
  p2.on('console', (m) => m.type() === 'error' && errs.push(`共有リンク: ${m.text()}`));
  p2.on('requestfailed', (r) => errs.push(`共有リンク: 読み込めない ${r.url().replace(origin, '')} ${r.failure()?.errorText}`));
  await p2.goto(link, { waitUntil: 'load' });
  if ((await p2.evaluate(() => window.seen)) !== link.split('#')[0] || p2.url().includes('#')) errs.push('共有リンクの入力内容が URL に残っている');
  const [a, b] = [await read(pg), await read(p2)];
  if (!LIVE.includes(slug) && a !== b) errs.push(`共有リンクで結果が変わる: ${a.slice(0, 60).replace(/\n/g, '/')} → ${b.slice(0, 60).replace(/\n/g, '/')}`);
  if (slug === 'percent') { await p2.reload({ waitUntil: 'load' }); if (await read(p2) !== a) errs.push('読み直すと、共有リンクの入力が消える'); }
  await p2.close();
  return errs;
}

// 答えが画面の外にあるとき、下の帯に答えが出て、押すと答えが見えるか
const PEEK = ['tedori', 'nenshu', 'kakei', 'zangyo', 'nencho', 'jigyo'];
async function peekCheck(pg) {
  await pg.setViewportSize({ width: 360, height: 420 });
  const input = pg.locator('.tool input[type=number]:visible').first();
  if (await pg.isVisible('#peek')) return ['操作していないのに、答えの帯が出ている'];
  await input.focus(); await pg.keyboard.press('ArrowUp'); await pg.waitForTimeout(150);
  if (!(await pg.isVisible('#peek'))) return ['答えの帯が出ない'];
  const a = (await pg.textContent('#peek span')).trim(), b = (await pg.textContent('#out .big')).trim();
  await pg.click('#peek'); await pg.waitForTimeout(900);
  const errs = a === b ? [] : [`帯の答えが違う: ${a} / ${b}`];
  if (await pg.isVisible('#peek')) errs.push('答えの所へ動いても、帯が消えない');
  await pg.setViewportSize({ width: 360, height: 844 });
  return errs;
}

// ページごとに新しいプロセスを立ち上げると遅いので、4つまでを使い回す
const browser = await chromium.launch({ args: ['--renderer-process-limit=4'] });
const ctx = await browser.newContext({ viewport: { width: 360, height: 844 }, deviceScaleFactor: 1 });
let failed = 0;
async function run(slug) {
  const began = Date.now();
  const pg = await ctx.newPage();
  const errs = [];
  pg.on('pageerror', (e) => errs.push(e.message));
  pg.on('console', (m) => m.type() === 'error' && errs.push(m.text()));
  await pg.goto(origin + (slug ? `${slug.split('#')[0]}/` : ''), { waitUntil: 'load' });
  const expect = scenarios[slug] ? await scenarios[slug](pg).catch((e) => { errs.push(e.message); }) : null;
  if (slug === 'mojisu' && (await pg.textContent('#nosp')) !== '5') errs.push('文字数が5にならない');
  if (expect) {
    const txt = await pg.textContent('#out');
    if (!txt.includes(expect)) errs.push(`結果に「${expect}」がない: ${txt.slice(0, 80)}`);
  }
  if (tools.some((t) => t.slug === slug.split('#')[0]) && !noShare.includes(slug.split('#')[0])) errs.push(...await shareCheck(pg, slug.split('#')[0]));
  if (PEEK.includes(slug)) errs.push(...await peekCheck(pg));
  const og = await pg.getAttribute('meta[property="og:image"]', 'content');
  const ogRes = og && await pg.request.get(og.replace(site.baseUrl.replace(/\/$/, '') + '/', origin));
  if (!ogRes || !ogRes.ok() || ogRes.headers()['content-type'] !== 'image/png') errs.push(`OGP画像が開けない: ${og}`);
  const overflow = await pg.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
  if (overflow) errs.push('横にはみ出している（スマホ幅）');
  if (shots) await pg.screenshot({ path: join(shots, `${(slug || 'top').replace(/[#/]/g, '-')}.png`), fullPage: false });
  if (!slug.includes('#')) errs.push(...(await pg.evaluate(fuzz)).slice(0, 5));
  console.log(`${errs.length ? '✗' : '✓'} /${slug}${errs.length ? '  ' + errs.join(' | ') : ''}${process.env.SMOKE_TIME ? ` ${Date.now() - began}ms` : ''}`);
  failed += errs.length ? 1 : 0;
  await pg.close();
}
// 1ページずつ独立しているので、同時に調べる（数は SMOKE_WORKERS で変えられる。ふだんは4つ）。
const workers = Math.min(16, Math.max(1, Number(process.env.SMOKE_WORKERS) || 4));
const queue = Object.keys(scenarios).concat(tools.map((t) => t.slug).filter((s) => !(s in scenarios)), guides.map((g) => `guide/${g.slug}`));
await Promise.all(Array.from({ length: workers }, async () => { while (queue.length) await run(queue.shift()); }));
await browser.close();
server.close();
process.exit(failed ? 1 : 0);
