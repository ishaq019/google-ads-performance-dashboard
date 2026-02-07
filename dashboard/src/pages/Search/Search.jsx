// dashboard/src/pages/Search.jsx
import { useMemo, useState } from "react";
import styles from "./Search.module.css";

import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ScatterChart,
  Scatter,
  ZAxis,
} from "recharts";

import { useSearchData } from "../../hooks/useSearchData";

const money = (n) =>
  `₹${Number(n || 0).toLocaleString(undefined, { maximumFractionDigits: 2 })}`;

const pct = (x) =>
  `${(Number(x || 0) * 100).toLocaleString(undefined, { maximumFractionDigits: 2 })}%`;

export default function Search() {
  const { loading, error, terms, words, termsSummary, wordsSummary } =
    useSearchData();

  const [mode, setMode] = useState("terms"); // terms | words
  const [query, setQuery] = useState("");
  const [sortKey, setSortKey] = useState("cost");
  const [sortDir, setSortDir] = useState("desc");

  const rows = mode === "terms" ? terms : words;
  const summary = mode === "terms" ? termsSummary : wordsSummary;

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return rows;
    return rows.filter((r) => String(r.term).toLowerCase().includes(q));
  }, [rows, query]);

  const sorted = useMemo(() => {
    const out = [...filtered].sort((a, b) => {
      const av = a?.[sortKey] ?? 0;
      const bv = b?.[sortKey] ?? 0;
      return sortDir === "asc" ? av - bv : bv - av;
    });
    return out;
  }, [filtered, sortKey, sortDir]);

  const top10Spend = useMemo(() => {
    return [...rows]
      .sort((a, b) => (b.cost || 0) - (a.cost || 0))
      .slice(0, 10)
      .map((r) => ({ name: r.term, cost: r.cost || 0 }));
  }, [rows]);

  const scatter = useMemo(() => {
    return rows
      .filter((r) => (r.impressions || 0) > 0)
      .slice(0, 250)
      .map((r) => ({
        term: r.term,
        cpc: r.avg_cpc || 0,
        ctr: r.ctr || 0,
        cost: r.cost || 0,
      }));
  }, [rows]);

  const waste = useMemo(() => {
    const costs = rows.map((r) => r.cost || 0).sort((a, b) => a - b);
    const median = costs.length ? costs[Math.floor(costs.length / 2)] : 0;

    const flagged = rows.filter((r) => {
      const value = (r.conversions || 0) + (r.interactions || 0);
      return (r.cost || 0) > median && (r.clicks || 0) >= 15 && value === 0;
    });

    const wasteSpend = flagged.reduce((a, r) => a + (r.cost || 0), 0);
    const wastePct = summary.totalCost > 0 ? wasteSpend / summary.totalCost : 0;

    return { median, flagged, wasteSpend, wastePct };
  }, [rows, summary.totalCost]);

  const toggleSort = (k) => {
    if (sortKey === k) setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    else {
      setSortKey(k);
      setSortDir("desc");
    }
  };

  if (loading) return <div className={styles.page}>Loading…</div>;
  if (error) return <div className={`${styles.page} ${styles.error}`}>{error}</div>;

  return (
    <div className={styles.page}>
      <div className={styles.header}>
        <div>
          <h1 className={styles.title}>Search Terms & Words</h1>
          <p className={styles.subtitle}>
            Identify wasted spend and relevance issues using CTR/CPC patterns.
          </p>
        </div>

        <div className={styles.toggle}>
          <button
            className={mode === "terms" ? styles.active : ""}
            onClick={() => setMode("terms")}
          >
            Search Terms
          </button>
          <button
            className={mode === "words" ? styles.active : ""}
            onClick={() => setMode("words")}
          >
            Words
          </button>
        </div>
      </div>

      {/* PROOF banner */}
      <div className={styles.debug}>
        mode={mode} | rows={rows.length} | top spend={money(summary.totalCost)}
      </div>

      <div className={styles.kpis}>
        <div className={styles.kpi}>
          <div className={styles.kpiLabel}>Total Spend</div>
          <div className={styles.kpiValue}>{money(summary.totalCost)}</div>
        </div>
        <div className={styles.kpi}>
          <div className={styles.kpiLabel}>Clicks</div>
          <div className={styles.kpiValue}>
            {(summary.totalClicks || 0).toLocaleString()}
          </div>
        </div>
        <div className={styles.kpi}>
          <div className={styles.kpiLabel}>Impressions</div>
          <div className={styles.kpiValue}>
            {(summary.totalImpr || 0).toLocaleString()}
          </div>
        </div>
        <div className={`${styles.kpi} ${styles.kpiAccent}`}>
          <div className={styles.kpiLabel}>Overall CTR</div>
          <div className={styles.kpiValue}>{pct(summary.overallCtr)}</div>
        </div>
        <div className={styles.kpi}>
          <div className={styles.kpiLabel}>Weighted Avg CPC</div>
          <div className={styles.kpiValue}>{money(summary.weightedCpc)}</div>
        </div>
        <div className={styles.kpi}>
          <div className={styles.kpiLabel}>Waste Spend</div>
          <div className={styles.kpiValue}>{money(waste.wasteSpend)}</div>
          <div className={styles.kpiHint}>
            {(waste.wastePct * 100).toFixed(1)}% of spend
          </div>
        </div>
      </div>

      <div className={styles.grid2}>
        <div className={styles.card}>
          <div className={styles.cardHead}>
            <h3 className={styles.cardTitle}>Top 10 by Spend</h3>
            <span className={styles.cardNote}>Bar = cost</span>
          </div>
          <div className={styles.chart}>
            <ResponsiveContainer width="100%" height={320}>
              <BarChart data={top10Spend}>
                <XAxis dataKey="name" hide />
                <YAxis />
                <Tooltip formatter={(v) => money(v)} />
                <Bar dataKey="cost" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className={styles.card}>
          <div className={styles.cardHead}>
            <h3 className={styles.cardTitle}>CTR vs Avg CPC</h3>
            <span className={styles.cardNote}>X=CPC, Y=CTR, size=Spend</span>
          </div>
          <div className={styles.chart}>
            <ResponsiveContainer width="100%" height={320}>
              <ScatterChart>
                <XAxis dataKey="cpc" name="Avg CPC" />
                <YAxis
                  dataKey="ctr"
                  name="CTR"
                  tickFormatter={(v) => `${(v * 100).toFixed(1)}%`}
                />
                <ZAxis dataKey="cost" range={[30, 140]} name="Spend" />
                <Tooltip
                  formatter={(v, k) =>
                    k === "ctr" ? pct(v) : k === "cpc" ? money(v) : money(v)
                  }
                  labelFormatter={(_, payload) => payload?.[0]?.payload?.term || ""}
                />
                <Scatter data={scatter} />
              </ScatterChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <div className={styles.card}>
        <div className={styles.cardHead}>
          <h3 className={styles.cardTitle}>Table (sortable + search)</h3>
          <span className={styles.cardNote}>Highlight = likely waste</span>
        </div>

        <div className={styles.tableTools}>
          <input
            className={styles.search}
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search…"
          />
          <div className={styles.meta}>Rows: {sorted.length}</div>
        </div>

        <div className={styles.tableWrap}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th>Term</th>
                <th onClick={() => toggleSort("cost")}>Cost</th>
                <th onClick={() => toggleSort("clicks")}>Clicks</th>
                <th onClick={() => toggleSort("impressions")}>Impr</th>
                <th onClick={() => toggleSort("ctr")}>CTR</th>
                <th onClick={() => toggleSort("avg_cpc")}>Avg CPC</th>
              </tr>
            </thead>
            <tbody>
              {sorted.slice(0, 80).map((r, i) => {
                const value = (r.conversions || 0) + (r.interactions || 0);
                const isWaste =
                  (r.cost || 0) > waste.median &&
                  (r.clicks || 0) >= 15 &&
                  value === 0;

                return (
                  <tr key={i} className={isWaste ? styles.waste : ""}>
                    <td className={styles.term}>{r.term}</td>
                    <td>{money(r.cost)}</td>
                    <td>{(r.clicks || 0).toLocaleString()}</td>
                    <td>{(r.impressions || 0).toLocaleString()}</td>
                    <td>{pct(r.ctr)}</td>
                    <td>{money(r.avg_cpc)}</td>
                  </tr>
                );
              })}

              {sorted.length === 0 && (
                <tr>
                  <td className={styles.empty} colSpan={6}>
                    No rows found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div className={styles.foot}>
          If conversions are missing in the export, “waste” is an efficiency flag
          (CTR/CPC) — not proof of bad ROI. Use it to shortlist terms for negative
          keywords + match-type tightening.
        </div>
      </div>
    </div>
  );
}
