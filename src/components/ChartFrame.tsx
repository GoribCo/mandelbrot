import type { ReactNode } from "react";
import { divideAxis } from "@/lib/axis";
import styles from "./ChartFrame.module.css";

export interface ChartRange {
  left: number;
  right: number;
  bottom: number;
  top: number;
}

/** The scaled border of a chart. Each dark or light bar is one round step on the plane. */
export function ChartFrame({
  range,
  columns = 6,
  rows = 5,
  realAxes = false,
  className = "",
  children,
}: {
  range: ChartRange;
  columns?: number;
  rows?: number;
  /** Leaves the i off the numbers up the side. */
  realAxes?: boolean;
  className?: string;
  children: ReactNode;
}) {
  const across = divideAxis(range.left, range.right, columns);
  const up = divideAxis(range.bottom, range.top, rows);
  const horizontal = across.segments.map(({ start, length, dark }) =>
    dark ? <i key={start} style={{ left: `${start}%`, width: `${length}%` }} /> : null,
  );
  const vertical = up.segments.map(({ start, length, dark }) =>
    dark ? <i key={start} style={{ bottom: `${start}%`, height: `${length}%` }} /> : null,
  );
  return (
    <div className={`${styles.frame} ${className}`}>
      <div className={styles.labelsTop} aria-hidden="true">
        {across.ticks.map(({ position, label }) => (
          <span key={position} style={{ left: `${position}%` }}>{label}</span>
        ))}
      </div>
      <div className={styles.labelsLeft} aria-hidden="true">
        {up.ticks.map(({ position, label }) => (
          <span key={position} style={{ bottom: `${position}%` }}>
            {label === "0" || realAxes ? label : `${label}i`}
          </span>
        ))}
      </div>
      <div className={`${styles.edge} ${styles.top}`} aria-hidden="true">{horizontal}</div>
      <div className={`${styles.edge} ${styles.bottom}`} aria-hidden="true">{horizontal}</div>
      <div className={`${styles.edge} ${styles.left}`} aria-hidden="true">{vertical}</div>
      <div className={`${styles.edge} ${styles.right}`} aria-hidden="true">{vertical}</div>
      <div className={styles.map}>{children}</div>
    </div>
  );
}
