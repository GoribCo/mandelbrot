"use client";

import { useEffect, useState } from "react";
import type { ViewState } from "@/lib/view";
import { serialiseView } from "@/lib/viewLink";

const DELAY_MS = 250;

/** Keeps the address bar in step with the view. `onLink` hears of a link on this page that changed the address. */
export function useAddress(searchParams: URLSearchParams, view: ViewState, onLink: (query: URLSearchParams) => void): void {
  const query = searchParams.toString();
  const [seen, setSeen] = useState(query);
  const [written, setWritten] = useState(query);

  if (query !== seen) {
    setSeen(query);
    // Ignore the changes made below.
    if (query !== written) {
      setWritten(query);
      onLink(searchParams);
    }
  }

  useEffect(() => {
    const timer = setTimeout(() => {
      const next = serialiseView(view, true);
      setWritten(next);
      window.history.replaceState(null, "", `?${next}`);
    }, DELAY_MS);
    return () => clearTimeout(timer);
  }, [view]);
}
