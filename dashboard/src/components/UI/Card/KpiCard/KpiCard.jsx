import styles from "./KpiCard.module.css";

export default function KpiCard({ label, value, hint, tone = "neutral" }) {
  return (
    <div className={`${styles.kpi} ${styles[tone]}`}>
      <div className={styles.label}>{label}</div>
      <div className={styles.value}>{value}</div>
      {hint && <div className={styles.hint}>{hint}</div>}
    </div>
  );
}
