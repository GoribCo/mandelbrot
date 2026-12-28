"use client";

import { useState, useSyncExternalStore } from "react";
import { dayNumber, placeForDay } from "@/lib/dailyPlace";
import { RecolouredImage, SpotLink } from "./Recoloured";
import styles from "./DailyPlace.module.css";

export interface DailyChoice {
  /** File name of the picture, without the ending. */
  picture: string;
  src: string;
  paletteId: string;
  name: string;
  note: string;
  fractal: string;
  href: string;
}

const today = () => dayNumber(new Date());

/** An installed app can stay open overnight. */
function onReturn(listener: () => void): () => void {
  document.addEventListener("visibilitychange", listener);
  return () => document.removeEventListener("visibilitychange", listener);
}

/** One place a day, the same for everybody. It is chosen in the browser, as the site is built only once. */
export function DailyPlace({ choices, numbers, text }: {
  choices: readonly DailyChoice[];
  /** The locale to write dates in. */
  numbers: string;
  text: { title: string; open: string; share: string; copy: string; copied: string; alt: string; message: string };
}) {
  const day = useSyncExternalStore(onReturn, today, () => null);
  const [copied, setCopied] = useState(false);
  const choice = day === null ? null : choices[placeForDay(day, choices.length)];
  const words = (template: string) => template.replace("{place}", choice!.name).replace("{name}", choice!.fractal);

  async function share(event: React.MouseEvent<HTMLButtonElement>) {
    // The link beside it has the base path and the chosen colours.
    const url = event.currentTarget.parentElement!.querySelector("a")!.href;
    try {
      if (navigator.share) await navigator.share({ title: choice!.name, text: words(text.message), url });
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
    <section className={styles.daily} aria-labelledby="daily">
      <div className={styles.view}>
        {choice && <RecolouredImage key={choice.picture} name={choice.picture} src={choice.src} own={choice.paletteId} width={800} height={600} alt={words(text.alt)} />}
      </div>
      <div className={styles.words}>
        <h2 id="daily">{text.title}</h2>
        {choice && (
          <>
            <p className={styles.date}>{new Date().toLocaleDateString(numbers, { day: "numeric", month: "long", year: "numeric" })}</p>
            <h3>{choice.name}</h3>
            <p>{choice.fractal}</p>
            <p>{choice.note}</p>
            <div className={styles.actions}>
              <SpotLink href={choice.href} className="button">{text.open}</SpotLink>
              <button type="button" onClick={share} aria-live="polite">
                {copied ? text.copied : "share" in navigator ? text.share : text.copy}
              </button>
            </div>
          </>
        )}
      </div>
    </section>
  );
}
