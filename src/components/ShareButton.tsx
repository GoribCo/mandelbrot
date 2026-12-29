"use client";

import { useState, useSyncExternalStore } from "react";
import { BASE_PATH } from "@/lib/config/site";
import styles from "./ShareButton.module.css";

export interface ShareWords {
  share: string;
  copy: string;
  copied: string;
}

const never = () => () => {};

/** Opens the device's share menu, or copies the link where there is none. */
export function ShareButton({ path, title, text, words }: {
  /** The page to share, with its language. */
  path: string;
  title: string;
  text: string;
  words: ShareWords;
}) {
  const hasMenu = useSyncExternalStore(never, () => "share" in navigator, () => false);
  const [copied, setCopied] = useState(false);

  async function share() {
    const url = new URL(BASE_PATH + path, location.origin).href;
    try {
      if (hasMenu) await navigator.share({ title, text, url });
      else {
        await navigator.clipboard.writeText(url);
        setCopied(true);
        setTimeout(() => setCopied(false), 2500);
      }
    } catch {
      // Closed without sharing.
    }
  }

  return (
    <button type="button" className={styles.share} onClick={share} aria-live="polite">
      {copied ? words.copied : hasMenu ? words.share : words.copy}
    </button>
  );
}
