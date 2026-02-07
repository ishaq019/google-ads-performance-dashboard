export default function HeatmapGrid({ days, hours, valueFn, labelFn }) {
  const values = [];
  for (const d of days) for (const h of hours) values.push(valueFn(d, h) || 0);

  const max = Math.max(...values, 0) || 1;

  return (
    <div style={{ overflowX: "auto" }}>
      <div style={{ display: "grid", gridTemplateColumns: `120px repeat(${hours.length}, 26px)` }}>
        <div></div>
        {hours.map((h) => (
          <div key={h} style={{ fontSize: 11, textAlign: "center", opacity: 0.7 }}>
            {h}
          </div>
        ))}

        {days.map((d) => (
          <div key={d} style={{ display: "contents" }}>
            <div style={{ fontSize: 12, paddingRight: 8, display: "flex", alignItems: "center" }}>
              {d}
            </div>

            {hours.map((h) => {
              const v = valueFn(d, h) || 0;
              const intensity = v / max; // 0..1
              const bg = `rgba(255,165,0,${0.08 + intensity * 0.85})`;

              return (
                <div
                  key={d + "_" + h}
                  title={`${d} @ ${h}:00 — ${labelFn ? labelFn(v) : v}`}
                  style={{
                    width: 24,
                    height: 24,
                    margin: 1,
                    borderRadius: 4,
                    background: bg,
                    border: "1px solid rgba(0,0,0,0.03)",
                  }}
                />
              );
            })}
          </div>
        ))}
      </div>
    </div>
  );
}