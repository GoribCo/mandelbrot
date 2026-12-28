"use client";

import { useEffect, useRef, useState } from "react";
import { SITE_NAME } from "@/config/site";
import type { ExplorerText } from "@/i18n";
import type { ViewState } from "@/lib/view";
import { paintPicture, withLabel } from "./paintPicture";
import styles from "./Explorer.module.css";

type SizeId = keyof ExplorerText["sizes"];
interface Size {
  width: number;
  height: number;
}

const SIZES: Record<Exclude<SizeId, "view">, Size> = {
  phone: { width: 1440, height: 3120 },
  desktop: { width: 3840, height: 2160 },
  square: { width: 2160, height: 2160 },
};

function sizeOf(id: SizeId, shown: Size): Size {
  if (id !== "view") return SIZES[id];
  const scale = 2400 / Math.max(shown.width, shown.height);
  return { width: Math.round(shown.width * scale), height: Math.round(shown.height * scale) };
}

/** Draws the view afresh as a picture to keep. What it shows is the finished file, so nothing is a surprise. */
export function PictureDialog({ text, view, shown, onClose }: { text: ExplorerText; view: ViewState; shown: Size; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [sizeId, setSizeId] = useState<SizeId>("view");
  const [label, setLabel] = useState(true);
  const [progress, setProgress] = useState(0);
  const [failed, setFailed] = useState(false);
  const [painted, setPainted] = useState<{ sizeId: SizeId; canvas: HTMLCanvasElement } | null>(null);
  const [file, setFile] = useState<{ file: File; url: string; canvas: HTMLCanvasElement; label: boolean } | null>(null);
  /** The chart can be resized behind the dialog. The picture keeps the size it started with. */
  const [first] = useState({ view, shown });

  useEffect(() => dialog.current?.showModal(), []);

  useEffect(() => {
    const abort = new AbortController();
    paintPicture(first.view, sizeOf(sizeId, first.shown), first.shown, setProgress, abort.signal).then(
      (canvas) => setPainted({ sizeId, canvas }),
      () => {
        if (!abort.signal.aborted) setFailed(true);
      },
    );
    return () => abort.abort();
  }, [first, sizeId]);

  useEffect(() => {
    if (!painted) return;
    const { canvas } = painted;
    let url = "";
    let current = true;
    (label ? withLabel(canvas, SITE_NAME) : canvas).toBlob((blob) => {
      if (!current) return;
      if (!blob) return setFailed(true);
      url = URL.createObjectURL(blob);
      const name = `${first.view.kind}-${canvas.width}x${canvas.height}.jpg`;
      setFile({ file: new File([blob], name, { type: "image/jpeg" }), url, canvas, label });
    }, "image/jpeg", 0.93);
    return () => {
      current = false;
      if (url) URL.revokeObjectURL(url);
    };
  }, [painted, label, first]);

  const ready = file && painted?.sizeId === sizeId && file.canvas === painted.canvas && file.label === label ? file : null;
  const canShare = ready && typeof navigator.canShare === "function" && navigator.canShare({ files: [ready.file] });
  const { width, height } = sizeOf(sizeId, first.shown);

  return (
    <dialog ref={dialog} className={styles.dialog} aria-labelledby="picture-title" onClose={onClose}
      onClick={(event) => {
        if (event.target === event.currentTarget) event.currentTarget.close();
      }}>
      <div>
        <h2 id="picture-title">{text.picture}</h2>
        <div className={styles.picture} style={{ aspectRatio: `${width} / ${height}` }}>
          {/* eslint-disable-next-line @next/next/no-img-element -- made in the browser, so there is no file to optimise */}
          {ready && <img src={ready.url} alt="" />}
          {!ready && !failed && <label>{text.pictureDrawing}<progress value={progress} /></label>}
          {failed && <p role="alert">{text.pictureFailed}</p>}
        </div>
        <label className={styles.field}>
          <span>{text.pictureSize}<output>{width} × {height}</output></span>
          <select value={sizeId} onChange={(event) => {
            setProgress(0);
            setFailed(false);
            setSizeId(event.target.value as SizeId);
          }}>
            {(Object.keys(text.sizes) as SizeId[]).map((id) => <option key={id} value={id}>{text.sizes[id]}</option>)}
          </select>
        </label>
        <label className={styles.check}>
          <input type="checkbox" checked={label} onChange={(event) => setLabel(event.target.checked)} />
          <span>{text.pictureLabel}</span>
        </label>
        <div className={styles.actions}>
          {ready
            ? <a className={styles.main} href={ready.url} download={ready.file.name}>{text.pictureSave}</a>
            : <button type="button" disabled>{text.pictureSave}</button>}
          {canShare && (
            <button type="button" onClick={() => navigator.share({ files: [ready.file] }).catch(() => {})}>{text.pictureShare}</button>
          )}
          <button type="button" onClick={() => dialog.current?.close()}>{text.close}</button>
        </div>
      </div>
    </dialog>
  );
}
