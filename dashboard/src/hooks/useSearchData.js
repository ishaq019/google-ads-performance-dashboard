// dashboard/src/hooks/useSearchData.js
import { useEffect, useMemo, useState } from "react";
import Papa from "papaparse";

/**
 * Goal:
 * Load 2 CSVs:
 *  - /data/searches_search_terms_clean.csv
 *  - /data/searches_words_clean.csv
 *
 * Output rows are normalized to a strict schema:
 * { term, cost, clicks, impressions, ctr, avg_cpc, conversions, interactions }
 *
 * Why this file exists:
 * Google Ads CSV headers vary. This hook auto-detects columns & parses INR/%, commas safely.
 */

const FILES = {
  terms: "/data/searches_search_terms_clean.csv",
  words: "/data/searches_words_clean.csv",
};

function slug(h) {
  return String(h || "")
    .trim()
    .toLowerCase()
    .replace(/\s+/g, "_")
    .replace(/[^\w_]/g, "");
}

function toNum(v) {
  if (v === null || v === undefined) return 0;
  const s = String(v).trim();
  if (!s) return 0;

  const isPercent = s.includes("%");
  const cleaned = s
    .replace(/₹/g, "")
    .replace(/,/g, "")
    .replace(/%/g, "")
    .replace(/[^\d.-]/g, ""); // keep digits . -

  const n = Number(cleaned);
  if (Number.isNaN(n)) return 0;

  return isPercent ? n / 100 : n;
}

function pickKey(cols, candidates) {
  // exact match first
  for (const c of candidates) if (cols.includes(c)) return c;
  // fuzzy contains
  for (const token of candidates) {
    const hit = cols.find((x) => x.includes(token));
    if (hit) return hit;
  }
  return null;
}

function normalize(rawRows) {
  if (!rawRows?.length) return [];

  const normalized = rawRows.map((r) => {
    const o = {};
    for (const [k, v] of Object.entries(r)) o[slug(k)] = v;
    return o;
  });

  const cols = Object.keys(normalized[0] || {});

  // term column possibilities
  const termKey =
    pickKey(cols, ["search_term", "search_terms", "query", "term"]) ||
    pickKey(cols, ["search_word", "search_words", "word"]);

  // numeric columns possibilities
  const costKey = pickKey(cols, ["cost", "spend", "amount_spent"]);
  const clicksKey = pickKey(cols, ["clicks"]);
  const imprKey = pickKey(cols, ["impressions", "impr"]);
  const ctrKey = pickKey(cols, ["ctr"]);
  const cpcKey = pickKey(cols, ["avg_cpc", "average_cpc", "cpc"]);
  const convKey = pickKey(cols, ["conversions", "conv"]);
  const interKey = pickKey(cols, ["interactions", "interaction"]);

  return normalized
    .map((r) => {
      const term = termKey ? String(r[termKey] ?? "").trim() : "";

      const clicks = clicksKey ? toNum(r[clicksKey]) : 0;
      const impressions = imprKey ? toNum(r[imprKey]) : 0;
      const cost = costKey ? toNum(r[costKey]) : 0;

      // CTR: if provided, parse; else compute clicks/impressions
      const ctr =
        ctrKey && r[ctrKey] !== undefined && r[ctrKey] !== ""
          ? toNum(r[ctrKey])
          : impressions > 0
          ? clicks / impressions
          : 0;

      // Avg CPC: if provided parse; else compute cost/clicks
      const avg_cpc =
        cpcKey && r[cpcKey] !== undefined && r[cpcKey] !== ""
          ? toNum(r[cpcKey])
          : clicks > 0
          ? cost / clicks
          : 0;

      const conversions = convKey ? toNum(r[convKey]) : 0;
      const interactions = interKey ? toNum(r[interKey]) : 0;

      return {
        term,
        cost,
        clicks,
        impressions,
        ctr,
        avg_cpc,
        conversions,
        interactions,
      };
    })
    .filter((x) => x.term); // remove blanks
}

async function fetchCsv(url) {
  const res = await fetch(url, { cache: "no-store" });
  if (!res.ok) throw new Error(`CSV not found: ${url} (HTTP ${res.status})`);
  const text = await res.text();

  const parsed = Papa.parse(text, {
    header: true,
    skipEmptyLines: true,
    dynamicTyping: false, // we do our own parsing
  });

  if (parsed.errors?.length) {
    // don't crash on minor errors, but keep first error for visibility
    console.warn("PapaParse errors:", parsed.errors);
  }

  return parsed.data || [];
}

function summarize(rows) {
  const totalCost = rows.reduce((a, r) => a + (r.cost || 0), 0);
  const totalClicks = rows.reduce((a, r) => a + (r.clicks || 0), 0);
  const totalImpr = rows.reduce((a, r) => a + (r.impressions || 0), 0);

  return {
    totalCost,
    totalClicks,
    totalImpr,
    overallCtr: totalImpr > 0 ? totalClicks / totalImpr : 0,
    weightedCpc: totalClicks > 0 ? totalCost / totalClicks : 0,
    totalConv: rows.reduce((a, r) => a + (r.conversions || 0), 0),
    totalInter: rows.reduce((a, r) => a + (r.interactions || 0), 0),
  };
}

export function useSearchData() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [terms, setTerms] = useState([]);
  const [words, setWords] = useState([]);

  useEffect(() => {
    let alive = true;

    (async () => {
      try {
        setLoading(true);
        setError("");

        const [rawTerms, rawWords] = await Promise.all([
          fetchCsv(FILES.terms),
          fetchCsv(FILES.words),
        ]);

        const t = normalize(rawTerms);
        const w = normalize(rawWords);

        if (alive) {
          setTerms(t);
          setWords(w);

          // hard proof for you (remove later)
          console.log("[useSearchData] terms:", t.length, "words:", w.length);
        }
      } catch (e) {
        if (alive) {
          setError(e?.message || String(e));
        }
      } finally {
        if (alive) {
          setLoading(false);
        }
      }
    })();

    return () => {
      alive = false;
    };
  }, []);

  const termsSummary = useMemo(() => summarize(terms), [terms]);
  const wordsSummary = useMemo(() => summarize(words), [words]);

  return {
    loading,
    error,
    terms,
    words,
    termsSummary,
    wordsSummary,
  };
}
