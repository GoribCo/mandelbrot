"use client";

import { useSyncExternalStore } from "react";
import type { Ui } from "@/lib/i18n/types";
import styles from "./InstallButton.module.css";

/** Chrome, Edge and Android browsers send this when the site can be installed. */
interface InstallEvent extends Event {
  prompt(): Promise<unknown>;
}

let offer: InstallEvent | null = null;
const listeners = new Set<() => void>();
function setOffer(next: InstallEvent | null) {
  offer = next;
  listeners.forEach((listener) => listener());
}
// The event can arrive before React is ready, so listen as soon as this file loads.
if (typeof window !== "undefined") {
  window.addEventListener("beforeinstallprompt", (event) => {
    event.preventDefault();
    setOffer(event as InstallEvent);
  });
  window.addEventListener("appinstalled", () => setOffer(null));
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => void listeners.delete(listener);
}

/** How this browser installs sites: by a prompt, by hand from the Share menu, or not at all. */
function readWay(): "prompt" | "share" | null {
  if (offer) return "prompt";
  const installed = window.matchMedia("(display-mode: standalone)").matches || "standalone" in navigator && navigator.standalone === true;
  // iPads say they are Macs, but no Mac has a touch screen.
  const apple = /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
  return apple && !installed ? "share" : null;
}

export function InstallButton({ text }: { text: Ui["install"] }) {
  const way = useSyncExternalStore(subscribe, readWay, () => null);
  if (way === "prompt") {
    return (
      <button
        type="button"
        className={styles.button}
        onClick={() => {
          // A prompt works only once. The browser sends a new event if it can be offered again.
          void offer?.prompt();
          setOffer(null);
        }}
      >
        {text.button}
      </button>
    );
  }
  if (way === "share") {
    return (
      <>
        <button type="button" className={styles.button} popoverTarget="install-help">{text.button}</button>
        <div id="install-help" popover="auto" role="dialog" aria-label={text.button} className={styles.help}>
          <ol>
            <li>
              {text.before}{" "}
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 15V3.500M8 7l4-4 4 4M8 10.500H5.500V21h13V10.500H16" /></svg>
              {" "}{text.after}
            </li>
            <li>{text.add}</li>
          </ol>
          <p>{text.result}</p>
        </div>
      </>
    );
  }
  return null;
}
