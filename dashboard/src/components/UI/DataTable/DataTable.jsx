import { useMemo, useState } from "react";
import styles from "./DataTable.module.css";

export default function DataTable({
  rows,
  columns,
  defaultSortKey,
  defaultSortDir = "desc",
  searchKeys = [],
  placeholder = "Search…",
  rightSlot,
}) {
  const [q, setQ] = useState("");
  const [sortKey, setSortKey] = useState(defaultSortKey);
  const [sortDir, setSortDir] = useState(defaultSortDir);

  const filtered = useMemo(() => {
    if (!q.trim()) return rows;
    const qq = q.trim().toLowerCase();
    return rows.filter((r) =>
      searchKeys.some((k) => String(r[k] ?? "").toLowerCase().includes(qq))
    );
  }, [rows, q, searchKeys]);

  const sorted = useMemo(() => {
    if (!sortKey) return filtered;
    const dir = sortDir === "asc" ? 1 : -1;

    return [...filtered].sort((a, b) => {
      const av = a[sortKey];
      const bv = b[sortKey];

      const an = typeof av === "number" && Number.isFinite(av);
      const bn = typeof bv === "number" && Number.isFinite(bv);

      if (an && bn) return dir * (av - bv);
      return dir * String(av ?? "").localeCompare(String(bv ?? ""));
    });
  }, [filtered, sortKey, sortDir]);

  function toggleSort(k) {
    if (k !== sortKey) {
      setSortKey(k);
      setSortDir("desc");
      return;
    }
    setSortDir((d) => (d === "desc" ? "asc" : "desc"));
  }

  return (
    <div className={styles.wrap}>
      <div className={styles.toolbar}>
        <input
          className={styles.search}
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder={placeholder}
        />
        <div>{rightSlot}</div>
      </div>

      <div className={styles.tableWrap}>
        <table className={styles.table}>
          <thead>
            <tr>
              {columns.map((c) => (
                <th
                  key={c.key}
                  className={c.sortable ? styles.sortable : undefined}
                  onClick={c.sortable ? () => toggleSort(c.key) : undefined}
                  title={c.sortable ? "Click to sort" : undefined}
                >
                  <div className={styles.thInner}>
                    <span>{c.label}</span>
                    {c.sortable && sortKey === c.key && (
                      <span className={styles.sortArrow}>
                        {sortDir === "desc" ? "▼" : "▲"}
                      </span>
                    )}
                  </div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {sorted.map((r, i) => (
              <tr key={r.__key ?? i}>
                {columns.map((c) => (
                  <td key={c.key}>
                    {c.render ? c.render(r[c.key], r) : String(r[c.key] ?? "")}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>

        {!sorted.length && (
          <div className={styles.empty}>No rows match your search.</div>
        )}
      </div>
    </div>
  );
}
