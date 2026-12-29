"use client";

import { useState } from "react";
import type { ExplorerText } from "@/lib/i18n";
import type { ViewState } from "@/lib/view";
import { parseView, serialiseView } from "@/lib/viewLink";
import { formatZoom } from "@/components/explorer/format";
import { useSavedPlaces, writePlaces, type SavedPlace } from "./placeStore";
import { fractalText } from "../names";
import styles from "@/components/explorer/Explorer.module.css";

export function SavedPlaces({ text, numbers, view, takeThumbnail, onOpen }: {
  text: ExplorerText;
  numbers: string;
  view: ViewState;
  takeThumbnail: () => string;
  onOpen: (view: ViewState) => void;
}) {
  const places = useSavedPlaces();
  const [full, setFull] = useState(false);
  const [removed, setRemoved] = useState<{ place: SavedPlace; index: number } | null>(null);

  function add() {
    const name = view.kind === "own" ? view.params.rule : fractalText(text, view.kind).name;
    const place = {
      id: `${Date.now()}`,
      name: view.zoom > 1.5 ? `${name}, ${formatZoom(view.zoom, numbers)}×` : name,
      query: serialiseView(view, true),
      picture: takeThumbnail(),
    };
    setRemoved(null);
    setFull(!writePlaces((current) => [place, ...current]));
  }

  return (
    <details className={styles.more}>
      <summary>{text.places}{places.length > 0 && ` (${places.length})`}</summary>
      <button type="button" className={styles.wide} onClick={add}>{text.placeAdd}</button>
      <div role="status">
        {full && <p className={styles.note}>{text.placesFull}</p>}
        {removed && (
          <p className={styles.note}>
            {text.placeRemoved.replace("{name}", removed.place.name)}{" "}
            <button type="button" className={styles.link}
              onClick={() => {
                if (writePlaces((current) => current.toSpliced(removed.index, 0, removed.place))) setRemoved(null);
              }}>{text.undo}</button>
          </p>
        )}
      </div>
      {places.length === 0 ? <p className={styles.note}>{text.placesEmpty}</p> : (
        <ul className={styles.places}>
          {places.map((place, index) => (
            <li key={place.id}>
              <button type="button" aria-label={text.placeOpen.replace("{name}", place.name)}
                onClick={() => onOpen(parseView(new URLSearchParams(place.query)))}>
                {/* eslint-disable-next-line @next/next/no-img-element -- kept in the browser, so there is no file to optimise */}
                <img src={place.picture} alt="" width={160} height={120} />
              </button>
              <input aria-label={text.placeName} defaultValue={place.name} maxLength={60}
                onBlur={(event) => {
                  const name = event.target.value.trim();
                  if (!name) event.target.value = place.name;
                  else if (name !== place.name) writePlaces((current) => current.map((other) => (other.id === place.id ? { ...other, name } : other)));
                }}
                onKeyDown={(event) => {
                  if (event.key === "Enter") event.currentTarget.blur();
                }} />
              <button type="button" className={styles.remove} aria-label={text.placeRemove.replace("{name}", place.name)}
                onClick={() => {
                  if (writePlaces((current) => current.filter(({ id }) => id !== place.id))) setRemoved({ place, index });
                  setFull(false);
                }}>×</button>
            </li>
          ))}
        </ul>
      )}
    </details>
  );
}
