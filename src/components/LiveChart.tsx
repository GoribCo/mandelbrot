"use client";

import Link from "next/link";
import { useEffect, useState, type ComponentType, type ReactNode } from "react";
import type { LiveCanvasProps } from "@/explorer/LiveCanvas";
import type { FractalKind } from "@/lib/formulas";
import styles from "./LiveChart.module.css";

export type LiveWords = LiveCanvasProps["words"];

/**
 * A chart to drag and zoom, as part of a page. The page brings its picture and words; what draws the
 * chart is loaded afterwards and takes the place of the picture. If it cannot be loaded, the picture stays.
 */
export function LiveChart({ kind, words, picture, actions, className = "", children }: {
  kind: FractalKind;
  words: LiveWords;
  picture: ReactNode;
  /** Buttons under the words on the chart. `href` is the explorer, which opens at the spot on show. */
  actions?: { href: string; open: string; go: string };
  className?: string;
  children?: ReactNode;
}) {
  const [Canvas, setCanvas] = useState<ComponentType<LiveCanvasProps> | null>(null);
  /** Each press of "Take me somewhere" is one more. */
  const [trips, setTrips] = useState(0);
  const [spot, setSpot] = useState("");

  useEffect(() => {
    let current = true;
    import("@/explorer/LiveCanvas").then((loaded) => {
      if (current) setCanvas(() => loaded.LiveCanvas);
    }, () => {});
    return () => {
      current = false;
    };
  }, []);

  return (
    <div className={`${styles.live} ${className}`} data-moved={Boolean(spot || trips)}>
      <div className={styles.picture}>{picture}</div>
      {Canvas && <Canvas kind={kind} words={words} trips={trips} onSpot={actions && setSpot} />}
      {(children || actions) && (
        <div className={styles.say}>
          {children}
          {actions && (
            <div>
              <Link href={actions.href + spot} className="button">{actions.open}</Link>
              {Canvas && <button type="button" className="button" data-quiet onClick={() => setTrips(trips + 1)}>{actions.go}</button>}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
