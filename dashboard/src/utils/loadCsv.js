import Papa from "papaparse";

export async function loadCsv(url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Failed to fetch ${url}: ${res.status}`);
  const text = await res.text();

  const parsed = Papa.parse(text, {
    header: true,
    skipEmptyLines: true,
    dynamicTyping: false,
  });

  if (parsed.errors?.length) {
    // keep strict but not fatal — show first issue
    console.warn("CSV parse warnings:", parsed.errors.slice(0, 3));
  }

  return parsed.data;
}
