import styles from "./Overview.module.css";
import Card from "../../components/UI/Card/Card.jsx";
import KpiCard from "../../components/UI/Card/KpiCard/KpiCard.jsx";

import { useMemo } from "react";
import { useTimeSeries } from "../../hooks/useTimeSeries";
import { ctr, weightedAvg } from "../../utils/metrics";
import { money, pct01, shortInt } from "../../utils/format";

import {
  ResponsiveContainer,
  AreaChart,
  Area,
  LineChart,
  Line,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from "recharts";

export default function Overview() {
  const { typed, err } = useTimeSeries();

  const kpis = useMemo(() => {
    const totalClicks = typed.reduce((s, r) => s + r.clicks, 0);
    const totalImpr = typed.reduce((s, r) => s + r.impressions, 0);
    const overallCtr = ctr(totalClicks, totalImpr);
    const wAvgCpc = weightedAvg(typed, "avg_cpc", "clicks");

    const zeroImprDays = typed.filter((r) => r.impressions === 0).length;
    const zeroClickDays = typed.filter((r) => r.clicks === 0).length;

    // peak days
    const peakClicks = [...typed].sort((a, b) => b.clicks - a.clicks)[0];
    const peakCtr = [...typed].sort((a, b) => b.ctr - a.ctr)[0];

    return {
      totalClicks,
      totalImpr,
      overallCtr,
      wAvgCpc,
      zeroImprDays,
      zeroClickDays,
      peakClicks,
      peakCtr,
    };
  }, [typed]);

  const last30 = useMemo(() => typed.slice(Math.max(0, typed.length - 30)), [typed]);

  const clicksBars = useMemo(() => {
    // compress for bar chart: take every ~3rd point to keep UI clean
    if (typed.length <= 40) return typed;
    const step = Math.ceil(typed.length / 35);
    return typed.filter((_, i) => i % step === 0);
  }, [typed]);

  if (err) {
    return (
      <div className={styles.wrap}>
        <Card title="Overview" subtitle="Failed to load time_series_clean.csv">
          <div style={{ color: "var(--bad)" }}>{err}</div>
          <div style={{ marginTop: 8, color: "var(--muted)" }}>
            Ensure file exists: <b>public/data/time_series_clean.csv</b>
          </div>
        </Card>
      </div>
    );
  }

  if (!typed.length) {
    return (
      <div className={styles.wrap}>
        <Card title="Overview" subtitle="Loading time-series performance…">
          Loading…
        </Card>
      </div>
    );
  }

  return (
    <div className={styles.wrap}>
      <div className={styles.head}>
        <div>
          <h2>Overview</h2>
          <p>High-level performance across 90 days. Use this page to spot spikes, drops, and data gaps.</p>
        </div>
        <div className={styles.badges}>
          <span className={styles.badge}>CSV-driven</span>
          <span className={styles.badge2}>Frontend-only</span>
        </div>
      </div>

      <div className="kpiGrid">
        <div className={styles.kpiSpan2}>
          <KpiCard label="Total Clicks" value={shortInt(kpis.totalClicks)} hint="Traffic volume." tone="neutral" />
        </div>
        <div className={styles.kpiSpan2}>
          <KpiCard label="Total Impressions" value={shortInt(kpis.totalImpr)} hint="Reach / eligibility." tone="neutral" />
        </div>
        <div className={styles.kpiSpan2}>
          <KpiCard label="Overall CTR" value={pct01(kpis.overallCtr)} hint="Relevance proxy (not conversion)." tone="good" />
        </div>
        <div className={styles.kpiSpan2}>
          <KpiCard label="Weighted Avg CPC" value={money(kpis.wAvgCpc)} hint="Avg cost per click weighted by clicks." tone="warn" />
        </div>
        <div className={styles.kpiSpan2}>
          <KpiCard label="Zero Impression Days" value={String(kpis.zeroImprDays)} hint="Possible pauses, budget limits, or data gaps." tone={kpis.zeroImprDays > 0 ? "warn" : "good"} />
        </div>
        <div className={styles.kpiSpan2}>
          <KpiCard label="Zero Click Days" value={String(kpis.zeroClickDays)} hint="Low demand, poor visibility, or tracking gaps." tone={kpis.zeroClickDays > 0 ? "warn" : "good"} />
        </div>
      </div>

      <div className={styles.grid2}>
        <Card
          title="CTR Trend (Last 30 Days)"
          subtitle="Goal: stability + gradual improvement; spikes may indicate targeting/creative changes."
          right={<span className={styles.miniHint}>Line = daily CTR</span>}
        >
          <div className={styles.chart}>
            <ResponsiveContainer width="100%" height={300}>
              <LineChart data={last30}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.08)" />
                <XAxis dataKey="date" hide />
                <YAxis tickFormatter={(v) => (Number(v) * 100).toFixed(0) + "%"} stroke="rgba(255,255,255,0.55)" />
                <Tooltip
                  formatter={(v) => pct01(v)}
                  contentStyle={{ background: "rgba(10,12,20,0.92)", border: "1px solid rgba(255,255,255,0.12)", borderRadius: 12 }}
                />
                <Line type="monotone" dataKey="ctr" dot={false} strokeWidth={2.2} />
              </LineChart>
            </ResponsiveContainer>
          </div>
          <div className={styles.callout}>
            Peak CTR day: <b>{kpis.peakCtr?.date}</b> ({pct01(kpis.peakCtr?.ctr)}). Investigate what changed that day (keywords, ads, bids).
          </div>
        </Card>

        <Card
          title="Avg CPC Trend (All Days)"
          subtitle="Goal: control CPC without killing volume. Sudden jumps can be competition or bid changes."
          right={<span className={styles.miniHint}>Area = avg CPC</span>}
        >
          <div className={styles.chart}>
            <ResponsiveContainer width="100%" height={300}>
              <AreaChart data={typed}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.08)" />
                <XAxis dataKey="date" hide />
                <YAxis tickFormatter={(v) => "₹" + Number(v).toFixed(0)} stroke="rgba(255,255,255,0.55)" />
                <Tooltip
                  formatter={(v) => money(v)}
                  contentStyle={{ background: "rgba(10,12,20,0.92)", border: "1px solid rgba(255,255,255,0.12)", borderRadius: 12 }}
                />
                <Area type="monotone" dataKey="avg_cpc" strokeWidth={2} fillOpacity={0.25} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
          <div className={styles.callout}>
            If CPC rises while CTR drops, that’s usually a **quality + bidding** issue. Next step: check search terms + match types.
          </div>
        </Card>
      </div>

      <div className={styles.grid1}>
        <Card
          title="Clicks Distribution (Compressed)"
          subtitle="Shows where clicks spike (campaign changes, seasonality, tracking issues)."
          right={<span className={styles.miniHint}>Bar = clicks</span>}
        >
          <div className={styles.chart}>
            <ResponsiveContainer width="100%" height={280}>
              <BarChart data={clicksBars}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.08)" />
                <XAxis dataKey="date" hide />
                <YAxis stroke="rgba(255,255,255,0.55)" />
                <Tooltip
                  formatter={(v) => shortInt(v)}
                  contentStyle={{ background: "rgba(10,12,20,0.92)", border: "1px solid rgba(255,255,255,0.12)", borderRadius: 12 }}
                />
                <Bar dataKey="clicks" />
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div className={styles.callout}>
            Peak clicks day: <b>{kpis.peakClicks?.date}</b> ({shortInt(kpis.peakClicks?.clicks)} clicks).
            If this spike doesn’t align with CTR improvements, it may be **lower-quality traffic**.
          </div>
        </Card>
      </div>

      <Card title="What to check next (guided flow)" subtitle="This is how a marketer would debug performance.">
        <div className={styles.nextGrid}>
          <div className={styles.nextItem}>
            <div className={styles.nextTitle}>1) Campaigns & Changes</div>
            <div className={styles.nextText}>Find where spend is concentrated and identify campaigns with major cost/CPC jumps.</div>
          </div>
          <div className={styles.nextItem}>
            <div className={styles.nextTitle}>2) Search Terms</div>
            <div className={styles.nextText}>Identify wasted spend (high cost + clicks but no value). Add negatives / tighten match types.</div>
          </div>
          <div className={styles.nextItem}>
            <div className={styles.nextTitle}>3) Time / Device / Network</div>
            <div className={styles.nextText}>Find performance pockets: hour/day patterns, device skew, and network differences.</div>
          </div>
        </div>
      </Card>
    </div>
  );
}
