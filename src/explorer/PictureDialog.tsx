"use client";

import { useEffect, useRef, useState } from "react";
import type { ExplorerText } from "@/i18n";
import { catchAngle, plainAngle, type Framing, type Size } from "@/lib/framing";
import { canWritePng } from "@/lib/png";
import { zoomAt, type ViewState } from "@/lib/view";
import { PhotoMaker } from "./PhotoMaker";
import { PosterMaker } from "./PosterMaker";
import styles from "./Explorer.module.css";

type SizeId = keyof ExplorerText["sizes"];

/** Longest side of a picture in the chart's own shape. */
const LONGEST = 2400;
const ZOOM_STEP = 1.25;

/** Upright, at 300 dots an inch. They lie down for a chart that is wider than high. */
const POSTERS: Partial<Record<SizeId, Size>> = {
  a3: { width: 3508, height: 4961 },
  a2: { width: 4961, height: 7016 },
};

const SCREENS: Partial<Record<SizeId, Size>> = {
  phone: { width: 1440, height: 3120 },
  desktop: { width: 3840, height: 2160 },
  square: { width: 2160, height: 2160 },
};

const isSideways = ({ width, height }: Size) => width > height;
const lay = ({ width, height }: Size, sideways: boolean): Size => {
  const [short, long] = width < height ? [width, height] : [height, width];
  return sideways ? { width: long, height: short } : { width: short, height: long };
};

/** The size as it is before anybody turns it. */
function usualSize(id: SizeId, shown: Size): Size {
  const poster = POSTERS[id];
  if (poster) return lay(poster, isSideways(shown));
  const scale = LONGEST / Math.max(shown.width, shown.height);
  return SCREENS[id] ?? { width: Math.round(shown.width * scale), height: Math.round(shown.height * scale) };
}

/** The last choices, for the next time the window opens. */
let last: { view: ViewState; framing: Framing; sizeId: SizeId; sideways: boolean | null } | null = null;

/** Lets people frame the view as a picture to keep, and draws it afresh in full size. */
export function PictureDialog({ text, view, shown, poster, onClose }: {
  text: ExplorerText;
  view: ViewState;
  shown: Size;
  /** Opens with a paper size. */
  poster: boolean;
  onClose: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const sizes = useRef<HTMLSelectElement>(null);
  /** The chart can be resized behind the dialog. The picture keeps the size it started with. */
  const [first] = useState({ view, shown });
  const [sizeId, setSizeId] = useState<SizeId>(last && poster === last.sizeId in POSTERS ? last.sizeId : poster ? "a3" : "view");
  const [label, setLabel] = useState(true);
  /** Null as long as nobody has turned the picture. */
  const [sideways, setSideways] = useState<boolean | null>(last?.sideways ?? null);
  // In another place, what was moved and zoomed no longer fits, but the turn still does.
  const [framing, setFraming] = useState<Framing>(() => last?.view === view ? last.framing
    : { view, angle: last?.framing.angle ?? 0, turned: last?.framing.turned ?? false });
  /** What closing by accident would lose. */
  const [work, setWork] = useState<"none" | "making" | "done">("none");
  /** A drag that ends outside the window must not close it. */
  const pressed = useRef<EventTarget | null>(null);

  useEffect(() => dialog.current?.showModal(), []);
  useEffect(() => {
    last = { view: first.view, framing, sizeId, sideways };
  }, [first, framing, sizeId, sideways]);

  const usual = usualSize(sizeId, first.shown);
  const size = sideways === null ? usual : lay(usual, sideways);
  const { width, height } = size;

  function edit(next: Framing) {
    setWork("none");
    setFraming(next);
  }
  const zoom = (factor: number) => edit({ ...framing, view: zoomAt(framing.view, factor, 0, 0) });
  const angle = Math.round(plainAngle(framing.angle));

  const choices = (
    <>
      <div className={styles.frameTools}>
        <button type="button" aria-label={text.zoomOut} title={text.zoomOut} onClick={() => zoom(1 / ZOOM_STEP)}>−</button>
        <button type="button" aria-label={text.zoomIn} title={text.zoomIn} onClick={() => zoom(ZOOM_STEP)}>+</button>
        <button type="button" onClick={() => {
          // The whole picture turns, with its frame.
          edit({ ...framing, angle: framing.angle + 90, turned: !framing.turned });
          setSideways(!isSideways(size));
        }}>{text.pictureTurn}</button>
        <button type="button" onClick={() => {
          edit({ view: first.view, angle: 0, turned: false });
          setSideways(null);
        }}>{text.frameReset}</button>
      </div>
      <p className={styles.frameNote}>{text.frameNote}</p>
      <label className={styles.field}>
        <span>{text.pictureSize}<output>{width} × {height}</output></span>
        <select ref={sizes} value={sizeId} onChange={(event) => {
          setWork("none");
          setSideways(null);
          setSizeId(event.target.value as SizeId);
          // Posters have a layout of their own, so this list is made anew, and would lose the focus.
          requestAnimationFrame(() => sizes.current?.focus());
        }}>
          {(Object.keys(text.sizes) as SizeId[]).filter((id) => !(id in POSTERS) || canWritePng()).map((id) => <option key={id} value={id}>{text.sizes[id]}</option>)}
        </select>
      </label>
      <label className={styles.field}>
        <span>{text.frameAngle}<output>{angle}°</output></span>
        <input type="range" min={-180} max={180} value={angle} onChange={(event) => edit({ ...framing, angle: catchAngle(angle, Number(event.target.value)) })} />
      </label>
      <label className={styles.check}>
        <input type="checkbox" checked={label} onChange={(event) => {
          setWork("none");
          setLabel(event.target.checked);
        }} />
        <span>{text.pictureLabel}</span>
      </label>
    </>
  );
  const maker = { text, framing, shown: first.shown, size, label, onFraming: edit, onClose: () => dialog.current?.close(), children: choices };

  return (
    <dialog ref={dialog} className={styles.dialog} aria-labelledby="picture-title" onClose={onClose}
      onCancel={(event) => {
        if (work === "making") event.preventDefault();
      }}
      onPointerDown={(event) => {
        pressed.current = event.target;
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget && pressed.current === event.currentTarget && work === "none") event.currentTarget.close();
      }}>
      <div>
        <h2 id="picture-title">{text.picture}</h2>
        {sizeId in POSTERS ? <PosterMaker {...maker} onWork={setWork} /> : <PhotoMaker {...maker} />}
      </div>
    </dialog>
  );
}
