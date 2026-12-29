"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { SITE_NAME } from "@/config/site";
import type { ExplorerText } from "@/i18n";
import type { Framing, Size } from "@/lib/framing";
import { isLarge } from "@/lib/pictureSize";
import { FrameEditor } from "./FrameEditor";
import { makePicture } from "./makePicture";
import { angleName } from "./paintPicture";
import styles from "./Explorer.module.css";

/** Time left is only worth telling after this long. */
const GUESS_MS = 3000;

type State =
  | { step: "choosing"; failed?: boolean }
  | { step: "making"; share: number; minutes: number | null }
  | { step: "done"; url: string; file: File };

/** Copies the finished part of a picture to the canvas on the page. */
function show(picture: HTMLCanvasElement, canvas: HTMLCanvasElement | null, share: number) {
  if (!canvas) return;
  if (canvas.width !== picture.width || canvas.height !== picture.height) {
    canvas.width = picture.width;
    canvas.height = picture.height;
  }
  const rows = Math.max(1, Math.floor(picture.height * share));
  canvas.getContext("2d")?.drawImage(picture, 0, 0, picture.width, rows, 0, 0, picture.width, rows);
}

function download(url: string, name: string) {
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  link.click();
}

/** The part of the picture window that shows the frame, draws the picture in full size and saves it. */
export function PictureMaker({ text, framing, shown, size, label, ready, onFraming, onWork, onClose, children }: {
  text: ExplorerText;
  framing: Framing;
  /** The size of the chart. */
  shown: Size;
  size: Size;
  label: boolean;
  /** False while a size is being entered that cannot be used. */
  ready: boolean;
  onFraming: (framing: Framing) => void;
  /** Told when there is something to lose, and when not. */
  onWork: (state: "none" | "making" | "done") => void;
  onClose: () => void;
  /** The choices. */
  children: ReactNode;
}) {
  const sample = useRef<HTMLCanvasElement>(null);
  const work = useRef<AbortController | null>(null);
  const [state, setState] = useState<State>({ step: "choosing" });
  // Another choice needs another picture. They cannot change while one is being drawn.
  const { width, height } = size;
  const [seen, setSeen] = useState({ framing, width, height, label });
  if (framing !== seen.framing || width !== seen.width || height !== seen.height || label !== seen.label) {
    setSeen({ framing, width, height, label });
    setState({ step: "choosing" });
  }
  const url = state.step === "done" ? state.url : null;

  useEffect(() => () => work.current?.abort(), []);
  useEffect(() => () => {
    if (url) URL.revokeObjectURL(url);
  }, [url]);

  async function make() {
    const abort = new AbortController();
    work.current = abort;
    setState({ step: "making", share: 0, minutes: null });
    onWork("making");
    const began = performance.now();
    // Phones would otherwise switch the screen off, and stop.
    const awake = await navigator.wakeLock?.request("screen").catch(() => null);
    try {
      const made = await makePicture({
        framing, size, shown, label: label ? SITE_NAME : null, signal: abort.signal,
        onProgress(share, preview) {
          if (preview) show(preview, sample.current, share);
          const passed = performance.now() - began;
          setState({ step: "making", share, minutes: passed > GUESS_MS ? (passed * (1 - share)) / share / 60000 : null });
        },
      });
      show(made.preview, sample.current, 1);
      const ending = made.file.type === "image/png" ? "png" : "jpg";
      const file = new File([made.file], `${framing.view.kind === "own" ? "formula" : framing.view.kind}-${width}x${height}${angleName(framing.angle)}.${ending}`, { type: made.file.type });
      const address = URL.createObjectURL(file);
      setState({ step: "done", url: address, file });
      onWork("done");
      download(address, file.name);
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
      <FrameEditor name={text.frameNote} framing={framing} size={size} shown={shown} label={label} locked={making} onFraming={onFraming}>
        {state.step !== "choosing" && <canvas ref={sample} />}
      </FrameEditor>
      {making ? (
        <label className={styles.making}>
          <span>
            {text.pictureDrawing}{" "}
            {state.minutes !== null && (state.minutes < 1 ? text.videoSoon : text.videoLeft.replace("{number}", String(Math.ceil(state.minutes))))}
          </span>
          <progress value={state.share} />
        </label>
      ) : children}
      {state.step === "choosing" && isLarge(size) && <p>{text.pictureLarge}</p>}
      {state.step === "choosing" && state.failed && <p role="alert">{text.pictureFailed}</p>}
      {state.step === "done" && <p role="status">{text.pictureDone}</p>}
      <div className={styles.actions}>
        {making && <button type="button" onClick={stop}>{text.videoStop}</button>}
        {state.step === "choosing" && <button type="button" className={styles.main} disabled={!ready} onClick={make}>{text.pictureSave}</button>}
        {state.step === "done" && (
          <a className={styles.main} href={state.url} download={state.file.name}>{text.pictureSave} ({(state.file.size / 1e6).toFixed(1)} MB)</a>
        )}
        {canShare && (
          <button type="button" onClick={() => navigator.share({ files: [state.file] }).catch(() => {})}>{text.pictureShare}</button>
        )}
        {!making && <button type="button" onClick={onClose}>{text.close}</button>}
      </div>
    </>
  );
}
