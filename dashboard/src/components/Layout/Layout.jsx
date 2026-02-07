import { NavLink } from "react-router-dom";
import styles from "./Layout.module.css";
import {
  BarChart3,
  TrendingUp,
  Search,
  Clock,
  Smartphone,
  Gauge,
} from "lucide-react";

const nav = [
  { to: "/overview", label: "Overview", icon: BarChart3 },
  { to: "/campaigns", label: "Campaigns & Changes", icon: TrendingUp },
  { to: "/search", label: "Search Terms & Words", icon: Search },
  { to: "/time", label: "Time (Day/Hour)", icon: Clock },
  { to: "/device-network", label: "Device & Network", icon: Smartphone },
  { to: "/optimisation", label: "Optimisation Score", icon: Gauge },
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
          {nav.map((n) => {
            const Icon = n.icon;

            return (
              <NavLink
                key={n.to}
                to={n.to}
                className={({ isActive }) =>
                  isActive ? `${styles.link} ${styles.active}` : styles.link
                }
              >
                <span className={styles.linkInner}>
                  <span className={styles.iconWrap}>
                    <Icon size={16} className={styles.icon} />
                  </span>
                  <span className={styles.linkText}>{n.label}</span>
                </span>
              </NavLink>
            );
          })}
        </nav>

        <div className={styles.footerNote}>
          MVP focus: explain <b>what</b> is happening, <b>why</b>, and{" "}
          <b>what to improve</b>.
        </div>
      </aside>

      <main className={styles.main}>
        <div className={styles.content}>{children}</div>
      </main>
    </div>
  );
}
