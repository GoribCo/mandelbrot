"use client";

import { useEffect, useState, type RefObject } from "react";

/** The button to leave fades after this long without a move. */
const QUIET_MS = 2500;

/** Full screen for a part of the page. `quiet` is true while nothing happens there. */
export function useFullScreen(frameRef: RefObject<HTMLElement | null>) {
  const [full, setFull] = useState(false);
  const [quiet, setQuiet] = useState(false);

  useEffect(() => {
    if (!full) return;
    let timer = setTimeout(() => setQuiet(true), QUIET_MS);
    const wake = () => {
      clearTimeout(timer);
      setQuiet(false);
      timer = setTimeout(() => setQuiet(true), QUIET_MS);
    };
    // The browser leaves full screen by itself on Escape.
    const onChange = () => {
      if (!document.fullscreenElement) setFull(false);
    };
    const onKey = (event: KeyboardEvent) => {
      wake();
      if (event.key === "Escape") setFull(false);
    };
    window.addEventListener("pointermove", wake);
    window.addEventListener("pointerdown", wake);
    window.addEventListener("keydown", onKey);
    document.addEventListener("fullscreenchange", onChange);
    return () => {
      clearTimeout(timer);
      setQuiet(false);
      window.removeEventListener("pointermove", wake);
      window.removeEventListener("pointerdown", wake);
      window.removeEventListener("keydown", onKey);
      document.removeEventListener("fullscreenchange", onChange);
    };
  }, [full]);

  async function enter() {
    setFull(true);
    try {
      await frameRef.current?.requestFullscreen({ navigationUI: "hide" });
    } catch {
      // Not on iPhones. The part still covers the page.
    }
  }

  function leave() {
    setFull(false);
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
  }

  return { full, quiet, enter, leave };
}
