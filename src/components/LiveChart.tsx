"use client";

import Link from "next/link";
import { useEffect, useState, type ComponentType, type ReactNode } from "react";
import type { LiveCanvasProps } from "@/components/chart/LiveCanvas";
import type { FractalKind } from "@/lib/fractals";
import type { ViewState } from "@/lib/view";
import styles from "./LiveChart.module.css";

export type LiveWords = LiveCanvasProps["words"];

/** The names of the places that a chart may start from, in the order of the fractals. */
export type StartNames = readonly { full: string; places: readonly string[] }[];

interface Start {
  view: ViewState;
  /** The explorer's address settings for it. */
  query: string;
  name: string;
  fractal: string;
}

/**
 * A chart to drag and zoom, as part of a page. The page brings its picture and words; what draws the
 * chart is loaded afterwards and takes the place of the picture. If it cannot be loaded, the picture stays.
 * With `starts`, every visit starts from another place instead of the fractal in the picture.
 */
export function LiveChart({ kind, words, picture, actions, starts, className = "", children }: {
  kind: FractalKind;
  words: LiveWords;
  picture: ReactNode;
  /** Buttons under the words on the chart. `href` is the explorer, which opens at the spot on show. */
  actions?: { href: string; open: string; go: string };
  starts?: StartNames;
  className?: string;
  children?: ReactNode;
}) {
  const [Canvas, setCanvas] = useState<ComponentType<LiveCanvasProps> | null>(null);
  /** Each press of "Take me somewhere" is one more. */
  const [trips, setTrips] = useState(0);
  const [spot, setSpot] = useState("");
  const [start, setStart] = useState<Start | null>(null);

  useEffect(() => {
    let current = true;
    import("@/components/chart/LiveCanvas").then(({ LiveCanvas, startView }) => {
      if (!current) return;
      if (starts) {
        const { spot, view, query } = startView();
        const { full, places } = starts[spot.fractal];
        setStart({ view, query, name: places[spot.place], fractal: full });
      }
      setCanvas(() => LiveCanvas);
    }, () => {});
    return () => {
      current = false;
    };
  }, [starts]);

  return (
    <div className={`${styles.live} ${className}`} data-moved={Boolean(start || spot || trips)}>
      <div className={styles.picture}>{picture}</div>
      {Canvas && <Canvas kind={start?.view.kind ?? kind} start={start?.view}
        words={start ? { ...words, chart: `${start.name}, ${start.fractal}` } : words} trips={trips} onSpot={actions && setSpot} />}
      {(children || actions) && (
        <div className={styles.say}>
          {children}
          {start && !spot && !trips && <p className={styles.name}><b>{start.name}</b>, {start.fractal}</p>}
          {actions && (
            <div>
              <Link href={actions.href + (spot || (start?.query ?? ""))} className="button">{actions.open}</Link>
              {Canvas && <button type="button" className="button" data-quiet onClick={() => setTrips(trips + 1)}>{actions.go}</button>}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
