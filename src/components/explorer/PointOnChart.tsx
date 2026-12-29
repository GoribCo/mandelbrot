"use client";

import type { ChartSize } from "@/components/chart/useMapRenderer";
import type { ExplorerText } from "@/lib/i18n";
import { toNumber } from "@/lib/fixed";
import { pixelSizeFor, type ViewState } from "@/lib/view";
import type { FollowedPoint } from "./hooks/useFollowedPoint";
import { JuliaPreview } from "./JuliaPreview";
import { PathOnChart, PathPanel } from "./PathOfPoint";
import styles from "./Explorer.module.css";

/** Closer in than this, most paths lead out of the chart, so they get a drawing of their own. */
const PATH_ON_CHART = 3;

/** The point that is followed, and what there is to see of it. */
export function PointOnChart({ text, view, size, point, onOpen }: {
  text: ExplorerText;
  view: ViewState;
  size: ChartSize;
  point: FollowedPoint;
  onOpen: (view: ViewState) => void;
}) {
  const { previewing, path, place, held, sound } = point;
  if (!previewing && !path) return null;
  const pixel = pixelSizeFor(view, size.width, size.height);
  const x = toNumber(place.x);
  const y = toNumber(place.y);
  /** A held point starts its drawing afresh, which plays its path. */
  const key = held ? `${x} ${y}` : "";
  const onChart = view.zoom <= PATH_ON_CHART;
  return (
    <>
      {path && onChart && (
        <PathOnChart key={`chart ${key}`} path={path} playing={held} sounding={sound.point} place={([x, y]) => [
          (x - toNumber(view.x)) / pixel + size.width / 2,
          (toNumber(view.y) - y) / pixel + size.height / 2,
        ]} />
      )}
      <i className={styles.probe} style={{
        left: `${50 + (toNumber(place.x - view.x) / pixel / size.width) * 100}%`,
        top: `${50 - (toNumber(place.y - view.y) / pixel / size.height) * 100}%`,
      }} />
      {previewing && <JuliaPreview text={text} x={x} y={y} paletteId={view.paletteId} relief={view.relief} onOpen={onOpen} />}
      {path && (
        <PathPanel key={`panel ${key}`} text={text} x={x} y={y} path={path} plot={!onChart} playing={held}
          sounding={sound.point} soundOn={sound.on} onSound={() => sound.toggle(path)} />
      )}
    </>
  );
}
