import { safeDiv, toNum } from "./format";

export function sum(rows, key) {
  return rows.reduce((acc, r) => acc + toNum(r[key]), 0);
}

export function groupBy(rows, keyFn) {
  const m = new Map();
  for (const r of rows) {
    const k = keyFn(r);
    if (!m.has(k)) m.set(k, []);
    m.get(k).push(r);
  }
  return m;
}

export function topN(rows, n, key) {
  return [...rows].sort((a, b) => toNum(b[key]) - toNum(a[key])).slice(0, n);
}

export function weightedAvg(rows, valueKey, weightKey) {
  const w = rows.reduce((acc, r) => acc + toNum(r[weightKey]), 0);
  if (w === 0) return 0;
  const s = rows.reduce((acc, r) => acc + toNum(r[valueKey]) * toNum(r[weightKey]), 0);
  return s / w;
}

export function ctr(clicks, impressions) {
  return safeDiv(clicks, impressions);
}
