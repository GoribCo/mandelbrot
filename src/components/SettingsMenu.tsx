"use client";

import { usePathname } from "next/navigation";
import { useEffect, type ReactNode } from "react";
import { BASE_PATH } from "@/lib/config/site";
import { LANGUAGES, languageInfo, localPath, splitPath, type Lang } from "@/lib/i18n/languages";
import type { Ui } from "@/lib/i18n/types";
import { DEFAULT_PALETTE, PALETTES, findPalette, isOwnPalette } from "@/lib/palettes";
import { colourBrowser, readPreference, savePreference, usePreference, type Preference } from "@/lib/preferences";
import styles from "./SettingsMenu.module.css";

type Text = Ui["settings"];

/** Opens the menu. There are two of these, as a phone on its side has no header. */
export function SettingsButton({ lang, label, className = "" }: { lang: Lang; label: string; className?: string }) {
  const { name, short } = languageInfo(lang);
  return (
    <button type="button" popoverTarget="site-settings" aria-label={`${label}: ${name}`} title={label} className={`${styles.button} ${className}`}>
      <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h9M19 7h1M4 17h1M11 17h9" /><circle cx="16" cy="7" r="2.7" /><circle cx="8" cy="17" r="2.7" /></svg>
      <span className={styles.name}>{name}</span>
      <span className={styles.short}>{short}</span>
    </button>
  );
}

export function SettingsMenu({ lang, text, palettes }: { lang: Lang; text: Text; palettes: Ui["palettes"] }) {
  const { path } = splitPath(usePathname());
  /** Mixed in the explorer. */
  const own = usePreference("own");
  useEffect(() => colourBrowser(readPreference("theme")), [path]);

  return (
    <div id="site-settings" popover="auto" role="dialog" aria-label={text.title} className={styles.menu}>
      <nav aria-label={text.language}>
        <p className={styles.label}>{text.language}</p>
        <ul className={styles.languages}>
          {LANGUAGES.map(({ code, name }) => (
            <li key={code}>
              {/* A plain link, because each language is a page of its own with its own <html>. */}
              <a
                href={`${BASE_PATH}${localPath(code, path)}`}
                lang={code}
                hrefLang={code}
                aria-current={code === lang ? "true" : undefined}
                onClick={(event) => {
                  savePreference("lang", code);
                  // Keeps the explorer's spot, which can change without this component knowing.
                  const { search, hash } = window.location;
                  event.currentTarget.href = `${BASE_PATH}${localPath(code, path)}${search}${hash}`;
                }}
              >
                {name}
              </a>
            </li>
          ))}
        </ul>
      </nav>
      <Choices name="theme" label={text.theme} options={[["", text.device], ["light", text.light], ["dark", text.dark]]} />
      <Choices name="size" label={text.size} options={[["small", text.small], ["", text.normal], ["large", text.large]]} />
      <Choices
        name="colours"
        label={text.colours}
        className={styles.colours}
        options={[...PALETTES, ...(isOwnPalette(own) ? [findPalette(own)] : [])].map(({ id, stops, inside }) => [
          id === DEFAULT_PALETTE.id ? "" : id,
          <>
            <i key="swatch" style={{ background: `linear-gradient(90deg, ${stops.join(", ")} 78%, ${inside} 78%)` }} />
            {palettes[isOwnPalette(id) ? "own" : id]}
          </>,
        ])}
      />
    </div>
  );
}

function Choices({ name, label, options, className = "" }: {
  name: Preference;
  label: string;
  options: readonly (readonly [value: string, label: ReactNode])[];
  className?: string;
}) {
  const chosen = usePreference(name);
  return (
    <fieldset className={`${styles.choices} ${className}`}>
      <legend className={styles.label}>{label}</legend>
      {options.map(([value, content]) => (
        <label key={value}>
          <input type="radio" name={`site-${name}`} checked={chosen === value} onChange={() => savePreference(name, value)} />
          <span>{content}</span>
        </label>
      ))}
    </fieldset>
  );
}
