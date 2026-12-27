import { test } from 'node:test';
import assert from 'node:assert/strict';
import { haito, withheld, RATE_TABLE } from '../assets/js/lib/haito.js';

const at = (kazei, o = {}) => haito({ div: 100000, shotoku: kazei + 1040000, kojo: 1040000, ...o });

test('源泉徴収は所得税15.315%と住民税5%', () => {
  assert.deepEqual(withheld(100000), { shotoku: 15315, jumin: 5000, total: 20315 });
});
test('課税所得100万円：総合課税だと所得税が給料の分まで減る（手計算と同じ）', () => {
  const r = haito({ div: 100000, shotoku: 2040000, kojo: 1040000 });
  // 所得税：(5万5,000円−1万円)×1.021=4万5,900円。配当がないときは5万1,000円
  assert.equal(r.sogo.shotoku, -5100);
  // 住民税：課税所得が10万円増えて1万円、配当控除が2,800円
  assert.equal(r.sogo.jumin, 7200);
  assert.equal(r.sogo.refund, 20315 - 2100);
  assert.equal(r.best, 'sogo');
});
test('課税所得800万円：申告しないほうがよい', () => {
  const r = haito({ div: 100000, shotoku: 8620000, kojo: 620000 });
  assert.deepEqual([r.sogo.shotoku, r.sogo.jumin], [13300, 7200]);
  assert.ok(r.sogo.total > r.none.total);
  assert.ok(Math.abs(r.sogo.total - 20473) <= 100);
  assert.equal(r.best, 'none');
});
test('率の表と実際の計算が合う', () => {
  assert.deepEqual(RATE_TABLE.map((x) => x.total), [2.095, 7.2, 17.41, 20.473, 30.683, 37.188]);
  for (const [kazei, i] of [[1000000, 0], [2500000, 1], [5000000, 2], [8000000, 3], [9500000, 4], [12000000, 5]]) {
    const shotoku = kazei + 620000, kojo = 620000 + (shotoku <= 4890000 ? 420000 : shotoku <= 6550000 ? 50000 : 0);
    const r = haito({ div: 100000, shotoku: kazei + kojo, kojo });
    assert.ok(Math.abs(r.sogo.total - RATE_TABLE[i].total * 1000) <= 200, `${kazei}: ${r.sogo.total}`);
  }
});
test('損失があると申告分離で戻る', () => {
  const r = at(3000000, { loss: 100000 });
  assert.equal(r.bunri.total, 0);
  assert.equal(r.bunri.refund, 20315);
  assert.equal(r.best, 'bunri');
  assert.ok(Math.abs(at(3000000).bunri.total - 20315) <= 100);
});
test('J-REITは配当控除がない', () => {
  assert.ok(at(1000000, { noCredit: true }).sogo.total > at(1000000).sogo.total);
});
test('収入が配当だけ（引ききれない控除がある）', () => {
  const r = haito({ div: 300000, shotoku: 0, kojo: 1040000 });
  assert.deepEqual([r.sogo.total, r.bunri.total, r.sogo.refund], [0, 0, 60945]);
});
test('基礎控除が小さくなる境目では、総合課税の税金が大きく増える', () => {
  const low = haito({ div: 100000, shotoku: 4700000, kojo: 1540000 });
  const cross = haito({ div: 100000, shotoku: 4850000, kojo: 1540000 });
  assert.ok(cross.sogo.shotoku > low.sogo.shotoku + 30000);
});
test('おかしな入力', () => {
  for (const div of [0, -1, NaN, 1e9]) assert.throws(() => haito({ div, shotoku: 0, kojo: 0 }));
  assert.throws(() => haito({ div: 1000000, shotoku: 23000000, kojo: 0 }));
});
