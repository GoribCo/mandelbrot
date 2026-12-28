"use client";

import { useEffect, useRef, useState } from "react";
import { SITE_NAME } from "@/config/site";
import type { ExplorerText } from "@/i18n";
import { canWritePng } from "@/lib/png";
import type { ViewState } from "@/lib/view";
import { paintPicture, withLabel } from "./paintPicture";
import { PosterMaker } from "./PosterMaker";
import styles from "./Explorer.module.css";

type SizeId = keyof ExplorerText["sizes"];
interface Size {
  width: number;
  height: number;
}

/** Upright, at 300 dots an inch. */
const POSTERS: Partial<Record<SizeId, Size>> = {
  a3: { width: 3508, height: 4961 },
  a2: { width: 4961, height: 7016 },
};

const SIZES: Record<Exclude<SizeId, "view" | "a3" | "a2">, Size> = {
  phone: { width: 1440, height: 3120 },
  desktop: { width: 3840, height: 2160 },
  square: { width: 2160, height: 2160 },
};

function sizeOf(id: SizeId, shown: Size, sideways: boolean, turns: number): Size {
  const poster = POSTERS[id];
  if (poster) return sideways ? { width: poster.height, height: poster.width } : poster;
  if (id in SIZES) return SIZES[id as keyof typeof SIZES];
  const scale = 2400 / Math.max(shown.width, shown.height);
  const [width, height] = [Math.round(shown.width * scale), Math.round(shown.height * scale)];
  return turns % 2 ? { width: height, height: width } : { width, height };
}

/** Draws the view afresh as a picture to keep. What it shows is the finished file, so nothing is a surprise. */
export function PictureDialog({ text, view, shown, onClose }: { text: ExplorerText; view: ViewState; shown: Size; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const sizes = useRef<HTMLSelectElement>(null);
  const [sizeId, setSizeId] = useState<SizeId>("view");
  const [label, setLabel] = useState(true);
  const [progress, setProgress] = useState(0);
  const [failed, setFailed] = useState(false);
  const [painted, setPainted] = useState<{ sizeId: SizeId; turns: number; canvas: HTMLCanvasElement } | null>(null);
  const [file, setFile] = useState<{ file: File; url: string; canvas: HTMLCanvasElement; label: boolean } | null>(null);
  const [sideways, setSideways] = useState(shown.width > shown.height);
  /** Quarter turns clockwise. */
  const [turns, setTurns] = useState(0);
  /** What closing by accident would lose. */
  const [work, setWork] = useState<"none" | "making" | "done">("none");
  /** The chart can be resized behind the dialog. The picture keeps the size it started with. */
  const [first] = useState({ view, shown });

  useEffect(() => dialog.current?.showModal(), []);

  const isPoster = sizeId in POSTERS;
  useEffect(() => {
    if (isPoster) return;
    const abort = new AbortController();
    paintPicture(first.view, sizeOf(sizeId, first.shown, false, turns), first.shown, setProgress, abort.signal, turns).then(
      (canvas) => setPainted({ sizeId, turns, canvas }),
      () => {
        if (!abort.signal.aborted) setFailed(true);
      },
    );
    return () => abort.abort();
  }, [first, sizeId, turns, isPoster]);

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

  const ready = file && painted?.sizeId === sizeId && painted.turns === turns && file.canvas === painted.canvas && file.label === label ? file : null;
  const canShare = ready && typeof navigator.canShare === "function" && navigator.canShare({ files: [ready.file] });
  const size = sizeOf(sizeId, first.shown, sideways, turns);
  const { width, height } = size;

  const choices = (
    <>
      <div className={styles.actions}>
        <button type="button" onClick={() => {
          setProgress(0);
          setFailed(false);
          setWork("none");
          setTurns((turns + 1) % 4);
          // The paper turns with the picture.
          setSideways(!sideways);
        }}>{text.pictureTurn}</button>
      </div>
      <label className={styles.field}>
        <span>{text.pictureSize}<output>{width} × {height}</output></span>
        <select ref={sizes} value={sizeId} onChange={(event) => {
          setProgress(0);
          setFailed(false);
          setWork("none");
          setSizeId(event.target.value as SizeId);
          // Posters have a layout of their own, so this list is made anew, and would lose the focus.
          requestAnimationFrame(() => sizes.current?.focus());
        }}>
          {(Object.keys(text.sizes) as SizeId[]).filter((id) => !(id in POSTERS) || canWritePng()).map((id) => <option key={id} value={id}>{text.sizes[id]}</option>)}
        </select>
      </label>
      {isPoster && (
        <label className={styles.field}>
          <span>{text.posterTurn}</span>
          <select value={sideways ? "sideways" : "upright"} onChange={(event) => {
            setWork("none");
            setSideways(event.target.value === "sideways");
          }}>
            <option value="upright">{text.posterUpright}</option>
            <option value="sideways">{text.posterSideways}</option>
          </select>
        </label>
      )}
      <label className={styles.check}>
        <input type="checkbox" checked={label} onChange={(event) => {
          setWork("none");
          setLabel(event.target.checked);
        }} />
        <span>{text.pictureLabel}</span>
      </label>
    </>
  );

  return (
    <dialog ref={dialog} className={styles.dialog} aria-labelledby="picture-title" onClose={onClose}
      onCancel={(event) => {
        if (work === "making") event.preventDefault();
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget && work === "none") event.currentTarget.close();
      }}>
      <div>
        <h2 id="picture-title">{text.picture}</h2>
        {isPoster ? (
          <PosterMaker text={text} view={first.view} shown={first.shown} size={size} turns={turns} label={label}
            onWork={setWork} onClose={() => dialog.current?.close()}>
            {choices}
          </PosterMaker>
        ) : (
          <>
            <div className={styles.picture} style={{ aspectRatio: `${width} / ${height}` }}>
              {/* eslint-disable-next-line @next/next/no-img-element -- made in the browser, so there is no file to optimise */}
              {ready && <img src={ready.url} alt="" />}
              {!ready && !failed && <label>{text.pictureDrawing}<progress value={progress} /></label>}
              {failed && <p role="alert">{text.pictureFailed}</p>}
            </div>
            {choices}
            <div className={styles.actions}>
              {ready
                ? <a className={styles.main} href={ready.url} download={ready.file.name}>{text.pictureSave}</a>
                : <button type="button" disabled>{text.pictureSave}</button>}
              {canShare && (
                <button type="button" onClick={() => navigator.share({ files: [ready.file] }).catch(() => {})}>{text.pictureShare}</button>
              )}
              <button type="button" onClick={() => dialog.current?.close()}>{text.close}</button>
            </div>
          </>
        )}
      </div>
    </dialog>
  );
}
