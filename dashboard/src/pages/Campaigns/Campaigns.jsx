import styles from "./Campaigns.module.css";
import Card from "../../components/UI/Card/Card.jsx";
import KpiCard from "../../components/UI/Card/KpiCard/KpiCard.jsx";
import DataTable from "../../components/UI/DataTable/DataTable.jsx";

import { useMemo } from "react";
import { useCampaignsData } from "../../hooks/useCampaignsData";
import { money, pct01, shortInt, safeDiv } from "../../utils/format";
import { topN, weightedAvg } from "../../utils/metrics";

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
  Line,
} from "recharts";

function toneForDelta(n) {
  if (n > 0) return styles.pos;
  if (n < 0) return styles.neg;
  return styles.neu;
}

export default function Campaigns() {
  const { campaigns, changes, err } = useCampaignsData();

  const kpis = useMemo(() => {
    const totalCost = campaigns.reduce((s, r) => s + r.cost, 0);
    const totalClicks = campaigns.reduce((s, r) => s + r.clicks, 0);
    const totalImpr = campaigns.reduce((s, r) => s + r.impressions, 0);
    const overallCtr = safeDiv(totalClicks, totalImpr);
    const wAvgCpc = weightedAvg(campaigns, "avg_cpc", "clicks");

    const topSpend = [...campaigns].sort((a, b) => b.cost - a.cost)[0];
    const topCtr = [...campaigns].sort((a, b) => b.ctr - a.ctr)[0];

    const biggestCostJump = [...changes].sort((a, b) => b.cost_delta - a.cost_delta)[0];
    const biggestCpcJump = [...changes].sort((a, b) => b.cpc_delta - a.cpc_delta)[0];

    return {
      totalCost,
      totalClicks,
      totalImpr,
      overallCtr,
      wAvgCpc,
      topSpend,
      topCtr,
      biggestCostJump,
      biggestCpcJump,
    };
  }, [campaigns, changes]);

  const topSpend10 = useMemo(() => topN(campaigns, 10, "cost"), [campaigns]);
  const topCtr10 = useMemo(() => topN(campaigns, 10, "ctr"), [campaigns]);

  // Scatter points: identify “bad expensive low CTR” outliers
  const scatter = useMemo(() => {
    return campaigns
      .filter((c) => c.impressions > 0)
      .map((c) => ({
        x: c.avg_cpc,
        y: c.ctr,
        z: c.cost,
        campaign: c.campaign,
        clicks: c.clicks,
        cost: c.cost,
      }));
  }, [campaigns]);

  if (err) {
    return (
      <div className={styles.wrap}>
        <Card title="Campaigns & Changes" subtitle="Failed to load CSVs">
          <div className={styles.err}>{err}</div>
          <div className={styles.muted} style={{ marginTop: 10 }}>
            Required files:
            <ul>
              <li><b>public/data/campaigns_clean.csv</b></li>
              <li><b>public/data/biggest_changes_clean.csv</b></li>
            </ul>
          </div>
        </Card>
      </div>
    );
  }

  if (!campaigns.length) {
    return (
      <div className={styles.wrap}>
        <Card title="Campaigns & Changes" subtitle="Loading campaigns…">Loading…</Card>
      </div>
    );
  }

  return (
    <div className={styles.wrap}>
      <div className={styles.head}>
        <div>
          <h2>Campaigns & Changes</h2>
          <p>Where the money goes, which campaigns attract clicks, and which ones show risky jumps.</p>
        </div>
      </div>

      <Card title="Key Insights (auto from data)">
        <ul className={styles.insights}>
          <li>
            Highest spend campaign: <b>{kpis.topSpend?.campaign}</b> — spend <b>{money(kpis.topSpend?.cost)}</b>.
            Check if CTR/CPC justify budget.
          </li>
          <li>
            Highest CTR campaign: <b>{kpis.topCtr?.campaign}</b> — CTR <b>{pct01(kpis.topCtr?.ctr)}</b>.
            Validate if CTR translates to business value (conversions may be missing).
          </li>
          <li>
            Biggest cost jump: <b>{kpis.biggestCostJump?.campaign}</b> ({money(kpis.biggestCostJump?.cost_delta)}).
            Biggest CPC jump: <b>{kpis.biggestCpcJump?.campaign}</b> ({money(kpis.biggestCpcJump?.cpc_delta)}).
            Review bidding/match types/competition.
          </li>
        </ul>
      </Card>

      <div className="kpiGrid">
        <div className={styles.kpiSpan3}>
          <KpiCard label="Total Spend" value={money(kpis.totalCost)} hint="Total across campaigns." tone="warn" />
        </div>
        <div className={styles.kpiSpan3}>
          <KpiCard label="Total Clicks" value={shortInt(kpis.totalClicks)} hint="Traffic volume." tone="neutral" />
        </div>
        <div className={styles.kpiSpan3}>
          <KpiCard label="Total Impressions" value={shortInt(kpis.totalImpr)} hint="Reach/eligibility." tone="neutral" />
        </div>
        <div className={styles.kpiSpan3}>
          <KpiCard label="Overall CTR" value={pct01(kpis.overallCtr)} hint="Relevance proxy." tone="good" />
        </div>
        <div className={styles.kpiSpan3}>
          <KpiCard label="Weighted Avg CPC" value={money(kpis.wAvgCpc)} hint="Weighted by clicks." tone="warn" />
        </div>
      </div>

      <div className={styles.grid2}>
        <Card
          title="Top 10 Campaigns by Spend"
          subtitle="Budget concentration: shows where spend flows."
          right={<span className={styles.miniHint}>Bar = total cost</span>}
        >
          <div className={styles.chart}>
            <ResponsiveContainer width="100%" height={320}>
              <BarChart data={topSpend10}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.08)" />
                <XAxis dataKey="campaign" hide />
                <YAxis tickFormatter={(v) => "₹" + Number(v).toFixed(0)} stroke="rgba(255,255,255,0.55)" />
                <Tooltip
                  formatter={(v) => money(v)}
                  labelFormatter={(_, payload) => payload?.[0]?.payload?.campaign || ""}
                  contentStyle={{ background: "rgba(10,12,20,0.92)", border: "1px solid rgba(255,255,255,0.12)", borderRadius: 12 }}
                />
                <Bar dataKey="cost" />
              </BarChart>
            </ResponsiveContainer>
          </div>
          <div className={styles.caption}>
            Why: Spend concentration tells you where to prioritize analysis (search terms, ads, landing pages).
          </div>
        </Card>

        <Card
          title="Top 10 Campaigns by CTR"
          subtitle="High CTR can indicate relevance, not necessarily conversion."
          right={<span className={styles.miniHint}>Bar = CTR</span>}
        >
          <div className={styles.chart}>
            <ResponsiveContainer width="100%" height={320}>
              <BarChart data={topCtr10}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.08)" />
                <XAxis dataKey="campaign" hide />
                <YAxis tickFormatter={(v) => (Number(v) * 100).toFixed(0) + "%"} stroke="rgba(255,255,255,0.55)" />
                <Tooltip
                  formatter={(v) => pct01(v)}
                  labelFormatter={(_, payload) => payload?.[0]?.payload?.campaign || ""}
                  contentStyle={{ background: "rgba(10,12,20,0.92)", border: "1px solid rgba(255,255,255,0.12)", borderRadius: 12 }}
                />
                <Bar dataKey="ctr" />
              </BarChart>
            </ResponsiveContainer>
          </div>
          <div className={styles.caption}>
            Why: High CTR suggests messaging fit. Next: verify with search terms & (if available) conversions.
          </div>
        </Card>
      </div>

      <div className={styles.grid1}>
        <Card
          title="Outliers: CTR vs Avg CPC (Spend-weighted)"
          subtitle="Find expensive campaigns with weak CTR (possible quality issues) and cheap high-CTR winners."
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
                <ZAxis type="number" dataKey="z" range={[40, 220]} />
                <Tooltip
                  cursor={{ strokeDasharray: "3 3" }}
                  contentStyle={{ background: "rgba(10,12,20,0.92)", border: "1px solid rgba(255,255,255,0.12)", borderRadius: 12 }}
                  formatter={(v, name) => {
                    if (name === "Avg CPC") return money(v);
                    if (name === "CTR") return pct01(v);
                    return v;
                  }}
                  labelFormatter={() => ""}
                />
                <Scatter data={scatter} fill="rgba(255,176,32,0.85)" name="Campaign" />
                {/* reference lines */}
                <Line type="linear" data={[{ x: 0, y: 0 }]} />
              </ScatterChart>
            </ResponsiveContainer>
          </div>
          <div className={styles.caption}>
            How to use: Points on the right (high CPC) and low on Y (low CTR) are candidates for bid/match type tightening.
          </div>
        </Card>
      </div>

      <Card title="Biggest Changes (Sortable Table)" subtitle="Investigate large jumps first — they often explain performance shifts.">
        <DataTable
          rows={changes}
          defaultSortKey="cost_delta"
          defaultSortDir="desc"
          searchKeys={["campaign", "status"]}
          placeholder="Search campaign / status…"
          columns={[
            { key: "campaign", label: "Campaign", sortable: true },
            { key: "status", label: "Status", sortable: true },
            { key: "cost", label: "Cost", sortable: true, render: (v) => money(v) },
            {
              key: "cost_delta",
              label: "Cost Δ",
              sortable: true,
              render: (v) => <span className={toneForDelta(v)}>{money(v)}</span>,
            },
            {
              key: "clicks_delta",
              label: "Clicks Δ",
              sortable: true,
              render: (v) => <span className={toneForDelta(v)}>{shortInt(v)}</span>,
            },
            {
              key: "cpc_delta",
              label: "CPC Δ",
              sortable: true,
              render: (v) => <span className={toneForDelta(v)}>{money(v)}</span>,
            },
          ]}
        />
        <div className={styles.footNote}>
          Tip: Large <b>Cost Δ</b> with flat/negative <b>Clicks Δ</b> suggests efficiency got worse (CPC inflation or lower relevance).
        </div>
      </Card>
    </div>
  );
}
