"use client";

import type { ExplorerText } from "@/lib/i18n";
import { MAX_STOPS, MIN_STOPS, findPalette, isOwnPalette, ownPaletteId } from "@/lib/palettes";
import { readPreference, savePreference } from "@/lib/preferences";
import styles from "@/components/explorer/Explorer.module.css";

/** Five colours spread over another set, to start mixing from. */
export function startingColours(paletteId: string): [stops: string[], inside: string] {
  const { stops, inside } = findPalette(paletteId);
  const count = Math.min(5, stops.length);
  return [Array.from({ length: count }, (_, i) => stops[Math.floor((i * stops.length) / count)]), inside];
}

function hslToHex(hue: number, saturation: number, light: number): string {
  const part = (n: number) => {
    const k = (n + hue / 30) % 12;
    const value = light - saturation * Math.min(light, 1 - light) * Math.max(-1, Math.min(k - 3, 9 - k, 1));
    return Math.round(value * 255).toString(16).padStart(2, "0");
  };
  return `#${part(0)}${part(8)}${part(4)}`;
}

/** Neighbouring hues that go from dark to light and back, as the built-in sets do. */
function randomColours(): [stops: string[], inside: string] {
  const hue = Math.random() * 360;
  const turn = (Math.random() < 0.5 ? -1 : 1) * (15 + Math.random() * 45);
  const lights = [0.18, 0.38, 0.62, 0.86, 0.5];
  return [
    lights.map((light, i) => hslToHex((hue + turn * i + 720) % 360, 0.45 + Math.random() * 0.45, light)),
    hslToHex((hue + 180) % 360, 0.5, Math.random() < 0.7 ? 0.05 : 0.8),
  ];
}

export function OwnColours({ text, paletteId, onChange }: { text: ExplorerText; paletteId: string; onChange: (paletteId: string) => void }) {
  const { stops, inside } = findPalette(paletteId);
  const change = (next: readonly string[], land: string) => {
    const id = ownPaletteId(next, land);
    savePreference("own", id);
    // The rest of the site follows, if it wears these colours.
    if (isOwnPalette(readPreference("colours"))) savePreference("colours", id);
    onChange(id);
  };
  return (
    <div className={styles.own}>
      <span id="own-colours">{text.ownColours}</span>
      <div role="group" aria-labelledby="own-colours">
        {stops.map((stop, i) => (
          <input key={i} type="color" value={stop} aria-label={text.ownColour.replace("{number}", String(i + 1))}
            onChange={(event) => change(stops.map((old, j) => (i === j ? event.target.value : old)), inside)} />
        ))}
      </div>
      <label>
        <input type="color" value={inside} onChange={(event) => change(stops, event.target.value)} />
        <span>{text.ownLand}</span>
      </label>
      <div className={styles.buttons}>
        <button type="button" disabled={stops.length >= MAX_STOPS} onClick={() => change([...stops, stops[0]], inside)}>{text.ownAdd}</button>
        <button type="button" disabled={stops.length <= MIN_STOPS} onClick={() => change(stops.slice(0, -1), inside)}>{text.ownRemove}</button>
      </div>
      <button type="button" className={styles.wide} onClick={() => change(...randomColours())}>{text.ownMix}</button>
      <p className={styles.note}>{text.ownNote}</p>
    </div>
  );
}
