"use client";

import { useEffect, useRef, useState } from "react";
import type { ExplorerText } from "@/lib/i18n";
import { catchAngle, plainAngle, type Framing, type Size } from "@/lib/framing";
import { LEAST_SIDE, MOST_CANVAS_SIDE, MOST_SIDE, isLarge, isSideways, lay, nearestSide, readSide, usualSize } from "@/lib/pictureSize";
import { canWritePng } from "@/lib/png";
import { zoomAt, type ViewState } from "@/lib/view";
import { PictureMaker } from "./PictureMaker";
import styles from "@/components/explorer/Explorer.module.css";

const ZOOM_STEP = 1.25;

type SizeId = keyof ExplorerText["sizes"];
const SIDES = ["width", "height"] as const;

/** The last choices, for the next time the window opens. */
let last: { view: ViewState; framing: Framing; sizeId: SizeId; sideways: boolean | null; own: Size | null } | null = null;

/** Lets people frame the view as a picture to keep, and draws it afresh in full size. */
export function PictureDialog({ text, view, shown, onClose }: {
  text: ExplorerText;
  view: ViewState;
  shown: Size;
  onClose: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  /** The chart can be resized behind the dialog. The picture keeps the size it started with. */
  const [first] = useState({ view, shown });
  const [sizeId, setSizeId] = useState<SizeId>(last?.sizeId ?? "view");
  /** The size that people enter, once they have, and what the two fields say, which may not be a size yet. */
  const [own, setOwn] = useState<Size | null>(last?.own ?? null);
  const [entered, setEntered] = useState({ width: String(own?.width ?? ""), height: String(own?.height ?? "") });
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
    last = { view: first.view, framing, sizeId, sideways, own };
  }, [first, framing, sizeId, sideways, own]);

  const most = canWritePng() ? MOST_SIDE : MOST_CANVAS_SIDE;
  const isOwn = sizeId === "own" && own !== null;
  const usual = usualSize(sizeId === "own" ? "view" : sizeId, first.shown);
  const size = isOwn ? own : sideways === null ? usual : lay(usual, sideways);
  const { width, height } = size;

  function chooseOwn(next: Size) {
    setWork("none");
    setOwn(next);
    setEntered({ width: String(next.width), height: String(next.height) });
  }
  /** The picture follows once both fields hold a size. */
  function enter(next: typeof entered) {
    setEntered(next);
    const [width, height] = [readSide(next.width, most), readSide(next.height, most)];
    if (width === null || height === null) return;
    setWork("none");
    setOwn({ width, height });
  }
  /** Leaving a field moves a number outside the limits to the nearest one inside. */
  function settle(side: (typeof SIDES)[number]) {
    if (readSide(entered[side], most) === null) enter({ ...entered, [side]: String(nearestSide(entered[side], size[side], most)) });
  }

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
          if (isOwn) chooseOwn({ width: height, height: width });
          else setSideways(!isSideways(size));
        }}>{text.pictureTurn}</button>
        <button type="button" onClick={() => {
          edit({ view: first.view, angle: 0, turned: false });
          setSideways(null);
        }}>{text.frameReset}</button>
      </div>
      <p className={styles.frameNote}>{text.frameNote}</p>
      <label className={styles.field}>
        <span>{text.pictureSize}<output>{width} × {height}</output></span>
        <select value={sizeId} onChange={(event) => {
          const next = event.target.value as SizeId;
          setWork("none");
          setSideways(null);
          setSizeId(next);
          // Starts from the size chosen before.
          if (next === "own") chooseOwn({ width: nearestSide("", width, most), height: nearestSide("", height, most) });
        }}>
          {(Object.keys(text.sizes) as SizeId[]).filter((id) => id === "own" || canWritePng() || !isLarge(usualSize(id, first.shown))).map((id) => <option key={id} value={id}>{text.sizes[id]}</option>)}
        </select>
      </label>
      {isOwn && (
        <div className={styles.ownSize}>
          {SIDES.map((side) => (
            <label key={side} className={styles.field}>
              <span>{text[side]}</span>
              <input type="number" inputMode="numeric" min={LEAST_SIDE} max={most} step={1} value={entered[side]}
                aria-describedby="own-size-limits" aria-invalid={readSide(entered[side], most) === null}
                onChange={(event) => enter({ ...entered, [side]: event.target.value })}
                onBlur={() => settle(side)}
                onKeyDown={(event) => {
                  if (event.key === "Enter") settle(side);
                }} />
            </label>
          ))}
          <p id="own-size-limits">{text.sizeLimits.replace("{least}", String(LEAST_SIDE)).replace("{most}", String(most))}</p>
        </div>
      )}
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
  const ready = !isOwn || SIDES.every((side) => readSide(entered[side], most) !== null);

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
        <PictureMaker text={text} framing={framing} shown={first.shown} size={size} label={label} ready={ready}
          onFraming={edit} onWork={setWork} onClose={() => dialog.current?.close()}>
          {choices}
        </PictureMaker>
      </div>
    </dialog>
  );
}
