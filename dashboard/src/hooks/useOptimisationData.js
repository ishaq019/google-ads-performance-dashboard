import { useEffect, useMemo, useState } from "react";
import { loadCsv } from "../utils/loadCsv";
import { pickCol } from "../utils/schema";
import { toNum } from "../utils/format";

function isDateLike(v) {
  const s = String(v ?? "").trim();
  if (!s) return false;
  // Accept YYYY-MM-DD or DD/MM/YYYY etc
  return /\d{4}[-/]\d{1,2}[-/]\d{1,2}/.test(s) || /\d{1,2}[-/]\d{1,2}[-/]\d{2,4}/.test(s);
}

function normalize(raw) {
  if (!raw?.length) return { rows: [], mode: "unknown" };

  const s = raw[0];

  // Candidate columns
  const scoreCol = pickCol(s, ["optimisation score", "optimization score", "score"]);
  const nameCol = pickCol(s, ["campaign", "campaign name", "entity", "name"]);
  const dateCol = pickCol(s, ["date", "day"]);

  // Determine if we have a usable time series
  const hasDate = dateCol && raw.some((r) => isDateLike(r[dateCol]));
  const mode = hasDate ? "time_series" : "ranking";

  const rows = raw.map((r, idx) => {
    const scoreRaw = r[scoreCol];
    // Google sometimes stores score as "0.82" or "82%" or "82"
    const scoreStr = String(scoreRaw ?? "").trim();
    let score = 0;

    if (scoreStr.endsWith("%")) score = toNum(scoreStr.replace("%", "")) / 100;
    else {
      const n = toNum(scoreStr);
      // if >1 assume percent-like
      score = n > 1 ? n / 100 : n;
    }

    return {
      __key: `os-${idx}`,
      name: String(r[nameCol] ?? "Account").trim(),
      date: dateCol ? String(r[dateCol] ?? "").trim() : "",
      score: Number.isFinite(score) ? score : 0,
    };
  });

  return { rows, mode };
}

export function useOptimisationData() {
  const [raw, setRaw] = useState([]);
  const [err, setErr] = useState("");

  useEffect(() => {
    loadCsv("/data/optimisation_score_clean.csv")
      .then(setRaw)
      .catch((e) => setErr(String(e)));
  }, []);

  const { rows, mode } = useMemo(() => normalize(raw), [raw]);

  return { rows, mode, err };
}
