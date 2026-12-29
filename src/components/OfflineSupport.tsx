"use client";

import { useEffect } from "react";
import { BASE_PATH } from "@/lib/config/site";

/** Saves the site for use offline. Off in development, where it would serve old code. */
export function OfflineSupport() {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production" || !("serviceWorker" in navigator)) return;
    const workers = navigator.serviceWorker;
    // On the first visit, some pictures load before the worker can save them. Ask for those again:
    // they come from the browser's own cache.
    const saveSeen = () => {
      for (const { name } of performance.getEntriesByType("resource")) {
        if (/\/_next\/static\/.+\.(webp|woff2)$/.test(name)) fetch(name).catch(() => {});
      }
    };
    if (!workers.controller) workers.addEventListener("controllerchange", saveSeen, { once: true });
    // The site works without it, so a refusal needs no message.
    workers.register(`${BASE_PATH}/sw.js`).catch(() => {});
    return () => workers.removeEventListener("controllerchange", saveSeen);
  }, []);
  return null;
}
