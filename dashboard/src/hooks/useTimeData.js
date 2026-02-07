import { useEffect, useMemo, useState } from "react";
import { loadCsv } from "../utils/loadCsv";
import { pickCol } from "../utils/schema";
import { toNum } from "../utils/format";

const DAY_ORDER = ["Sunday","Monday","Tuesday","Wednesday","Thursday","Friday","Saturday","Sun","Mon","Tue","Wed","Thu","Fri","Sat"];

function normalizeEachHour(raw) {
  if (!raw?.length) return [];

  const s = raw[0];
  const dayCol = pickCol(s, ["day", "day of week", "weekday"]);
  const hourCol = pickCol(s, ["hour", "hour of day"]);
  const clicksCol = pickCol(s, ["clicks"]);
  const imprCol = pickCol(s, ["impressions", "impr"]);
  const costCol = pickCol(s, ["cost"]);

  return raw.map((r, idx) => ({
    __key: `eh-${idx}`,
    day: String(r[dayCol] ?? "").trim(),
    hour: toNum(r[hourCol]),
    clicks: toNum(r[clicksCol]),
    impressions: toNum(r[imprCol]),
    cost: toNum(r[costCol]),
  })).filter(x => x.day && Number.isFinite(x.hour));
}

function uniqueOrderedDays(rows) {
  const set = new Set(rows.map(r => r.day));
  const ordered = DAY_ORDER.filter(d => set.has(d));
  return ordered.length ? ordered : Array.from(set);
}

export function useTimeData() {
  const [eachRaw, setEachRaw] = useState([]);
  const [err, setErr] = useState("");

  useEffect(() => {
    loadCsv("/data/day_hour_by_each_hour_clean.csv")
      .then(setEachRaw)
      .catch((e) => setErr(String(e)));
  }, []);

  const each = useMemo(() => normalizeEachHour(eachRaw), [eachRaw]);

  const days = useMemo(() => uniqueOrderedDays(each), [each]);
  const hours = useMemo(() => Array.from({ length: 24 }, (_, i) => i), []);

  // Maps for fast heatmap access
  const maps = useMemo(() => {
    const mClicks = new Map();
    const mImpr = new Map();
    const mCost = new Map();

    for (const r of each) {
      const key = `${r.day}|${r.hour}`;
      mClicks.set(key, r.clicks);
      mImpr.set(key, r.impressions);
      mCost.set(key, r.cost);
    }

    return { mClicks, mImpr, mCost };
  }, [each]);

  const dayTotals = useMemo(() => {
    const m = new Map();
    for (const d of days) m.set(d, { day: d, clicks: 0, impressions: 0, cost: 0 });
    for (const r of each) {
      const row = m.get(r.day) || { day: r.day, clicks: 0, impressions: 0, cost: 0 };
      row.clicks += r.clicks;
      row.impressions += r.impressions;
      row.cost += r.cost;
      m.set(r.day, row);
    }
    return Array.from(m.values());
  }, [each, days]);

  const hourTotals = useMemo(() => {
    const m = new Map();
    for (const h of hours) m.set(h, { hour: h, clicks: 0, impressions: 0, cost: 0 });
    for (const r of each) {
      const row = m.get(r.hour) || { hour: r.hour, clicks: 0, impressions: 0, cost: 0 };
      row.clicks += r.clicks;
      row.impressions += r.impressions;
      row.cost += r.cost;
      m.set(r.hour, row);
    }
    return Array.from(m.values()).sort((a, b) => a.hour - b.hour);
  }, [each, hours]);

  const topSlots = useMemo(() => {
    // Top 10 by clicks, then by impressions, then by cost
    return [...each]
      .sort((a, b) => b.clicks - a.clicks || b.impressions - a.impressions || b.cost - a.cost)
      .slice(0, 10)
      .map((r) => ({
        ...r,
        slot: `${r.day} @ ${r.hour}:00`,
      }));
  }, [each]);

  return { eachRaw, each, days, hours, maps, dayTotals, hourTotals, topSlots, err };
}
