"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { SITE_NAME } from "@/config/site";
import type { ExplorerText } from "@/i18n";
import type { ViewState } from "@/lib/view";
import { makePoster } from "./makePoster";
import styles from "./Explorer.module.css";

interface Size {
  width: number;
  height: number;
}

/** Time left is only worth telling after this long. */
const GUESS_MS = 3000;

type State =
  | { step: "choosing"; failed?: boolean }
  | { step: "making"; share: number; minutes: number | null }
  | { step: "done"; url: string; file: File };

/** The part of the picture window that draws posters. */
export function PosterMaker({ text, view, shown, size, label, onWork, onClose, children }: {
  text: ExplorerText;
  view: ViewState;
  shown: Size;
  size: Size;
  label: boolean;
  /** Told when there is something to lose, and when not. */
  onWork: (state: "none" | "making" | "done") => void;
  onClose: () => void;
  /** The choices. */
  children: ReactNode;
}) {
  const sample = useRef<HTMLCanvasElement>(null);
  const work = useRef<AbortController | null>(null);
  const [state, setState] = useState<State>({ step: "choosing" });
  // Another choice needs another poster. They cannot change while one is being drawn.
  const choice = `${size.width} ${size.height} ${label}`;
  const [seen, setSeen] = useState(choice);
  if (choice !== seen) {
    setSeen(choice);
    setState({ step: "choosing" });
  }
  const url = state.step === "done" ? state.url : null;

  useEffect(() => () => work.current?.abort(), []);
  useEffect(() => () => {
    if (url) URL.revokeObjectURL(url);
  }, [url]);

  function show(preview: HTMLCanvasElement) {
    const canvas = sample.current;
    if (!canvas) return;
    if (canvas.width !== preview.width) {
      canvas.width = preview.width;
      canvas.height = preview.height;
    }
    canvas.getContext("2d")?.drawImage(preview, 0, 0);
  }

  async function make() {
    const abort = new AbortController();
    work.current = abort;
    setState({ step: "making", share: 0, minutes: null });
    onWork("making");
    const began = performance.now();
    // Phones would otherwise switch the screen off, and stop.
    const awake = await navigator.wakeLock?.request("screen").catch(() => null);
    try {
      const { file, preview } = await makePoster({
        view, size, shown, label: label ? SITE_NAME : null, signal: abort.signal,
        onProgress(share, picture) {
          show(picture);
          const passed = performance.now() - began;
          setState({ step: "making", share, minutes: passed > GUESS_MS ? (passed * (1 - share)) / share / 60000 : null });
        },
      });
      show(preview);
      const name = `${view.kind}-poster-${size.width}x${size.height}.png`;
      setState({ step: "done", url: URL.createObjectURL(file), file: new File([file], name, { type: "image/png" }) });
      onWork("done");
    } catch {
      if (abort.signal.aborted) return;
      setState({ step: "choosing", failed: true });
      onWork("none");
    } finally {
      await awake?.release().catch(() => {});
    }
  }

  function stop() {
    work.current?.abort();
    setState({ step: "choosing" });
    onWork("none");
  }

  const making = state.step === "making";
  const canShare = state.step === "done" && typeof navigator.canShare === "function" && navigator.canShare({ files: [state.file] });

  return (
    <>
      {state.step === "choosing" ? (
        <>
          <p>{text.posterNote}</p>
          {state.failed && <p role="alert">{text.pictureFailed}</p>}
        </>
      ) : (
        <div className={styles.picture} style={{ aspectRatio: `${size.width} / ${size.height}` }}>
          <canvas ref={sample} />
        </div>
      )}
      {making ? (
        <label className={styles.making}>
          <span>
            {text.pictureDrawing}{" "}
            {state.minutes !== null && (state.minutes < 1 ? text.videoSoon : text.videoLeft.replace("{number}", String(Math.ceil(state.minutes))))}
          </span>
          <progress value={state.share} />
        </label>
      ) : children}
      <div className={styles.actions}>
        {making && <button type="button" onClick={stop}>{text.videoStop}</button>}
        {state.step === "choosing" && <button type="button" className={styles.main} onClick={make}>{text.posterMake}</button>}
        {state.step === "done" && (
          <a className={styles.main} href={state.url} download={state.file.name}>{text.pictureSave} ({Math.ceil(state.file.size / 1e6)} MB)</a>
        )}
        {canShare && (
          <button type="button" onClick={() => navigator.share({ files: [state.file] }).catch(() => {})}>{text.pictureShare}</button>
        )}
        {!making && <button type="button" onClick={onClose}>{text.close}</button>}
      </div>
    </>
  );
}
