"use client";

import type { ExplorerText } from "@/lib/i18n";
import type { PointPath } from "@/lib/fractals/path";
import { formatConstant } from "./format";
import styles from "./Explorer.module.css";

type Point = readonly [x: number, y: number];

/** Longer lines make drawing unreliable, and only lead out of the picture. */
const FAR = 1e5;
/** More steps than this get thin lines, or they would cover everything. */
const LONG = 40;

/** The path in pixels of a drawing whose origin and scale are given. */
function Drawing({ path, place, playing, sounding }: { path: PointPath; place: (point: Point) => Point; playing: boolean; sounding: Point | null }) {
  const near = (point: Point): Point => {
    const [x, y] = place(point);
    const shrink = Math.min(1, FAR / Math.max(1, Math.hypot(x, y)));
    return [x * shrink, y * shrink];
  };
  const points = path.points.map(near);
  const line = (list: Point[]) => list.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" ");
  // A line without length and with round ends is a dot.
  const dots = (list: Point[]) => list.map(([x, y]) => `M${x.toFixed(1)} ${y.toFixed(1)}h0`).join("");
  const heard = sounding && near(sounding);
  const loop = path.end.type === "loop" ? path.end.points.map(near) : [];
  return (
    <g data-long={points.length > LONG}>
      <polyline points={line(points)} className={styles.pathEdge} />
      <polyline points={line(points)} className={styles.pathLine} pathLength={1} data-playing={playing} />
      <path d={dots(points)} className={styles.pathDots} />
      {loop.length > 0 && (
        <>
          <polygon points={line(loop)} className={styles.loopLine} />
          <path d={dots(loop)} className={styles.loopDots} />
        </>
      )}
      <circle cx={points[0][0]} cy={points[0][1]} r="6" className={styles.pathStart} />
      {heard && <circle cx={heard[0]} cy={heard[1]} r="10" className={styles.pathHeard} />}
    </g>
  );
}

/** Drawn right on the chart. */
export function PathOnChart({ path, place, playing, sounding }: { path: PointPath; place: (point: Point) => Point; playing: boolean; sounding: Point | null }) {
  return (
    <svg className={styles.pathOnChart} aria-hidden="true">
      <Drawing path={path} place={place} playing={playing} sounding={sounding} />
    </svg>
  );
}

const PLOT = 200;

/** A drawing of its own, for a chart that shows too little of the plane to hold the path. */
function PathPlot({ path, playing, sounding }: { path: PointPath; playing: boolean; sounding: Point | null }) {
  const inner = path.points.filter(([x, y]) => Math.hypot(x, y) <= 4);
  const list = inner.length ? inner : path.points.slice(0, 1);
  const [xs, ys] = [list.map(([x]) => x), list.map(([, y]) => y)];
  const middle = [xs, ys].map((values) => (Math.min(...values) + Math.max(...values)) / 2);
  const reach = Math.max(0.05, ...[xs, ys].map((values) => (Math.max(...values) - Math.min(...values)) / 2)) * 1.25;
  const scale = PLOT / 2 / reach;
  const place = ([x, y]: Point): Point => [(x - middle[0]) * scale + PLOT / 2, PLOT / 2 - (y - middle[1]) * scale];
  const [zeroX, zeroY] = place([0, 0]);
  return (
    <svg viewBox={`0 0 ${PLOT} ${PLOT}`} className={styles.pathPlot} aria-hidden="true">
      <path d={`M${zeroX} 0V${PLOT}M0 ${zeroY}H${PLOT}`} className={styles.pathAxes} />
      <Drawing path={path} place={place} playing={playing} sounding={sounding} />
    </svg>
  );
}

/** Says where the path ends. */
export function PathPanel({ text, x, y, path, plot, playing, sounding, soundOn, onSound }: {
  text: ExplorerText;
  x: number;
  y: number;
  path: PointPath;
  plot: boolean;
  playing: boolean;
  sounding: Point | null;
  soundOn: boolean;
  onSound: () => void;
}) {
  const { end } = path;
  const ending = end.type === "leaves" ? text.pathLeaves.replace("{number}", String(end.steps))
    : end.type === "stays" ? text.pathStays
      : end.points.length === 1 ? text.pathSettles : text.pathLoop.replace("{number}", String(end.points.length));
  return (
    <figure className={`${styles.preview} ${styles.pathPanel}`}>
      {plot && <PathPlot path={path} playing={playing} sounding={sounding} />}
      <figcaption>
        <b>{ending}</b>
        <span>{formatConstant(x)} {y < 0 ? "−" : "+"} {formatConstant(Math.abs(y))}i</span>
      </figcaption>
      <button type="button" aria-pressed={soundOn} onClick={onSound}>{soundOn ? text.soundOff : text.sound}</button>
    </figure>
  );
}
