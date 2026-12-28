"use client";

import { useSyncExternalStore } from "react";

export interface SavedPlace {
  id: string;
  name: string;
  /** The view, as in the explorer's address. */
  query: string;
  /** A small picture, as a data address. */
  picture: string;
}

/** Other GoribCo sites share the storage, hence the prefix. */
const KEY = "fractal-charts-places";
const NONE: readonly SavedPlace[] = [];
const listeners = new Set<() => void>();
let seen: string | null = null;
let places = NONE;

function parse(text: string | null): readonly SavedPlace[] {
  try {
    const list: unknown = JSON.parse(text ?? "[]");
    if (!Array.isArray(list)) return NONE;
    return list.filter((place): place is SavedPlace =>
      ["id", "name", "query", "picture"].every((key) => typeof place?.[key] === "string"));
  } catch {
    return NONE;
  }
}

function read(): readonly SavedPlace[] {
  let text: string | null = null;
  try {
    text = localStorage.getItem(KEY);
  } catch {
    // Storage is blocked, so there are none.
  }
  if (text !== seen) {
    seen = text;
    places = parse(text);
  }
  return places;
}

/** False if the browser has no room left, or allows no storage. */
export function writePlaces(change: (current: readonly SavedPlace[]) => readonly SavedPlace[]): boolean {
  try {
    localStorage.setItem(KEY, JSON.stringify(change(read())));
  } catch {
    return false;
  }
  listeners.forEach((listener) => listener());
  return true;
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  window.addEventListener("storage", listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", listener);
  };
}

export function useSavedPlaces(): readonly SavedPlace[] {
  return useSyncExternalStore(subscribe, read, () => NONE);
}
