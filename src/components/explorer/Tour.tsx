"use client";

import { TOURS, TOUR_IDS, type TourId } from "@/lib/config/tours";
import type { ExplorerText } from "@/lib/i18n";
import styles from "./Explorer.module.css";

export interface TourStop {
  id: TourId;
  stop: number;
}

export function TourList({ text, onStart }: { text: ExplorerText; onStart: (id: TourId) => void }) {
  return (
    <ul className={styles.tours}>
      {TOUR_IDS.map((id) => (
        <li key={id}><button type="button" className={styles.wide} onClick={() => onStart(id)}>{text.tourTexts[id].title}</button></li>
      ))}
    </ul>
  );
}

/** The words of a stop, over the bottom of the chart. */
export function TourPanel({ text, at: { id, stop }, onGo, onEnd }: {
  text: ExplorerText;
  at: TourStop;
  onGo: (stop: number) => void;
  onEnd: () => void;
}) {
  const { title, stops } = text.tourTexts[id];
  const last = stop === TOURS[id].length - 1;
  return (
    <section className={styles.tour} aria-label={title}>
      <p className={styles.tourTitle}>
        <b>{title}</b>
        <span>{text.stop.replace("{number}", String(stop + 1)).replace("{total}", String(TOURS[id].length))}</span>
      </p>
      <p aria-live="polite">{stops[stop]}</p>
      <div>
        <button type="button" disabled={stop === 0} onClick={() => onGo(stop - 1)}>{text.back}</button>
        {!last && <button type="button" className={styles.main} onClick={() => onGo(stop + 1)}>{text.next}</button>}
        <button type="button" className={last ? styles.main : ""} onClick={onEnd}>{text.end}</button>
      </div>
    </section>
  );
}
