import { useMemo, useState } from "react";
import styles from "./Time.module.css";
import Card from "../../components/UI/Card/Card.jsx";
import KpiCard from "../../components/UI/Card/KpiCard/KpiCard.jsx";
import DataTable from "../../components/UI/DataTable/DataTable.jsx";
import HeatmapGrid from "../../components/Charts/HeatmapGrid/HeatmapGrid.jsx";

import { useTimeData } from "../../hooks/useTimeData";
import { money, shortInt } from "../../utils/format";
import { safeDiv } from "../../utils/format";

import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from "recharts";

export default function Time() {
  const { eachRaw, each, days, hours, maps, dayTotals, hourTotals, topSlots, err } = useTimeData();
  const [metric, setMetric] = useState("clicks"); // clicks | impressions | cost

  const kpis = useMemo(() => {
    const totalClicks = each.reduce((s, r) => s + r.clicks, 0);
    const totalImpr = each.reduce((s, r) => s + r.impressions, 0);
    const totalCost = each.reduce((s, r) => s + r.cost, 0);

    const peak = [...each].sort((a, b) => {
      const am = metric === "clicks" ? a.clicks : metric === "impressions" ? a.impressions : a.cost;
      const bm = metric === "clicks" ? b.clicks : metric === "impressions" ? b.impressions : b.cost;
      return bm - am;
    })[0];

    const zeroRows = each.filter((r) => r.clicks === 0 && r.impressions === 0 && r.cost === 0).length;

    return {
      totalClicks,
      totalImpr,
      totalCost,
      peak,
      zeroRows,
    };
  }, [each, metric]);

  const metricMax = useMemo(() => {
    const values = each.map((r) => (metric === "clicks" ? r.clicks : metric === "impressions" ? r.impressions : r.cost));
    return Math.max(...values, 0) || 1;
  }, [each, metric]);

  const insightLines = useMemo(() => {
    const peak = kpis.peak;
    const peakVal =
      metric === "clicks" ? shortInt(peak?.clicks) :
      metric === "impressions" ? shortInt(peak?.impressions) :
      money(peak?.cost);

    const ctrProxy = safeDiv(kpis.totalClicks, kpis.totalImpr);

    return [
      `Peak ${metric} slot: ${peak?.day} at ${peak?.hour}:00 — ${peakVal}.`,
      `If time patterns are stable, apply ad scheduling or bid adjustments to boost strong hours and reduce weak hours.`,
      `Overall CTR proxy (from time grid totals): ${(ctrProxy * 100).toFixed(2)}% (note: time grid may not equal full account totals).`,
    ];
  }, [kpis, metric]);

  if (err) {
    return (
      <div className={styles.wrap}>
        <Card title="Time (Day/Hour)" subtitle="Failed to load time CSV">
          <div className={styles.err}>{err}</div>
          <div className={styles.muted} style={{ marginTop: 10 }}>
            Required file:
            <ul>
              <li><b>public/data/day_hour_by_each_hour_clean.csv</b></li>
            </ul>
          </div>
        </Card>
      </div>
    );
  }

  if (!eachRaw.length) {
    return (
      <div className={styles.wrap}>
        <Card title="Time (Day/Hour)" subtitle="Loading…">Loading…</Card>
      </div>
    );
  }

  return (
    <div className={styles.wrap}>
      <div className={styles.head}>
        <div>
          <h2>Time (Day/Hour)</h2>
          <p>Use this to find when users engage most and to justify ad scheduling/bid adjustments.</p>
        </div>

        <div className={styles.metricTabs}>
          <button className={metric === "clicks" ? `${styles.tab} ${styles.active}` : styles.tab} onClick={() => setMetric("clicks")}>
            Clicks
          </button>
          <button className={metric === "impressions" ? `${styles.tab} ${styles.active}` : styles.tab} onClick={() => setMetric("impressions")}>
            Impressions
          </button>
          <button className={metric === "cost" ? `${styles.tab} ${styles.active}` : styles.tab} onClick={() => setMetric("cost")}>
            Cost
          </button>
        </div>
      </div>

      <Card title="Key Insights (auto from data)">
        <ul className={styles.insights}>
          {insightLines.map((t, i) => <li key={i}>{t}</li>)}
        </ul>
      </Card>

      <div className="kpiGrid">
        <div className={styles.kpiSpan3}>
          <KpiCard label="Total Clicks (grid)" value={shortInt(kpis.totalClicks)} hint="Sum across all day-hour cells." tone="neutral" />
        </div>
        <div className={styles.kpiSpan3}>
          <KpiCard label="Total Impressions (grid)" value={shortInt(kpis.totalImpr)} hint="Sum across all day-hour cells." tone="neutral" />
        </div>
        <div className={styles.kpiSpan3}>
          <KpiCard label="Total Cost (grid)" value={money(kpis.totalCost)} hint="Sum across all day-hour cells." tone="warn" />
        </div>
        <div className={styles.kpiSpan3}>
          <KpiCard label="Empty Cells" value={String(kpis.zeroRows)} hint="Rows with 0 across metrics." tone={kpis.zeroRows > 20 ? "warn" : "neutral"} />
        </div>
      </div>

      <div className={styles.grid1}>
        <Card
          title={`Heatmap: ${metric.toUpperCase()} by Day × Hour`}
          subtitle="Darker = higher value. Use this to decide ad schedule and bid adjustments."
          right={<span className={styles.miniHint}>Hover cells for values</span>}
        >
          <div className={styles.heatWrap}>
            <HeatmapGrid
              days={days}
              hours={hours}
              maxOverride={metricMax}
              valueFn={(d, h) => {
                const key = `${d}|${h}`;
                if (metric === "clicks") return maps.mClicks.get(key) || 0;
                if (metric === "impressions") return maps.mImpr.get(key) || 0;
                return maps.mCost.get(key) || 0;
              }}
              labelFn={(v) => metric === "cost" ? money(v) : `${shortInt(v)} ${metric}`}
            />
          </div>

          <div className={styles.caption}>
            Strong signal if the same peak windows appear across multiple weeks. Weak signal if peaks come from a single day spike.
          </div>
        </Card>
      </div>

      <div className={styles.grid2}>
        <Card
          title="Day Totals"
          subtitle="Which days are strongest overall."
          right={<span className={styles.miniHint}>Bar = selected metric</span>}
        >
          <div className={styles.chart}>
            <ResponsiveContainer width="100%" height={320}>
              <BarChart data={dayTotals}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.08)" />
                <XAxis dataKey="day" stroke="rgba(255,255,255,0.55)" />
                <YAxis
                  stroke="rgba(255,255,255,0.55)"
                  tickFormatter={(v) => metric === "cost" ? "₹" + Number(v).toFixed(0) : Number(v).toFixed(0)}
                />
                <Tooltip
                  formatter={(v) => metric === "cost" ? money(v) : shortInt(v)}
                  contentStyle={{ background: "rgba(10,12,20,0.92)", border: "1px solid rgba(255,255,255,0.12)", borderRadius: 12 }}
                />
                <Bar dataKey={metric} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card
          title="Hour Totals"
          subtitle="Which hours drive the most activity."
          right={<span className={styles.miniHint}>Bar = selected metric</span>}
        >
          <div className={styles.chart}>
            <ResponsiveContainer width="100%" height={320}>
              <BarChart data={hourTotals}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.08)" />
                <XAxis dataKey="hour" stroke="rgba(255,255,255,0.55)" />
                <YAxis
                  stroke="rgba(255,255,255,0.55)"
                  tickFormatter={(v) => metric === "cost" ? "₹" + Number(v).toFixed(0) : Number(v).toFixed(0)}
                />
                <Tooltip
                  formatter={(v) => metric === "cost" ? money(v) : shortInt(v)}
                  contentStyle={{ background: "rgba(10,12,20,0.92)", border: "1px solid rgba(255,255,255,0.12)", borderRadius: 12 }}
                />
                <Bar dataKey={metric} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>

      <Card title="Best Time Blocks (Top 10)" subtitle="This is your first-pass ad schedule candidate list.">
        <DataTable
          rows={topSlots}
          defaultSortKey="clicks"
          defaultSortDir="desc"
          searchKeys={["day"]}
          placeholder="Search day…"
          columns={[
            { key: "slot", label: "Time Slot", sortable: true },
            { key: "clicks", label: "Clicks", sortable: true, render: (v) => shortInt(v) },
            { key: "impressions", label: "Impressions", sortable: true, render: (v) => shortInt(v) },
            { key: "cost", label: "Cost", sortable: true, render: (v) => money(v) },
          ]}
        />

        <div className={styles.footNote}>
          Recommendation method: Start by boosting bids during top slots and reduce bids during consistently weak slots.
          Validate changes with at least 1–2 weeks of data.
        </div>
      </Card>
    </div>
  );
}
