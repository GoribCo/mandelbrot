import { orbit } from "@/lib/formulas";
import styles from "./OrbitFigure.module.css";

const SCALE = 100;

/** The first steps of z² + c from zero, joined up. Drawn while the site is built. */
export function OrbitFigure({ re, im, steps, caption }: { re: number; im: number; steps: number; caption: string }) {
  const points = orbit(re, im, steps).map(([x, y]) => [x * SCALE, -y * SCALE] as const);
  return (
    <figure className={styles.figure}>
      <svg viewBox="-215 -215 430 430" role="img" aria-label={`Orbit for c = ${re} + ${im}i. ${caption}`}>
        <rect x="-215" y="-215" width="430" height="430" className={styles.water} />
        <circle r={2 * SCALE} className={styles.limit} />
        <line x1="-215" x2="215" className={styles.axis} />
        <line y1="-215" y2="215" className={styles.axis} />
        <polyline points={points.map((point) => point.join(",")).join(" ")} className={styles.path} />
        {points.map(([x, y], i) => <circle key={i} cx={x} cy={y} r={i === 0 ? 7 : 4.5} className={i === 0 ? styles.start : styles.dot} />)}
      </svg>
      <figcaption>{caption}</figcaption>
    </figure>
  );
}
