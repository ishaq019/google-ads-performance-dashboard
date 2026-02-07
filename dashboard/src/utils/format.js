export function toNum(v) {
  if (v == null) return 0;
  if (typeof v === "number") return Number.isFinite(v) ? v : 0;
  const s = String(v).trim();
  if (!s) return 0;

  // remove currency, commas, spaces
  const cleaned = s.replace(/₹/g, "").replace(/,/g, "").trim();
  const n = Number(cleaned);
  return Number.isFinite(n) ? n : 0;
}

export function safeDiv(a, b) {
  const x = toNum(a);
  const y = toNum(b);
  return y === 0 ? 0 : x / y;
}

export function money(v) {
  const n = toNum(v);
  return "₹" + n.toFixed(2);
}

export function pct01(v) {
  const n = Number(v);
  if (!Number.isFinite(n)) return "0.00%";
  return (n * 100).toFixed(2) + "%";
}

export function shortInt(v) {
  const n = Math.round(toNum(v));
  return n.toLocaleString();
}
