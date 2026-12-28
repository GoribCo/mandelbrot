"use client";

import { useEffect, useState, type ReactNode } from "react";
import { SITE_NAME } from "@/config/site";
import type { ExplorerText } from "@/i18n";
import type { Framing, Size } from "@/lib/framing";
import { FrameEditor } from "./FrameEditor";
import { angleName, paintPicture, withLabel } from "./paintPicture";
import styles from "./Explorer.module.css";

/** The full picture is drawn once nothing has changed for this long. */
const PAUSE_MS = 500;

/** The part of the picture window that draws pictures of up to the size of a screen. The one shown is the finished file. */
export function PhotoMaker({ text, framing, shown, size: { width, height }, label, onFraming, onClose, children }: {
  text: ExplorerText;
  framing: Framing;
  shown: Size;
  size: Size;
  label: boolean;
  onFraming: (framing: Framing) => void;
  onClose: () => void;
  /** The choices. */
  children: ReactNode;
}) {
  const [progress, setProgress] = useState(0);
  const [failed, setFailed] = useState<Framing | null>(null);
  const [painted, setPainted] = useState<{ framing: Framing; canvas: HTMLCanvasElement } | null>(null);
  const [file, setFile] = useState<{ file: File; url: string; canvas: HTMLCanvasElement; label: boolean } | null>(null);

  useEffect(() => {
    const abort = new AbortController();
    const wait = setTimeout(() => {
      setFailed(null);
      paintPicture(framing, { width, height }, shown, setProgress, abort.signal).then(
        (canvas) => {
          if (!abort.signal.aborted) setPainted({ framing, canvas });
        },
        () => {
          if (!abort.signal.aborted) setFailed(framing);
        },
      );
    }, PAUSE_MS);
    return () => {
      setProgress(0);
      clearTimeout(wait);
      abort.abort();
    };
  }, [framing, width, height, shown]);

  useEffect(() => {
    if (!painted) return;
    const { canvas, framing: { view, angle } } = painted;
    let url = "";
    let current = true;
    (label ? withLabel(canvas, SITE_NAME) : canvas).toBlob((blob) => {
      if (!current) return;
      if (!blob) return setFailed(painted.framing);
      url = URL.createObjectURL(blob);
      const name = `${view.kind}-${canvas.width}x${canvas.height}${angleName(angle)}.jpg`;
      setFile({ file: new File([blob], name, { type: "image/jpeg" }), url, canvas, label });
    }, "image/jpeg", 0.93);
    return () => {
      current = false;
      if (url) URL.revokeObjectURL(url);
    };
  }, [painted, label]);

  const ready = file && painted?.framing === framing && painted.canvas.width === width && painted.canvas.height === height &&
    file.canvas === painted.canvas && file.label === label ? file : null;
  const canShare = ready && typeof navigator.canShare === "function" && navigator.canShare({ files: [ready.file] });

  return (
    <>
      <FrameEditor name={text.frameNote} framing={framing} size={{ width, height }} shown={shown} label={label} onFraming={onFraming}>
        {/* eslint-disable-next-line @next/next/no-img-element -- made in the browser, so there is no file to optimise */}
        {ready && <img src={ready.url} alt="" draggable={false} />}
      </FrameEditor>
      {children}
      {failed === framing && <p role="alert">{text.pictureFailed}</p>}
      <div className={styles.actions}>
        {ready
          ? <a className={styles.main} href={ready.url} download={ready.file.name}>{text.pictureSave}</a>
          : <button type="button" disabled>{failed === framing ? text.pictureSave : `${text.pictureDrawing} ${Math.floor(progress * 100)}%`}</button>}
        {canShare && (
          <button type="button" onClick={() => navigator.share({ files: [ready.file] }).catch(() => {})}>{text.pictureShare}</button>
        )}
        <button type="button" onClick={onClose}>{text.close}</button>
      </div>
    </>
  );
}
