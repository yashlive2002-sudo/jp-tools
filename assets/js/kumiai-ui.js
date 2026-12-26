// 健康保険の入力欄（gen:kumiai-inputs）の表示の切り替えと読み取り。給料・賞与・年収の手取りで共通。
import { checkKumiai } from './lib/tedori.js';
import { $, num } from './ui.js';

export const KUMIAI_IDS = ['#hoken', '#basisSelf', '#basisTotal', '#kRate', '#kKaigo'];

/**
 * 選んでいる年齢に合わせて欄を出し分け、入力を読む。
 * 戻り値: { kumiai, note, wait, error }。協会けんぽなら kumiai は undefined。
 * wait は「率がまだ入っていない」ときの案内文、error は計算できない入力の理由、note は計算できるが気をつける点。
 */
export function readKumiai(age) {
  const on = $('#hoken').value === 'kumiai', side = $('#basisSelf').checked ? '本人負担' : '会社＋本人', withKaigo = age === '40to64';
  $('#kumiaiBox').hidden = !on;
  $('#prefRow').hidden = on;
  $('#kaigoRow').hidden = !withKaigo;
  $('#kenkoLabel').textContent = `健康保険料率（${side}）`;
  $('#kaigoLabel').textContent = `介護保険料率（${side}）`;
  if (!on) return {};
  if ($('#kRate').value.trim() === '' || (withKaigo && $('#kKaigo').value.trim() === '')) return { wait: `組合の健康保険料率${withKaigo ? 'と介護保険料率' : ''}を入れると、ここに手取りが出ます。` };
  const kumiai = { basis: $('#basisSelf').checked ? 'self' : 'total', kenko: num($('#kRate').value), kaigo: withKaigo ? num($('#kKaigo').value) : 0 };
  const { error, note } = checkKumiai(kumiai);
  return error ? { error } : { kumiai, note };
}
