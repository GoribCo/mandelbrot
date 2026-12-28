"use client";

import { useSyncExternalStore, type ReactNode } from "react";

const never = () => () => {};

/**
 * Shows `fallback` in the page's HTML, and `children` once the page runs in a browser. For parts
 * that depend on the browser from the start, such as its storage or its share menu.
 */
export function BrowserOnly({ fallback, children }: { fallback: ReactNode; children: ReactNode }) {
  return useSyncExternalStore(never, () => true, () => false) ? children : fallback;
}
