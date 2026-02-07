export function pickCol(sampleRow, candidates) {
  if (!sampleRow) return null;
  const cols = Object.keys(sampleRow);
  const low = cols.map((c) => ({ raw: c, low: c.toLowerCase().trim() }));

  for (const key of candidates) {
    const k = key.toLowerCase();
    const hit = low.find((c) => c.low === k || c.low.includes(k));
    if (hit) return hit.raw;
  }
  return null;
}
