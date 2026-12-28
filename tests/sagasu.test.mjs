import test from 'node:test';
import assert from 'node:assert/strict';
import { entry, search, simplify, norm } from '../assets/js/lib/sagasu.js';
import { tools, keywords, categories } from '../site.config.mjs';

const entries = tools.map((t) => entry({ title: t.title, keys: keywords[t.slug], text: `${categories.find((c) => c.id === t.category).name} ${t.description}` }));
const top = (q, n = 3) => { const { scores } = search(entries, q); return tools.map((t, i) => [t.slug, scores[i]]).filter((x) => x[1] > 0).sort((a, b) => b[1] - a[1]).slice(0, n).map((x) => x[0]); };

test('探す：ふだんの言葉で、合うツールが3番目までに出る', () => {
  const list = [["手取り", "tedori"], ["月給20万", "tedori"], ["年収500万 手取り", "nenshu"], ["社保", "shakaihoken"], ["住民税 いくら", "juminzei"], ["わりかん", "warikan"], ["税抜き", "shohizei"], ["3割引", "percent"], ["6畳", "tsubo"], ["平方メートル 畳", "tsubo"], ["昭和60年", "wareki"], ["しつぎょうほけん", "shitsugyo"], ["ねんきん", "nenkingaku"], ["年金", "nenkingaku"], ["ゆうきゅう", "yukyu"], ["あと何日", "days"], ["年の差", "nenreisa"], ["家を売る 税金", "fudosan"], ["カードローン", "ribo"], ["産休 いつから", "sankyu"], ["扶養", "kabe"], ["割合", "percent"], ["平均", "heikin"], ["ローン　繰上", "kuriage"], ["要介護3", "kaigoservice"]];
  for (const [q, slug] of list) assert.ok(top(q).includes(slug), `${q} → ${top(q)}（${slug} が出ない）`);
});
test('探す：かな・全角の違いと、数字や「いくら」を外す決まり', () => {
  assert.equal(norm('ローンＡ４'), 'ろーんa4'); assert.deepEqual(simplify(['月給20万', '税抜き', '3割引', 'いくら']), ['月給', '税抜', '割引']);
  assert.ok(search(entries, '').scores.every((x) => x === 1)); assert.ok(search(entries, 'zzz').scores.every((x) => x === 0));
});
test('探す：全部には合わないときは、近いものを出して知らせる', () => {
  const r = search(entries, '年金 zzzz'); assert.equal(r.near, true); assert.ok(r.scores.some((x) => x > 0)); assert.equal(search(entries, '年金').near, false);
});
