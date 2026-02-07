import { useEffect, useMemo, useState } from "react";
import { loadCsv } from "../utils/loadCsv";

import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from "recharts";


function toNum(x) {
  if (x === null || x === undefined) return 0;
  const s = String(x).replace(/,/g, "").replace("₹", "").trim();
  if (s === "") return 0;
  const n = Number(s);
  return Number.isFinite(n) ? n : 0;
}

export default function CsvTest() {
  const [rows, setRows] = useState([]);
  const [error, setError] = useState("");

  useEffect(() => {
    loadCsv("/data/time_series_clean.csv")
      .then(setRows)
      .catch((e) => setError(String(e)));
  }, []);

  // Convert strings to typed numbers
  const typed = useMemo(() => {
    return rows.map((r) => ({
      date: r.date,
      clicks: toNum(r.clicks),
      impressions: toNum(r.impressions),
      ctr: r.ctr === "" || r.ctr == null ? null : Number(r.ctr), // keep null if missing
      avg_cpc: toNum(r.avg_cpc),
    }));
  }, [rows]);

  // Compute KPIs like your notebook
  const kpis = useMemo(() => {
    const totalClicks = typed.reduce((s, r) => s + r.clicks, 0);
    const totalImpr = typed.reduce((s, r) => s + r.impressions, 0);
    const overallCtr = totalImpr > 0 ? totalClicks / totalImpr : 0;

    // Weighted avg CPC = sum(avg_cpc * clicks) / sum(clicks)
    const clickSum = totalClicks;
    const weightedAvgCpc =
      clickSum > 0
        ? typed.reduce((s, r) => s + r.avg_cpc * r.clicks, 0) / clickSum
        : 0;

    const zeroImprDays = typed.filter((r) => r.impressions === 0).length;
    const zeroClickDays = typed.filter((r) => r.clicks === 0).length;

    return { totalClicks, totalImpr, overallCtr, weightedAvgCpc, zeroImprDays, zeroClickDays };
  }, [typed]);

  if (error) return <div style={{ padding: 16 }}>Error: {error}</div>;
  if (!rows.length) return <div style={{ padding: 16 }}>Loading…</div>;

//   const sample = typed.slice(0, 5);

  return (
  <div style={{ padding: 16 }}>
    <h2>CSV KPI Test</h2>

    <div style={{ display: "grid", gridTemplateColumns: "repeat(6, minmax(0, 1fr))", gap: 12 }}>
      <Kpi label="Total Clicks" value={kpis.totalClicks.toLocaleString()} />
      <Kpi label="Total Impressions" value={kpis.totalImpr.toLocaleString()} />
      <Kpi label="Overall CTR" value={(kpis.overallCtr * 100).toFixed(2) + "%"} />
      <Kpi label="Weighted Avg CPC" value={"₹" + kpis.weightedAvgCpc.toFixed(2)} />
      <Kpi label="Zero Impr Days" value={String(kpis.zeroImprDays)} />
      <Kpi label="Zero Click Days" value={String(kpis.zeroClickDays)} />
    </div>

    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16, marginTop: 16 }}>
      <ChartCard title="CTR Trend (Daily)">
        <ResponsiveContainer width="100%" height={300}>
          <LineChart data={typed}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="date" hide />
            <YAxis tickFormatter={(v) => (v * 100).toFixed(0) + "%"} />
            <Tooltip formatter={(v) => (Number(v) * 100).toFixed(2) + "%"} />
            <Line type="monotone" dataKey="ctr" dot={false} />
          </LineChart>
        </ResponsiveContainer>
      </ChartCard>

      <ChartCard title="Avg CPC Trend (Daily)">
        <ResponsiveContainer width="100%" height={300}>
          <LineChart data={typed}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="date" hide />
            <YAxis tickFormatter={(v) => "₹" + Number(v).toFixed(0)} />
            <Tooltip formatter={(v) => "₹" + Number(v).toFixed(2)} />
            <Line type="monotone" dataKey="avg_cpc" dot={false} />
          </LineChart>
        </ResponsiveContainer>
      </ChartCard>
    </div>

    <h3 style={{ marginTop: 16 }}>Typed sample (first 5 rows)</h3>
    <pre style={{ background: "#f6f6f6", padding: 12, borderRadius: 8 }}>
      {JSON.stringify(typed.slice(0, 5), null, 2)}
    </pre>
  </div>
);

}

function Kpi({ label, value }) {
  return (
    <div style={{ border: "1px solid #ddd", borderRadius: 8, padding: 12 }}>
      <div style={{ fontSize: 12, opacity: 0.7 }}>{label}</div>
      <div style={{ fontSize: 20, fontWeight: 700 }}>{value}</div>
    </div>
  );

function ChartCard({ title, children }) {
  return (
    <div style={{ border: "1px solid #ddd", borderRadius: 8, padding: 12 }}>
      <div style={{ fontWeight: 700, marginBottom: 8 }}>{title}</div>
      {children}
    </div>
  );
}

}
