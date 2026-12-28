"use client";

import { useSyncExternalStore } from "react";
import { dayNumber, placeForDay } from "@/lib/dailyPlace";
import { RecolouredImage, SpotLink } from "./Recoloured";
import { ShareButton, type ShareWords } from "./ShareButton";
import styles from "./DailyPlace.module.css";

export interface DailyChoice {
  /** File name of the picture, without the ending. */
  picture: string;
  src: string;
  paletteId: string;
  name: string;
  note: string;
  fractal: string;
  /** Its spot in the explorer. */
  href: string;
  /** Its own page, whose link shows its picture. */
  page: string;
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
  text: ShareWords & { title: string; open: string; alt: string; message: string };
}) {
  const day = useSyncExternalStore(onReturn, today, () => null);
  const choice = day === null ? null : choices[placeForDay(day, choices.length)];
  const words = (template: string) => template.replace("{place}", choice!.name).replace("{name}", choice!.fractal);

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
              <ShareButton path={choice.page} title={choice.name} text={words(text.message)} words={text} />
            </div>
          </>
        )}
      </div>
    </section>
  );
}
