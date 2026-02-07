import { useMemo, useState } from "react";
import styles from "./DeviceNetwork.module.css";
import Card from "../../components/UI/Card/Card.jsx";
import KpiCard from "../../components/UI/Card/KpiCard/KpiCard.jsx";

import { useDeviceNetworkData } from "../../hooks/useDeviceNetworkData";
import { money, pct01, shortInt, safeDiv } from "../../utils/format";
import { weightedAvg } from "../../utils/metrics";

import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  ScatterChart,
  Scatter,
  ZAxis,
} from "recharts";

function shareLabel(part, total, formatter = (x) => x) {
  const pct = safeDiv(part, total) * 100;
  return `${formatter(part)} (${pct.toFixed(1)}%)`;
}

export default function DeviceNetwork() {
  const { devices, networks, err } = useDeviceNetworkData();
  const [shareMetric, setShareMetric] = useState("clicks"); // clicks | impressions | cost

  const deviceTotals = useMemo(() => {
    const totalClicks = devices.reduce((s, r) => s + r.clicks, 0);
    const totalImpr = devices.reduce((s, r) => s + r.impressions, 0);
    const totalCost = devices.reduce((s, r) => s + r.cost, 0);

    const overallCtr = safeDiv(totalClicks, totalImpr);
    const wAvgCpc = weightedAvg(devices, "avg_cpc", "clicks");

    const topDeviceClicks = [...devices].sort((a, b) => b.clicks - a.clicks)[0];
    const topDeviceCost = [...devices].sort((a, b) => b.cost - a.cost)[0];
    const bestCtrDevice = [...devices].sort((a, b) => b.ctr - a.ctr)[0];

    return {
      totalClicks, totalImpr, totalCost, overallCtr, wAvgCpc,
      topDeviceClicks, topDeviceCost, bestCtrDevice
    };
  }, [devices]);

  const networkTotals = useMemo(() => {
    const totalClicks = networks.reduce((s, r) => s + r.clicks, 0);
    const totalImpr = networks.reduce((s, r) => s + r.impressions, 0);
    const totalCost = networks.reduce((s, r) => s + r.cost, 0);

    const overallCtr = safeDiv(totalClicks, totalImpr);
    const wAvgCpc = weightedAvg(networks, "avg_cpc", "clicks");

    const topNetCost = [...networks].sort((a, b) => b.cost - a.cost)[0];
    const bestCtrNet = [...networks].sort((a, b) => b.ctr - a.ctr)[0];

    return { totalClicks, totalImpr, totalCost, overallCtr, wAvgCpc, topNetCost, bestCtrNet };
  }, [networks]);

  const deviceShare = useMemo(() => {
    const total =
      shareMetric === "clicks" ? deviceTotals.totalClicks :
      shareMetric === "impressions" ? deviceTotals.totalImpr :
      deviceTotals.totalCost;

    return devices.map((d) => ({
      ...d,
      share: total ? (shareMetric === "clicks" ? d.clicks : shareMetric === "impressions" ? d.impressions : d.cost) / total : 0,
    }));
  }, [devices, shareMetric, deviceTotals]);

  const scatter = useMemo(() => {
    const devPoints = devices.map((d) => ({
      group: "Device",
      label: d.label,
      x: d.avg_cpc,
      y: d.ctr,
      z: d.cost,
    }));
    const netPoints = networks.map((n) => ({
      group: "Network",
      label: n.label,
      x: n.avg_cpc,
      y: n.ctr,
      z: n.cost,
    }));
    return { devPoints, netPoints };
  }, [devices, networks]);

  const insights = useMemo(() => {
    if (!devices.length || !networks.length) return [];

    const lines = [];
    const td = deviceTotals.topDeviceClicks;
    const tc = deviceTotals.topDeviceCost;
    const bc = deviceTotals.bestCtrDevice;

    lines.push(
      `Top device by clicks: ${td?.label} — ${shareLabel(td?.clicks, deviceTotals.totalClicks, shortInt)}.`
    );
    lines.push(
      `Top device by spend: ${tc?.label} — ${shareLabel(tc?.cost, deviceTotals.totalCost, money)}.`
    );
    lines.push(
      `Best CTR device: ${bc?.label} — ${pct01(bc?.ctr)}. (High CTR ≠ guaranteed conversions.)`
    );

    const tn = networkTotals.topNetCost;
    const bn = networkTotals.bestCtrNet;

    lines.push(
      `Top network by spend: ${tn?.label} — ${shareLabel(tn?.cost, networkTotals.totalCost, money)}.`
    );
    lines.push(
      `Best CTR network: ${bn?.label} — ${pct01(bn?.ctr)}.`
    );

    lines.push(
      `Action: If one device/network has high CPC and low CTR, tighten targeting, refine keywords, and improve ad/landing page match for that segment.`
    );

    return lines;
  }, [devices, networks, deviceTotals, networkTotals]);

  if (err) {
    return (
      <div className={styles.wrap}>
        <Card title="Device & Network" subtitle="Failed to load CSVs">
          <div className={styles.err}>{err}</div>
          <div className={styles.muted} style={{ marginTop: 10 }}>
            Required files:
            <ul>
              <li><b>public/data/devices_clean.csv</b></li>
              <li><b>public/data/networks_clean.csv</b></li>
            </ul>
          </div>
        </Card>
      </div>
    );
  }

  if (!devices.length || !networks.length) {
    return (
      <div className={styles.wrap}>
        <Card title="Device & Network" subtitle="Loading…">Loading…</Card>
      </div>
    );
  }

  return (
    <div className={styles.wrap}>
      <div className={styles.head}>
        <div>
          <h2>Device & Network</h2>
          <p>Segment performance by device and network to spot efficiency opportunities.</p>
        </div>

        <div className={styles.metricTabs}>
          <button
            className={shareMetric === "clicks" ? `${styles.tab} ${styles.active}` : styles.tab}
            onClick={() => setShareMetric("clicks")}
          >
            Share: Clicks
          </button>
          <button
            className={shareMetric === "impressions" ? `${styles.tab} ${styles.active}` : styles.tab}
            onClick={() => setShareMetric("impressions")}
          >
            Share: Impressions
          </button>
          <button
            className={shareMetric === "cost" ? `${styles.tab} ${styles.active}` : styles.tab}
            onClick={() => setShareMetric("cost")}
          >
            Share: Cost
          </button>
        </div>
      </div>

      <Card title="Key Insights (auto from data)">
        <ul className={styles.insights}>
          {insights.map((t, i) => <li key={i}>{t}</li>)}
        </ul>
      </Card>

      <div className="kpiGrid">
        <div className={styles.kpiSpan3}>
          <KpiCard label="Device Clicks" value={shortInt(deviceTotals.totalClicks)} hint="Total clicks by device." tone="neutral" />
        </div>
        <div className={styles.kpiSpan3}>
          <KpiCard label="Device Impressions" value={shortInt(deviceTotals.totalImpr)} hint="Total impressions by device." tone="neutral" />
        </div>
        <div className={styles.kpiSpan3}>
          <KpiCard label="Device Spend" value={money(deviceTotals.totalCost)} hint="Total spend by device." tone="warn" />
        </div>
        <div className={styles.kpiSpan3}>
          <KpiCard label="Device CTR" value={pct01(deviceTotals.overallCtr)} hint="CTR across devices." tone="good" />
        </div>
        <div className={styles.kpiSpan3}>
          <KpiCard label="Network Spend" value={money(networkTotals.totalCost)} hint="Total spend by network." tone="warn" />
        </div>
        <div className={styles.kpiSpan3}>
          <KpiCard label="Network CTR" value={pct01(networkTotals.overallCtr)} hint="CTR across networks." tone="good" />
        </div>
      </div>

      <div className={styles.grid2}>
        <Card
          title={`Device Share by ${shareMetric}`}
          subtitle="Shows composition. A single segment dominating spend may need dedicated optimization."
          right={<span className={styles.miniHint}>Bar = share (%)</span>}
        >
          <div className={styles.chart}>
            <ResponsiveContainer width="100%" height={320}>
              <BarChart data={deviceShare}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.08)" />
                <XAxis dataKey="label" stroke="rgba(255,255,255,0.55)" />
                <YAxis tickFormatter={(v) => (Number(v) * 100).toFixed(0) + "%"} stroke="rgba(255,255,255,0.55)" />
                <Tooltip
                  formatter={(v) => (Number(v) * 100).toFixed(2) + "%"}
                  contentStyle={{ background: "rgba(10,12,20,0.92)", border: "1px solid rgba(255,255,255,0.12)", borderRadius: 12 }}
                />
                <Bar dataKey="share" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card
          title="Device Efficiency: CTR and Avg CPC"
          subtitle="High CTR + lower CPC is typically a better traffic-quality proxy."
          right={<span className={styles.miniHint}>Bars = CTR and CPC</span>}
        >
          <div className={styles.chart}>
            <ResponsiveContainer width="100%" height={320}>
              <BarChart data={devices}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.08)" />
                <XAxis dataKey="label" stroke="rgba(255,255,255,0.55)" />
                <YAxis yAxisId="left" tickFormatter={(v) => (Number(v) * 100).toFixed(0) + "%"} stroke="rgba(255,255,255,0.55)" />
                <YAxis yAxisId="right" orientation="right" tickFormatter={(v) => "₹" + Number(v).toFixed(0)} stroke="rgba(255,255,255,0.55)" />
                <Tooltip
                  contentStyle={{ background: "rgba(10,12,20,0.92)", border: "1px solid rgba(255,255,255,0.12)", borderRadius: 12 }}
                  formatter={(v, name) => (name === "ctr" ? pct01(v) : money(v))}
                />
                <Bar yAxisId="left" dataKey="ctr" />
                <Bar yAxisId="right" dataKey="avg_cpc" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>

      <div className={styles.grid2}>
        <Card
          title="Network Performance (Spend)"
          subtitle="Budget distribution by network."
          right={<span className={styles.miniHint}>Bar = cost</span>}
        >
          <div className={styles.chart}>
            <ResponsiveContainer width="100%" height={320}>
              <BarChart data={networks}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.08)" />
                <XAxis dataKey="label" stroke="rgba(255,255,255,0.55)" />
                <YAxis tickFormatter={(v) => "₹" + Number(v).toFixed(0)} stroke="rgba(255,255,255,0.55)" />
                <Tooltip
                  formatter={(v) => money(v)}
                  contentStyle={{ background: "rgba(10,12,20,0.92)", border: "1px solid rgba(255,255,255,0.12)", borderRadius: 12 }}
                />
                <Bar dataKey="cost" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card
          title="Network Efficiency: CTR vs Avg CPC"
          subtitle="Quick compare for relevance vs cost pressure."
          right={<span className={styles.miniHint}>Bars = CTR and CPC</span>}
        >
          <div className={styles.chart}>
            <ResponsiveContainer width="100%" height={320}>
              <BarChart data={networks}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.08)" />
                <XAxis dataKey="label" stroke="rgba(255,255,255,0.55)" />
                <YAxis yAxisId="left" tickFormatter={(v) => (Number(v) * 100).toFixed(0) + "%"} stroke="rgba(255,255,255,0.55)" />
                <YAxis yAxisId="right" orientation="right" tickFormatter={(v) => "₹" + Number(v).toFixed(0)} stroke="rgba(255,255,255,0.55)" />
                <Tooltip
                  contentStyle={{ background: "rgba(10,12,20,0.92)", border: "1px solid rgba(255,255,255,0.12)", borderRadius: 12 }}
                  formatter={(v, name) => (name === "ctr" ? pct01(v) : money(v))}
                />
                <Bar yAxisId="left" dataKey="ctr" />
                <Bar yAxisId="right" dataKey="avg_cpc" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>

      <div className={styles.grid1}>
        <Card
          title="Outliers: CTR vs Avg CPC (Devices vs Networks)"
          subtitle="Look for segments with high CPC but low CTR: optimize targeting, keywords, and creatives."
          right={<span className={styles.miniHint}>X=CPC • Y=CTR • Size=Spend</span>}
        >
          <div className={styles.chart}>
            <ResponsiveContainer width="100%" height={360}>
              <ScatterChart>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.08)" />
                <XAxis
                  type="number"
                  dataKey="x"
                  name="Avg CPC"
                  tickFormatter={(v) => "₹" + Number(v).toFixed(0)}
                  stroke="rgba(255,255,255,0.55)"
                />
                <YAxis
                  type="number"
                  dataKey="y"
                  name="CTR"
                  tickFormatter={(v) => (Number(v) * 100).toFixed(0) + "%"}
                  stroke="rgba(255,255,255,0.55)"
                />
                <ZAxis type="number" dataKey="z" range={[45, 220]} />
                <Tooltip
                  contentStyle={{ background: "rgba(10,12,20,0.92)", border: "1px solid rgba(255,255,255,0.12)", borderRadius: 12 }}
                  formatter={(v, name) => {
                    if (name === "Avg CPC") return money(v);
                    if (name === "CTR") return pct01(v);
                    return v;
                  }}
                  labelFormatter={() => ""}
                />
                <Scatter name="Devices" data={scatter.devPoints} fill="rgba(255,176,32,0.85)" />
                <Scatter name="Networks" data={scatter.netPoints} fill="rgba(124,58,237,0.80)" />
              </ScatterChart>
            </ResponsiveContainer>
          </div>

          <div className={styles.caption}>
            Practical use: If mobile has higher CTR but also higher CPC, consider mobile-specific ads/landing pages rather than reducing mobile bids blindly.
          </div>
        </Card>
      </div>
    </div>
  );
}
