import { PALETTES, isOwnPalette, ownPaletteId, stillPaletteId } from "@/lib/palettes";
import { readPreference } from "@/lib/preferences";
import type { ColourFlow } from "../hooks/useColourFlow";
import { OwnColours, startingColours } from "./OwnColours";
import type { PanelProps } from "./types";
import styles from "@/components/explorer/Explorer.module.css";

/** Colours, light and shade, and moving colours. */
export function ColoursPanel({ text, view, flow, onChange, actions }: PanelProps & { flow: ColourFlow }) {
  const paletteId = stillPaletteId(view.paletteId);
  const own = isOwnPalette(paletteId);
  const setColours = (id: string) => onChange((current) => ({ ...current, paletteId: id }));

  return (
    <>
      <fieldset className={styles.palettes}>
        <legend>{text.colours}</legend>
        {PALETTES.map(({ id, stops, inside }) => (
          <label key={id}>
            <input type="radio" name="palette" value={id} checked={paletteId === id}
              onChange={() => setColours(id)} />
            <span
              className={styles.swatch}
              style={{ background: `linear-gradient(90deg, ${stops.join(", ")} 78%, ${inside} 78%)` }}
            />
            <span>{text.palettes[id]}</span>
          </label>
        ))}
        <label>
          <input type="radio" name="palette" checked={own}
            onChange={() => {
              const saved = readPreference("own");
              setColours(isOwnPalette(saved) ? saved : ownPaletteId(...startingColours(paletteId)));
            }} />
          <span className={`${styles.swatch} ${styles.mixed}`} />
          <span>{text.palettes.own}</span>
        </label>
        {own && <OwnColours text={text} paletteId={paletteId} onChange={setColours} />}
      </fieldset>
      <label className={styles.check}>
        <input type="checkbox" checked={view.relief}
          onChange={(event) => {
            const relief = event.target.checked;
            onChange((current) => ({ ...current, relief }));
          }} />
        <b>{text.relief}</b>
      </label>
      <div className={styles.iterations}>
        <label className={styles.check}>
          <input type="checkbox" checked={flow !== "off"} onChange={(event) => actions.setFlow(event.target.checked ? "moving" : "off")} />
          <b>{text.flow}</b>
        </label>
        {flow !== "off" && <p className={styles.note}>{text.flowNote}</p>}
      </div>
    </>
  );
}
