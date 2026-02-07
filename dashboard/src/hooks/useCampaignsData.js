import { useEffect, useMemo, useState } from "react";
import { loadCsv } from "../utils/loadCsv";
import { pickCol } from "../utils/schema";
import { toNum, safeDiv } from "../utils/format";

function normalizeCampaigns(raw) {
  if (!raw?.length) return [];
  const s = raw[0];

  const nameCol = pickCol(s, ["campaign", "campaign name"]);
  const costCol = pickCol(s, ["cost"]);
  const clicksCol = pickCol(s, ["clicks"]);
  const imprCol = pickCol(s, ["impressions"]);
  const ctrCol = pickCol(s, ["ctr"]);
  const cpcCol = pickCol(s, ["avg cpc", "average cpc", "cpc"]);

  return raw.map((r, idx) => {
    const clicks = toNum(r[clicksCol]);
    const impressions = toNum(r[imprCol]);
    const cost = toNum(r[costCol]);
    const ctr = ctrCol ? Number(r[ctrCol]) : safeDiv(clicks, impressions);
    const avg_cpc = cpcCol ? toNum(r[cpcCol]) : safeDiv(cost, clicks);

    return {
      __key: `c-${idx}-${r[nameCol] ?? ""}`,
      campaign: String(r[nameCol] ?? "").trim(),
      cost,
      clicks,
      impressions,
      ctr: Number.isFinite(ctr) ? ctr : 0,
      avg_cpc: Number.isFinite(avg_cpc) ? avg_cpc : 0,
    };
  });
}

function normalizeChanges(raw) {
  if (!raw?.length) return [];
  const s = raw[0];

  const nameCol = pickCol(s, ["campaign", "campaign name"]);
  const statusCol = pickCol(s, ["status"]);
  const costCol = pickCol(s, ["cost"]);
  const costDeltaCol = pickCol(s, ["cost Δ", "cost change", "cost delta", "cost_diff", "cost_diff"]);
  const clicksDeltaCol = pickCol(s, ["clicks Δ", "clicks change", "clicks delta", "clicks_diff"]);
  const cpcDeltaCol = pickCol(s, ["cpc Δ", "avg cpc Δ", "cpc change", "cpc delta", "avg_cpc_diff"]);

  // If your cleaned file uses different labels, this still tries to match.
  return raw.map((r, idx) => ({
    __key: `ch-${idx}-${r[nameCol] ?? ""}`,
    campaign: String(r[nameCol] ?? "").trim(),
    status: String(r[statusCol] ?? "").trim(),
    cost: toNum(r[costCol]),
    cost_delta: toNum(r[costDeltaCol]),
    clicks_delta: toNum(r[clicksDeltaCol]),
    cpc_delta: toNum(r[cpcDeltaCol]),
  }));
}

export function useCampaignsData() {
  const [campaignsRaw, setCampaignsRaw] = useState([]);
  const [changesRaw, setChangesRaw] = useState([]);
  const [err, setErr] = useState("");

  useEffect(() => {
    Promise.all([
      loadCsv("/data/campaigns_clean.csv"),
      loadCsv("/data/biggest_changes_clean.csv"),
    ])
      .then(([c, ch]) => {
        setCampaignsRaw(c);
        setChangesRaw(ch);
      })
      .catch((e) => setErr(String(e)));
  }, []);

  const campaigns = useMemo(() => normalizeCampaigns(campaignsRaw), [campaignsRaw]);
  const changes = useMemo(() => normalizeChanges(changesRaw), [changesRaw]);

  return { campaigns, changes, err };
}
