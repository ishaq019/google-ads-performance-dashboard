import { useMemo } from "react";
import styles from "./Optimisation.module.css";
import Card from "../../components/UI/Card/Card.jsx";
import KpiCard from "../../components/UI/Card/KpiCard/KpiCard.jsx";
import DataTable from "../../components/UI/DataTable/DataTable.jsx";

import { useOptimisationData } from "../../hooks/useOptimisationData";
import { pct01 } from "../../utils/format";
import { topN } from "../../utils/metrics";

import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  BarChart,
  Bar,
} from "recharts";

export default function Optimisation() {
  const { rows, mode, err } = useOptimisationData();

  const kpis = useMemo(() => {
    if (!rows.length) return null;

    const avg = rows.reduce((s, r) => s + r.score, 0) / rows.length;
    const min = [...rows].sort((a, b) => a.score - b.score)[0];
    const max = [...rows].sort((a, b) => b.score - a.score)[0];

    // last: for time series, assume last row is latest after sort; else max key is fine
    const sortedByDate = [...rows].sort((a, b) => String(a.date).localeCompare(String(b.date)));
    const last = mode === "time_series" ? sortedByDate[sortedByDate.length - 1] : max;

    return { avg, min, max, last, sortedByDate };
  }, [rows, mode]);

  const ranking = useMemo(() => {
    // Show top 10 / bottom 10 if ranking mode; if time series, group by name
    if (!rows.length) return [];
    if (mode === "ranking") {
      // assume rows already represent entities
      return [...rows].sort((a, b) => b.score - a.score);
    }
    // time series but may still have multiple names; take latest per name
    const byName = new Map();
    for (const r of rows) {
      const prev = byName.get(r.name);
      if (!prev || String(r.date) > String(prev.date)) byName.set(r.name, r);
    }
    return Array.from(byName.values()).sort((a, b) => b.score - a.score);
  }, [rows, mode]);

  const top10 = useMemo(() => topN(ranking, 10, "score"), [ranking]);
  const bottom10 = useMemo(() => [...ranking].slice().sort((a, b) => a.score - b.score).slice(0, 10), [ranking]);

  const insights = useMemo(() => {
    if (!kpis) return [];
    const lines = [];
    lines.push(`Average optimisation score: ${pct01(kpis.avg)}.`);
    lines.push(`Lowest score: ${kpis.min?.name} — ${pct01(kpis.min?.score)}.`);
    lines.push(`Highest score: ${kpis.max?.name} — ${pct01(kpis.max?.score)}.`);
    if (mode === "time_series") {
      lines.push(`Latest score (by date): ${pct01(kpis.last?.score)} on ${kpis.last?.date}.`);
      lines.push("Strong signal if score improves consistently after applying recommendations; weak signal if it oscillates without changes.");
    } else {
      lines.push("Optimisation score is a Google estimate. Use it as a prioritization tool, not as a final performance metric.");
    }
    return lines;
  }, [kpis, mode]);

  if (err) {
    return (
      <div className={styles.wrap}>
        <Card title="Optimisation Score" subtitle="Failed to load CSV">
          <div className={styles.err}>{err}</div>
          <div className={styles.muted} style={{ marginTop: 10 }}>
            Required file:
            <ul>
              <li><b>public/data/optimisation_score_clean.csv</b></li>
            </ul>
          </div>
        </Card>
      </div>
    );
  }

  if (!rows.length) {
    return (
      <div className={styles.wrap}>
        <Card title="Optimisation Score" subtitle="Loading…">Loading…</Card>
      </div>
    );
  }

  return (
    <div className={styles.wrap}>
      <div className={styles.head}>
        <div>
          <h2>Optimisation Score</h2>
          <p>Google’s estimate of how well your account is set up to perform, based on applied recommendations.</p>
        </div>
        <div className={styles.modeBadge}>
          Mode: <b>{mode === "time_series" ? "Trend" : "Ranking"}</b>
        </div>
      </div>

      <Card title="Key Insights (auto from data)">
        <ul className={styles.insights}>
          {insights.map((t, i) => <li key={i}>{t}</li>)}
        </ul>
      </Card>

      <div className="kpiGrid">
        <div className={styles.kpiSpan3}>
          <KpiCard label="Avg Score" value={pct01(kpis.avg)} hint="Average across rows in the sheet." tone="neutral" />
        </div>
        <div className={styles.kpiSpan3}>
          <KpiCard label="Lowest Score" value={pct01(kpis.min.score)} hint={kpis.min.name} tone="warn" />
        </div>
        <div className={styles.kpiSpan3}>
          <KpiCard label="Highest Score" value={pct01(kpis.max.score)} hint={kpis.max.name} tone="good" />
        </div>
        <div className={styles.kpiSpan3}>
          <KpiCard
            label={mode === "time_series" ? "Latest Score" : "Top Entity Score"}
            value={pct01(kpis.last.score)}
            hint={mode === "time_series" ? `Date: ${kpis.last.date}` : kpis.last.name}
            tone="neutral"
          />
        </div>
      </div>

      <div className={styles.grid2}>
        <Card
          title={mode === "time_series" ? "Optimisation Score Trend" : "Top 10 Scores"}
          subtitle={mode === "time_series" ? "If this improves after changes, it suggests recommendations were adopted." : "Use this as a prioritization list."}
          right={<span className={styles.miniHint}>{mode === "time_series" ? "Line = score" : "Bar = score"}</span>}
        >
          <div className={styles.chart}>
            {mode === "time_series" ? (
              <ResponsiveContainer width="100%" height={320}>
                <LineChart data={kpis.sortedByDate}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.08)" />
                  <XAxis dataKey="date" hide />
                  <YAxis tickFormatter={(v) => (Number(v) * 100).toFixed(0) + "%"} stroke="rgba(255,255,255,0.55)" />
                  <Tooltip
                    formatter={(v) => pct01(v)}
                    labelFormatter={(_, payload) => payload?.[0]?.payload?.date || ""}
                    contentStyle={{ background: "rgba(10,12,20,0.92)", border: "1px solid rgba(255,255,255,0.12)", borderRadius: 12 }}
                  />
                  <Line type="monotone" dataKey="score" dot={false} strokeWidth={2.2} />
                </LineChart>
              </ResponsiveContainer>
            ) : (
              <ResponsiveContainer width="100%" height={320}>
                <BarChart data={top10}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.08)" />
                  <XAxis dataKey="name" hide />
                  <YAxis tickFormatter={(v) => (Number(v) * 100).toFixed(0) + "%"} stroke="rgba(255,255,255,0.55)" />
                  <Tooltip
                    formatter={(v) => pct01(v)}
                    labelFormatter={(_, payload) => payload?.[0]?.payload?.name || ""}
                    contentStyle={{ background: "rgba(10,12,20,0.92)", border: "1px solid rgba(255,255,255,0.12)", borderRadius: 12 }}
                  />
                  <Bar dataKey="score" />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </Card>

        <Card
          title="Bottom 10 (Highest Priority Fix List)"
          subtitle="Start here: low score entities tend to have major missing recommendations."
          right={<span className={styles.miniHint}>Bar = score</span>}
        >
          <div className={styles.chart}>
            <ResponsiveContainer width="100%" height={320}>
              <BarChart data={bottom10}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.08)" />
                <XAxis dataKey="name" hide />
                <YAxis tickFormatter={(v) => (Number(v) * 100).toFixed(0) + "%"} stroke="rgba(255,255,255,0.55)" />
                <Tooltip
                  formatter={(v) => pct01(v)}
                  labelFormatter={(_, payload) => payload?.[0]?.payload?.name || ""}
                  contentStyle={{ background: "rgba(10,12,20,0.92)", border: "1px solid rgba(255,255,255,0.12)", borderRadius: 12 }}
                />
                <Bar dataKey="score" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>

      <Card
        title="Optimisation Score Table (Sortable + Search)"
        subtitle="Use this to quickly identify which entities to fix first."
      >
        <DataTable
          rows={ranking.map((r) => ({ ...r, __key: r.__key }))}
          defaultSortKey="score"
          defaultSortDir="asc"
          searchKeys={["name"]}
          placeholder="Search campaign/entity…"
          columns={[
            { key: "name", label: "Entity", sortable: true },
            { key: "date", label: "Date", sortable: true },
            { key: "score", label: "Score", sortable: true, render: (v) => pct01(v) },
          ]}
        />

        <div className={styles.footNote}>
          Important: optimisation score reflects Google’s recommendations adoption.
          Always confirm real performance impact with CTR/CPC and (ideally) conversions.
        </div>
      </Card>

      <div className={styles.grid3}>
        <Card title="Common Google Ads Optimisations (Research-aligned)">
          <ul className={styles.recList}>
            <li><b>Add negatives:</b> reduce irrelevant queries that spend money without value.</li>
            <li><b>Tighten match types:</b> move from broad → phrase/exact where intent is clear.</li>
            <li><b>Improve ad relevance:</b> align headlines and landing pages to search intent.</li>
            <li><b>Bid strategy fixes:</b> avoid aggressive bids on poor-quality segments.</li>
            <li><b>Device/time adjustments:</b> boost winning pockets, reduce waste windows.</li>
          </ul>
        </Card>

        <Card title="How to judge insight strength">
          <ul className={styles.recList}>
            <li><b>Strong signal:</b> pattern repeats across weeks and across multiple segments.</li>
            <li><b>Weak signal:</b> pattern driven by one spike day or tiny sample sizes.</li>
            <li><b>Needs more data:</b> new changes, limited tracking, or missing conversions.</li>
          </ul>
        </Card>

        <Card title="Recommended next experiments">
          <ul className={styles.recList}>
            <li>Apply ad schedule changes for top 10 time blocks, monitor 7–14 days.</li>
            <li>Add negatives for top “waste detector” terms; track CTR/CPC shift.</li>
            <li>Split mobile vs desktop ads/landing pages if device behavior differs.</li>
          </ul>
        </Card>
      </div>
    </div>
  );
}
