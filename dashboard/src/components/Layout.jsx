import { NavLink } from "react-router-dom";
import styles from "./Layout.module.css";

const nav = [
  { to: "/overview", label: "Overview" },
  { to: "/campaigns", label: "Campaigns & Changes" },
  { to: "/search", label: "Search Terms & Words" },
  { to: "/time", label: "Time (Day/Hour)" },
  { to: "/device-network", label: "Device & Network" },
  { to: "/optimisation", label: "Optimisation Score" },
];

export default function Layout({ children }) {
  return (
    <div className={styles.shell}>
      <aside className={styles.sidebar}>
        <div className={styles.brand}>
          <div className={styles.logoDot} />
          <div>
            <div className={styles.brandTitle}>Google Ads Dashboard</div>
            <div className={styles.brandSub}>Frontend-only • CSV-driven</div>
          </div>
        </div>

        <nav className={styles.nav}>
          {nav.map((n) => (
            <NavLink
              key={n.to}
              to={n.to}
              className={({ isActive }) =>
                isActive ? `${styles.link} ${styles.active}` : styles.link
              }
            >
              {n.label}
            </NavLink>
          ))}
        </nav>

        <div className={styles.footerNote}>
          MVP focus: explain <b>what</b> is happening, <b>why</b>, and <b>what to improve</b>.
        </div>
      </aside>

      <main className={styles.main}>
        <div className={styles.content}>{children}</div>
      </main>
    </div>
  );
}
