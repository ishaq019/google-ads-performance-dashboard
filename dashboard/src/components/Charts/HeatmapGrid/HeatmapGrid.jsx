import styles from "./HeatmapGrid.module.css";

export default function HeatmapGrid({
  days,
  hours,
  valueFn,
  labelFn,
  maxOverride,
}) {
  const values = [];
  for (const d of days) for (const h of hours) values.push(valueFn(d, h) || 0);
  const max = (maxOverride ?? Math.max(...values, 0)) || 1;

  return (
    <div className={styles.wrap}>
      <div className={styles.grid} style={{ gridTemplateColumns: `120px repeat(${hours.length}, 26px)` }}>
        <div className={styles.corner}></div>

        {hours.map((h) => (
          <div key={h} className={styles.colHead}>{h}</div>
        ))}

        {days.map((d) => (
          <div key={d} className={styles.row}>
            <div className={styles.rowHead}>{d}</div>

            {hours.map((h) => {
              const v = valueFn(d, h) || 0;
              const intensity = Math.min(1, v / max);
              const bg = `rgba(255,165,0,${0.08 + intensity * 0.85})`;

              return (
                <div
                  key={`${d}-${h}`}
                  className={styles.cell}
                  style={{ background: bg }}
                  title={`${d} @ ${h}:00 — ${labelFn ? labelFn(v) : v}`}
                />
              );
            })}
          </div>
        ))}
      </div>
    </div>
  );
}
