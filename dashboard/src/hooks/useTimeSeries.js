import { useEffect, useMemo, useState } from "react";
import { loadCsv } from "../utils/loadCsv";
import { pickCol } from "../utils/schema";
import { toNum } from "../utils/format";

export function useTimeSeries() {
  const [raw, setRaw] = useState([]);
  const [err, setErr] = useState("");

  useEffect(() => {
    loadCsv("/data/time_series_clean.csv")
      .then(setRaw)
      .catch((e) => setErr(String(e)));
  }, []);

  const typed = useMemo(() => {
    if (!raw.length) return [];

    const sample = raw[0];
    const dateCol = pickCol(sample, ["date", "day"]);
    const clicksCol = pickCol(sample, ["clicks"]);
    const imprCol = pickCol(sample, ["impressions"]);
    const ctrCol = pickCol(sample, ["ctr"]);
    const cpcCol = pickCol(sample, ["avg_cpc", "average cpc", "cpc"]);

    return raw.map((r) => {
      const clicks = toNum(r[clicksCol]);
      const impressions = toNum(r[imprCol]);
      const ctr = ctrCol ? Number(r[ctrCol]) : (impressions > 0 ? clicks / impressions : 0);
      const avg_cpc = toNum(r[cpcCol]);
      return {
        date: String(r[dateCol] ?? "").trim(),
        clicks,
        impressions,
        ctr: Number.isFinite(ctr) ? ctr : 0,
        avg_cpc,
      };
    });
  }, [raw]);

  return { raw, typed, err };
}
