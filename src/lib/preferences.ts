"use client";

import { useSyncExternalStore } from "react";

/** Choices kept in this browser. Other GoribCo sites share the storage, hence the prefix. */
export type Preference = "lang" | "theme" | "size" | "colours" | "own";
const PREFIX = "fractal-charts-";
export const THEME_COLOURS = { light: "#f7fbfa", dark: "#0c1c25" } as const;

const listeners = new Set<() => void>();

/** The saved choice, or "" for the default. */
export function readPreference(name: Preference): string {
  try {
    return localStorage.getItem(PREFIX + name) ?? "";
  } catch {
    return ""; // Storage is blocked. The site works, but forgets.
  }
}

export function savePreference(name: Preference, value: string): void {
  try {
    if (value) localStorage.setItem(PREFIX + name, value);
    else localStorage.removeItem(PREFIX + name);
  } catch {
    // As above.
  }
  if (name !== "lang" && name !== "own") document.documentElement.setAttribute(`data-${name}`, value);
  if (name === "theme") colourBrowser(value);
  listeners.forEach((listener) => listener());
}

/** Phones tint their own bars to match the page. The page's tags cover only the device's own theme. */
export function colourBrowser(theme: string): void {
  for (const tag of document.querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]')) {
    const own = tag.media.includes("dark") ? "dark" : "light";
    tag.content = THEME_COLOURS[theme === "light" || theme === "dark" ? theme : own];
  }
}

export function onPreferenceChange(listener: () => void): () => void {
  listeners.add(listener);
  window.addEventListener("storage", listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", listener);
  };
}

export function usePreference(name: Preference): string {
  return useSyncExternalStore(onPreferenceChange, () => readPreference(name), () => "");
}
