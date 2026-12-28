"use client";

import { useEffect } from "react";
import { BASE_PATH } from "@/config/site";

/** Keeps visited pages for reading offline. Off in development, where it would serve old code. */
export function OfflineSupport() {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production" || !("serviceWorker" in navigator)) return;
    // The site works without it, so a refusal needs no message.
    navigator.serviceWorker.register(`${BASE_PATH}/sw.js`).catch(() => {});
  }, []);
  return null;
}
