// ふりがな → ローマ字（ヘボン式）。DOM に触らない純粋関数。
//
// パスポートの表記ルール（撥音は B・M・P の前で M、促音は子音を重ね CH の前は T、長音の「お」「う」は書かず、
// 末尾の「おお」は OO）は、外務省の「ヘボン式ローマ字綴方表」と都道府県の旅券窓口の案内による（2026年12月に検索結果で確認）。
// https://www.ezairyu.mofa.go.jp/passport/hebon.html
// https://www.hyogo-passport.jp/main/hebon.html

const ROWS = `あa いi うu えe おo
かka きki くku けke こko
さsa しshi すsu せse そso
たta ちchi つtsu てte とto
なna にni ぬnu ねne のno
はha ひhi ふfu へhe ほho
まma みmi むmu めme もmo
やya ゆyu よyo
らra りri るru れre ろro
わwa ゐi ゑe をo
がga ぎgi ぐgu げge ごgo
ざza じji ずzu ぜze ぞzo
だda ぢji づzu でde どdo
ばba びbi ぶbu べbe ぼbo
ぱpa ぴpi ぷpu ぺpe ぽpo`;
export const BASIC = Object.fromEntries(ROWS.split(/\s+/).map((s) => [s[0], s.slice(1)]));

const YOON = {};
for (const [kana, head] of Object.entries({ き: 'ky', し: 'sh', ち: 'ch', に: 'ny', ひ: 'hy', み: 'my', り: 'ry', ぎ: 'gy', じ: 'j', ぢ: 'j', び: 'by', ぴ: 'py' })) {
  YOON[`${kana}ゃ`] = `${head}a`; YOON[`${kana}ゅ`] = `${head}u`; YOON[`${kana}ょ`] = `${head}o`;
}
export { YOON };

// 外来語の音。パスポートの綴方表にはないので「ふつうの変換」だけで使う。
const FOREIGN = {
  ふぁ: 'fa', ふぃ: 'fi', ふぇ: 'fe', ふぉ: 'fo', てぃ: 'ti', でぃ: 'di', とぅ: 'tu', どぅ: 'du', でゅ: 'dyu',
  しぇ: 'she', じぇ: 'je', ちぇ: 'che', うぃ: 'wi', うぇ: 'we', うぉ: 'wo', つぁ: 'tsa', つぇ: 'tse', つぉ: 'tso',
  ゔぁ: 'va', ゔぃ: 'vi', ゔぇ: 've', ゔぉ: 'vo', ゔ: 'vu',
};

/** 半角カナ・カタカナをひらがなにそろえる。 */
export const toHiragana = (s) => String(s ?? '').normalize('NFKC').replace(/[ァ-ヶ]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0x60));

/** 1語（区切りなし）を音の並びにする。 */
function moras(word, passport) {
  const out = [];
  for (let i = 0; i < word.length; i++) {
    const two = word.slice(i, i + 2);
    const c = word[i];
    if (passport && two.length === 2 && FOREIGN[two]) throw new Error(`「${two}」はパスポートの綴方表にない音です。旅券の窓口で確認してください`);
    if (two.length === 2 && YOON[two]) { out.push({ kana: two, r: YOON[two] }); i++; }
    else if (two.length === 2 && FOREIGN[two] && !passport) { out.push({ kana: two, r: FOREIGN[two] }); i++; }
    else if (c === 'ん' || c === 'っ' || c === 'ー') out.push({ kana: c, r: '' });
    else if (BASIC[c]) out.push({ kana: c, r: BASIC[c] });
    else if (FOREIGN[c] && !passport) out.push({ kana: c, r: FOREIGN[c] });
    else if (/[ぁぃぅぇぉゃゅょゎゔ]/.test(c)) {
      throw new Error(passport
        ? `「${c}」はパスポートの綴方表にない音です。旅券の窓口で確認してください`
        : `「${c}」はこの組み合わせでは変換できません`);
    } else if (/\p{Script=Han}/u.test(c)) throw new Error('漢字は変換できません。読み方をひらがなかカタカナで入れてください');
    else throw new Error(`「${c}」は変換できません。ひらがなかカタカナで入れてください`);
  }
  return out;
}

/**
 * 1語をローマ字にする。
 * @param {'passport'|'oh'|'spelled'} style passport=長音を省く／oh=長い「お」を OH／spelled=ふりがなのとおり
 * @param {boolean} last 名前の末尾の語か（末尾の「おお」は OO）
 */
function convertWord(word, { style, passport, last }) {
  const list = moras(word, passport);
  let out = '';
  let long = false;
  let prevLong = false; // 直前の「う・お」を長音として扱ったか（長音は続けて2つ省かない：大内 → OUCHI）
  for (let i = 0; i < list.length; i++) {
    const { kana, r } = list[i];
    const next = list[i + 1];
    const afterLong = prevLong;
    prevLong = false;
    if (kana === 'っ') {
      const head = next?.r?.[0];
      if (!head || 'aiueon'.includes(head)) throw new Error('「っ」のあとに子音がないため変換できません');
      out += next.r.startsWith('ch') ? 't' : head;
    } else if (kana === 'ん') {
      const head = next?.r?.[0] ?? '';
      if (passport) out += /[bmp]/.test(head) ? 'm' : 'n';
      else out += /[aiueoy]/.test(head) ? "n'" : 'n';
    } else if (kana === 'ー') {
      const v = out.slice(-1);
      if (!/[aiueo]/.test(v)) throw new Error('「ー」の前に伸ばす音がありません');
      if (!passport) out += v;
      else long = true;
    } else if (!afterLong && ((kana === 'う' && /[ou]$/.test(out)) || (kana === 'お' && out.endsWith('o')))) {
      // 長音。末尾の「おお」は省かない。
      if (kana === 'お' && last && i === list.length - 1) out += 'o';
      else {
        long = true;
        prevLong = true;
        if (style === 'spelled') out += r;
        else if (style === 'oh' && out.endsWith('o')) out += 'h';
      }
    } else out += r;
  }
  return { out, long };
}

/** 区切り（空白・中黒）の前後は別の語として扱い、長音とみなさない。 */
function convertName(text, style, passport) {
  const words = toHiragana(text).split(/[\s・･]+/).filter(Boolean);
  const parts = words.map((w, i) => convertWord(w, { style, passport, last: i === words.length - 1 }));
  return { out: parts.map((p) => p.out).join(passport ? '' : ' '), long: parts.some((p) => p.long) };
}

/**
 * パスポート用の表記（大文字）。長音がある場合は、ほかの書き方も返す。
 * @returns {{hepburn: string, oh: string|null, spelled: string|null}}
 */
export function passportRomaji(text) {
  if (toHiragana(text).trim() === '') return { hepburn: '', oh: null, spelled: null };
  const base = convertName(text, 'passport', true);
  const hepburn = base.out.toUpperCase();
  if (!base.long) return { hepburn, oh: null, spelled: null };
  const alt = (style) => {
    const s = convertName(text, style, true).out.toUpperCase();
    return s === hepburn ? null : s;
  };
  return { hepburn, oh: alt('oh'), spelled: alt('spelled') };
}

/** ふつうの変換（ふりがなのとおり、小文字）。改行と空白は残し、句読点は半角にする。 */
export function toRomaji(text) {
  const marks = { '、': ', ', '。': '. ', '！': '!', '？': '?' };
  return toHiragana(text)
    .split(/([\s、。!?,.・「」0-9a-zA-Z()'"-]+)/)
    .map((chunk, i) => (i % 2
      ? chunk.replace(/[、。]/g, (c) => marks[c]).replace(/[・]/g, ' ').replace(/[「」]/g, '"')
      : convertWord(chunk, { style: 'spelled', passport: false, last: true }).out))
    .join('');
}
