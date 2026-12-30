// 医療費控除の明細書：領収書の一覧を、医療を受けた人・支払先ごとにまとめる。DOM に触らない純粋関数。
// 根拠：国税庁「令和8年分 確定申告の手引き」の医療費控除の明細書の記載要領
export const KUBUN = ['診療・治療', '医薬品購入', '介護保険サービス', 'その他の医療費'];
const KUBUN_WORDS = [/^(診療|治療|診療・治療|診察|入院|手術|歯科|歯)$/, /^(薬|薬代|医薬品|医薬品購入|市販薬|処方薬)$/, /^(介護|介護保険|介護保険サービス)$/, /^(その他|その他の医療費|通院費|交通費|器具|医療用器具)$/];
const GUESS = [[3, /通院|交通|バス|タクシー|電車|鉄道|地下鉄|メトロ|JR|補聴器|松葉/i], [1, /薬|ドラッグ|ファーマシー/], [2, /介護|デイサービス|デイケア|老健|特養/]];
const DATE = /^(?:(?:(\d{4})|(?:令和|R)(\d{1,2}))[-/.年])?\d{1,2}[-/.月]\d{1,2}日?$/;
const AMOUNT = /^[¥\\]?(\d{1,3}(?:,\d{3})+|\d+)円?$/;
const MAX_LINES = 1000, MAX_YEN = 1e8;

const amount = (s) => { const m = AMOUNT.exec(s); return m ? Number(m[1].replace(/,/g, '')) : null; };
export const guessKubun = (payee) => GUESS.find(([, re]) => re.test(payee.normalize('NFKC')))?.[0] ?? 0;

/** 1行を読む。「1,200」の区切りを外してから、タブ・「、」「,」・空白の順に、あるもので区切る。 */
function readLine(line) {
  const s = line.normalize('NFKC').trim().replace(/(^|\D)(\d{1,3}(?:,\d{3})+)(?!\d)/g, (_, pre, n) => pre + n.replace(/,/g, ''));
  const sep = s.includes('\t') ? '\t' : /[、,]/.test(s) ? /[、,]/ : /\s+/;
  const parts = s.split(sep).map((p) => p.trim().replace(/\s+/g, ' ')).filter(Boolean);
  const d = DATE.exec(parts[0] ?? '');
  if (d) parts.shift();
  const year = d?.[1] ? Number(d[1]) : d?.[2] ? 2018 + Number(d[2]) : null;
  const kubun = new Set(), nums = [];
  const kindOf = (p) => KUBUN_WORDS.findIndex((re) => re.test(p));
  // 表計算の「¥-」のように、戻った額がないことを示す横線は読みとばす
  if (parts.length > 3 && /^[¥\\]?\s*[-−–—―ー]$/.test(parts.at(-1)) && amount(parts.at(-2)) !== null) parts.pop();
  while (parts.length > 2) { // 金額と、そのあとに書かれた区分を、後ろから取る
    const last = parts.at(-1), a = amount(last), k = kindOf(last);
    if (a !== null) nums.unshift(a); else if (k >= 0 && !nums.length && amount(parts.at(-2)) !== null) kubun.add(k); else break;
    parts.pop();
  }
  if (parts.length < 2 || (!nums.length && amount(parts.at(-1)) !== null)) return { error: '「受けた人 支払先 金額」の順に書いてください' };
  if (!nums.length) return { error: '最後の金額が読めません' };
  if (nums.length > 2) return { error: '数字が3つ以上あります。「払った額 戻った額」の2つまでにしてください' };
  if (nums.some((n) => n > MAX_YEN)) return { error: '金額が大きすぎます（1行1億円まで）' };
  const [person, ...rest] = parts;
  for (let i = rest.length - 1; i >= 1; i--) if (kindOf(rest[i]) >= 0) kubun.add(kindOf(rest.splice(i, 1)[0]));
  const payee = rest.join(' ');
  // 「6500 戻り 3000」のような行は、後ろの3000を払った額と読み違えるので止める
  if (payee.split(' ').some((p) => /^[¥\\]?(\d{3,}|\d+円)$/.test(p))) return { error: '金額の間に言葉があります。「払った額 戻った額」は数字だけを続けて書いてください' };
  if (!kubun.size) kubun.add(guessKubun(payee));
  return { year, person, payee, kubun: [...kubun], paid: nums[0], back: nums[1] ?? 0 };
}

/** 一覧をまとめる。返す groups は、出てきた順に人をまとめ、その中で支払先ごと。back は、その支払先に払った額まで。 */
export function summarize(text) {
  const lines = String(text).split(/\r\n?|\n/), errors = [], map = new Map(), years = new Set();
  if (lines.length > MAX_LINES) throw new Error(`${MAX_LINES.toLocaleString('ja-JP')}行までにしてください`);
  let count = 0, first = true;
  lines.forEach((line, i) => {
    if (!line.trim()) return;
    const head = first; first = false;
    if (head && !/\d/.test(line.normalize('NFKC')) && /氏名|受けた|支払先|金額|払った/.test(line)) return; // 見出しの行
    const r = readLine(line);
    if (r.error) { errors.push({ line: i + 1, text: line.trim(), error: r.error }); return; }
    count++;
    if (r.year) years.add(r.year);
    const key = JSON.stringify([r.person, r.payee].map((s) => s.replace(/\s/g, '')));
    const g = map.get(key) ?? { person: r.person, payee: r.payee, kubun: new Set(), paid: 0, rawBack: 0, count: 0 };
    r.kubun.forEach((k) => g.kubun.add(k));
    g.paid += r.paid; g.rawBack += r.back; g.count++;
    map.set(key, g);
  });
  const all = [...map.values()].map((g) => ({ ...g, kubun: [...g.kubun].sort(), back: Math.min(g.rawBack, g.paid), over: Math.max(0, g.rawBack - g.paid) }));
  const people = [...new Set(all.map((g) => g.person.replace(/\s/g, '')))];
  const groups = people.flatMap((p) => all.filter((g) => g.person.replace(/\s/g, '') === p));
  const sum = (xs, k) => xs.reduce((t, x) => t + x[k], 0);
  return {
    groups, errors, count, years: [...years].sort(), paid: sum(groups, 'paid'), back: sum(groups, 'back'),
    byPerson: people.map((p) => { const xs = groups.filter((g) => g.person.replace(/\s/g, '') === p); return { person: xs[0].person, paid: sum(xs, 'paid'), back: sum(xs, 'back') }; }),
  };
}

/** 明細書の「控除額の計算」。notice は医療費通知の分（実際に払った額・戻った額）。shotoku を渡すと控除額まで出す。 */
export function kojoCalc({ paid, back, notice = { paid: 0, back: 0 }, shotoku = null }) {
  for (const [v, n] of [[notice.paid, '医療費通知の「実際に払った額」'], [notice.back, '医療費通知の「戻った額」'], [shotoku ?? 0, '所得の合計額']]) if (!Number.isFinite(v) || v < 0 || v > 1e10) throw new Error(`${n}は0円以上で入れてください`);
  const a = paid + Math.floor(notice.paid), b = back + Math.min(Math.floor(notice.back), Math.floor(notice.paid)), c = Math.max(0, a - b);
  if (shotoku === null) return { a, b, c };
  const e = Math.floor((Math.floor(shotoku) * 5) / 100), f = Math.min(e, 100000);
  return { a, b, c, d: Math.floor(shotoku), e, f, g: Math.min(2000000, Math.max(0, c - f)) };
}

/** 表計算ソフトやメモに貼れる、タブ区切りの表。 */
export function toTsv(groups) {
  const safe = (s) => (/^[=+\-@]/.test(s) ? `'${s}` : s);
  return [['医療を受けた方の氏名', '病院・薬局などの支払先', '医療費の区分', '支払った医療費の額', '補てんされる金額'], ...groups.map((g) => [safe(g.person), safe(g.payee), g.kubun.map((k) => KUBUN[k]).join('・'), g.paid, g.back])].map((r) => r.join('\t')).join('\n');
}
