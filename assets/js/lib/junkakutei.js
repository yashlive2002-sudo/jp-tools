// 準確定申告（亡くなった人の所得税の申告）の期限と、必要かどうかの目安。DOM に触らない純粋関数。日付は UTC の0時のミリ秒。
// 出典（2026年12月に原文を確認）: 国税庁 No.2022（知った日の翌日から4か月、前の年の分、控除の範囲）、No.1600（年金400万円・20万円）、No.1900（給料の人）、
// 質疑応答「民法上の相続人が不存在の場合の準確定申告の手続」（申告しなければならない場合と、還付を受けるための申告の区別）。
import { monthsEnd, nextOpen } from './okuyami.js';

export const NENKIN = { none: '受け取っていない', low: '1年に400万円以下', high: '1年に400万円を超える' };
export const KYUYO = { none: 'なかった', one: '1か所', many: '2か所以上、または年2,000万円を超える' };

/**
 * died：亡くなった日、known：亡くなったことを知った日（同じなら省く）、jigyo：事業・家賃・副業などの所得、
 * gensen：源泉徴収された所得税がある、unfiled：前の年の分の申告が必要なのに、まだ出していない。
 * need は must（納める税金があれば必要）/ check（確かめる）/ no。
 */
export function junkakutei({ died, known = died, nenkin = 'none', kyuyo = 'none', jigyo = false, gensen = false, unfiled = false }) {
  if (!Number.isFinite(died) || !Number.isFinite(known)) throw new Error('亡くなった日を入れてください');
  if (known < died) throw new Error('「知った日」が、亡くなった日より前になっています');
  const d = new Date(died), y = d.getUTCFullYear(); if (y < 2015 || y > 2100) throw new Error('2015年〜2100年の日付を入れてください');
  if (!(nenkin in NENKIN) || !(kyuyo in KYUYO)) throw new Error('収入を選んでください');
  const limit = monthsEnd(known, 4), open = nextOpen(limit);
  // 前の年の分も4か月になるのは、1月1日から申告の期限（3月15日。休みの日なら次の平日）までに亡くなった人
  const early = died <= nextOpen(Date.UTC(y, 2, 15));
  const need = jigyo || nenkin === 'high' || kyuyo === 'many' ? 'must' : nenkin !== 'none' && kyuyo !== 'none' ? 'check' : 'no';
  return { year: y, limit, moved: open === limit ? null : open, early, both: early && unfiled, need, refund: gensen };
}
