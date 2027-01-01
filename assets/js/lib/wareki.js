// 和暦⇔西暦の変換（明治以降）。日付は改元日で区切る。
export const ERAS = [
  { name: '令和', start: '2019-05-01' },
  { name: '平成', start: '1989-01-08' },
  { name: '昭和', start: '1926-12-25' },
  { name: '大正', start: '1912-07-30' },
  // 明治は1868-10-23の改元だが、慶応4年1月1日にさかのぼって適用された。
  { name: '明治', start: '1868-01-25' },
];

const pad = (n) => String(n).padStart(2, '0');
const iso = (y, m, d) => `${y}-${pad(m)}-${pad(d)}`;

export function isValidDate(y, m, d) {
  if (![y, m, d].every(Number.isInteger)) return false;
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d;
}

export function formatEraYear(n) {
  return n === 1 ? '元' : String(n);
}

/** 西暦の年月日 → 和暦。明治より前は null。 */
export function toWareki(y, m, d) {
  if (!isValidDate(y, m, d)) return null;
  const key = iso(y, m, d);
  for (const era of ERAS) {
    if (key >= era.start) {
      const eraYear = y - Number(era.start.slice(0, 4)) + 1;
      return { era: era.name, year: eraYear, label: `${era.name}${formatEraYear(eraYear)}年${m}月${d}日` };
    }
  }
  return null;
}

/** 西暦の年 → その年に使われた元号（改元年は2つ返る）。 */
export function erasOfYear(y) {
  if (!Number.isInteger(y)) return [];
  const out = [];
  for (const era of ERAS) {
    const sy = Number(era.start.slice(0, 4));
    const next = ERAS[ERAS.indexOf(era) - 1];
    const ey = next ? Number(next.start.slice(0, 4)) : Infinity;
    if (y >= sy && y <= ey) {
      const eraYear = y - sy + 1;
      out.push({ era: era.name, year: eraYear, label: `${era.name}${formatEraYear(eraYear)}年` });
    }
  }
  return out.reverse();
}

/** 和暦 → 西暦。年だけなら月日は省略可。範囲外なら null。 */
export function toSeireki(eraName, eraYear, m, d) {
  const era = ERAS.find((e) => e.name === eraName);
  if (!era || !Number.isInteger(eraYear) || eraYear < 1) return null;
  const y = Number(era.start.slice(0, 4)) + eraYear - 1;
  if (m === undefined) {
    const ok = erasOfYear(y).some((e) => e.era === eraName);
    return ok ? { year: y } : null;
  }
  if (!isValidDate(y, m, d)) return null;
  const w = toWareki(y, m, d);
  if (!w || w.era !== eraName) return null; // その元号の期間外
  return { year: y, month: m, day: d };
}

/**
 * 元号の期間外の書き方（平成32年、昭和64年3月など）が指す西暦と、実際の和暦。
 * 年だけのときは eras にその年の元号（改元の年は2つ）。計算できないときは null。
 */
export function overflowWareki(eraName, eraYear, m, d) {
  const era = ERAS.find((e) => e.name === eraName);
  if (!era || !Number.isInteger(eraYear) || eraYear < 1) return null;
  const year = Number(era.start.slice(0, 4)) + eraYear - 1;
  if (year > 2200) return null;
  if (m === undefined) {
    const eras = erasOfYear(year);
    return eras.length ? { year, eras } : null;
  }
  const w = toWareki(year, m, d);
  return w ? { year, eras: [w] } : null;
}
