import test from 'node:test';
import assert from 'node:assert/strict';
import { clearExamples, clearExampleRows, examplesLeft } from '../assets/js/ui.js';

// 画面の代わりの、値と受け口だけを持つ欄
function fake(values) {
  const els = Object.fromEntries(Object.entries(values).map(([k, value]) => {
    const fns = [];
    return [k, { value, addEventListener: (_, f) => fns.push(f), type(v) { this.value = v; fns.forEach((f) => f()); } }];
  }));
  return { els, root: { querySelector: (s) => els[s] } };
}

test('clearExampleRows: 自分で行を入れると、さわっていない例の行が空になる', () => {
  const { els, root } = fake({ '#a1': '10000', '#c1': '1', '#a2': '5000', '#c2': '2', '#a3': '', '#c3': '' });
  clearExampleRows([['#a1', '#c1'], ['#a2', '#c2'], ['#a3', '#c3']], root);
  els['#a1'].type('3000');
  assert.deepEqual([els['#c1'].value, els['#a2'].value, els['#c2'].value], ['1', '', '']);
  els['#a3'].type('500');
  assert.deepEqual([els['#a1'].value, els['#a3'].value], ['3000', '500']); // 自分で入れた行は残る
});

test('clearExampleRows・clearExamples: 空や0を入れても例は消えない', () => {
  const { els, root } = fake({ '#a1': '1', '#a2': '2' });
  clearExampleRows([['#a1'], ['#a2']], root);
  clearExamples(['#a2'], ['#a1'], root);
  els['#a1'].type('');
  els['#a1'].type('0');
  assert.equal(els['#a2'].value, '2');
});

test('examplesLeft: 例の数字のままの欄を返す。使っていない欄は数えない', () => {
  const { els, root } = fake({ '#a': '1', '#b': '2', '#c': '3' });
  for (const e of Object.values(els)) e.defaultValue = e.value;
  const ids = ['#a', '#b', '#c'];
  assert.deepEqual(examplesLeft(ids, undefined, root), { left: ids, all: true });
  els['#b'].value = '5';
  assert.deepEqual(examplesLeft(ids, undefined, root), { left: ['#a', '#c'], all: false });
  assert.deepEqual(examplesLeft(ids, (s) => s !== '#a', root), { left: ['#c'], all: false });
  els['#a'].value = ''; els['#c'].value = '30';
  assert.deepEqual(examplesLeft(ids, undefined, root), { left: [], all: false });
});
