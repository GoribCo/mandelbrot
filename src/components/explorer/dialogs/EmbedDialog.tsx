"use client";

import { useEffect, useRef, useState } from "react";
import type { ExplorerText } from "@/lib/i18n";
import type { Lang } from "@/lib/i18n/languages";
import { embedCode } from "@/lib/embed";
import type { ViewState } from "@/lib/view";
import { fractalText } from "../names";
import styles from "@/components/explorer/Explorer.module.css";

const HEIGHTS = { small: 320, medium: 450, large: 640 } as const;
type HeightId = keyof typeof HEIGHTS;

/** Gives the code that shows the view, live, on another website. */
export function EmbedDialog({ text, lang, view, onClose }: { text: ExplorerText; lang: Lang; view: ViewState; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const field = useRef<HTMLTextAreaElement>(null);
  const [height, setHeight] = useState<HeightId>("medium");
  const [copied, setCopied] = useState(false);
  const name = fractalText(text, view.kind).full;
  const code = embedCode(view, { lang, name, height: HEIGHTS[height] });

  useEffect(() => dialog.current?.showModal(), []);

  async function copy() {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
    } catch {
      field.current?.select(); // Ready to copy by hand.
    }
  }

  return (
    <dialog ref={dialog} className={styles.dialog} aria-labelledby="embed-title" onClose={onClose}
      onPointerDown={(event) => {
        if (event.target === event.currentTarget) event.currentTarget.close();
      }}>
      <div>
        <h2 id="embed-title">{text.embedTitle}</h2>
        <p>{text.embedNote}</p>
        <label className={styles.field}>
          <span>{text.embedHeight}</span>
          <select value={height} onChange={(event) => {
            setCopied(false);
            setHeight(event.target.value as HeightId);
          }}>
            {(Object.keys(HEIGHTS) as HeightId[]).map((id) => <option key={id} value={id}>{text.embedHeights[id]}</option>)}
          </select>
        </label>
        <label className={styles.field}>
          <span>{text.embedCode}</span>
          <textarea ref={field} className={styles.code} readOnly rows={7} spellCheck={false} dir="ltr" value={code} onFocus={(event) => event.target.select()} />
        </label>
        <div className={styles.actions}>
          <button type="button" className={styles.main} onClick={copy} aria-live="polite">{copied ? text.embedCopied : text.embedCopy}</button>
          <button type="button" onClick={() => dialog.current?.close()}>{text.close}</button>
        </div>
      </div>
    </dialog>
  );
}
