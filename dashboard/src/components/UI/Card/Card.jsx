import styles from "./Card.module.css";

export default function Card({ title, right, children, subtitle }) {
  return (
    <section className={styles.card}>
      {(title || right) && (
        <div className={styles.head}>
          <div>
            {title && <div className={styles.title}>{title}</div>}
            {subtitle && <div className={styles.sub}>{subtitle}</div>}
          </div>
          {right && <div className={styles.right}>{right}</div>}
        </div>
      )}
      <div className={styles.body}>{children}</div>
    </section>
  );
}
