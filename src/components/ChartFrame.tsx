import type { ReactNode } from "react";
import { divideAxis, divideExactAxis } from "@/lib/axis";
import type { Fixed } from "@/lib/fixed";
import styles from "./ChartFrame.module.css";

export interface ChartRange {
  left: number;
  right: number;
  bottom: number;
  top: number;
}

/** A range given by its exact centre, for zooms where the edges are the same ordinary number. */
export interface ChartArea {
  x: Fixed;
  y: Fixed;
  width: number;
  height: number;
}

/** The scaled border of a chart. Each dark or light bar is one round step on the plane. */
export function ChartFrame({
  range,
  area,
  columns = 6,
  rows = 5,
  realAxes = false,
  className = "",
  children,
}: ({ range: ChartRange; area?: undefined } | { area: ChartArea; range?: undefined }) & {
  columns?: number;
  rows?: number;
  /** Leaves the i off the numbers up the side. */
  realAxes?: boolean;
  className?: string;
  children: ReactNode;
}) {
  const across = area ? divideExactAxis(area.x, area.width, columns) : divideAxis(range.left, range.right, columns);
  const up = area ? divideExactAxis(area.y, area.height, rows) : divideAxis(range.bottom, range.top, rows);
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
