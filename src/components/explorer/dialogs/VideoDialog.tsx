"use client";

import { useEffect, useRef, useState } from "react";
import { SITE_NAME } from "@/lib/config/site";
import type { ExplorerText } from "@/lib/i18n";
import type { ViewState } from "@/lib/view";
import { SHALLOWEST } from "@/lib/zoomPath";
import { makeVideo } from "@/lib/drawing/makeVideo";
import { fileName } from "../names";
import { JobProgress, ShareFile } from "./JobParts";
import { useLongJob } from "./useLongJob";
import styles from "@/components/explorer/Explorer.module.css";

type ShapeId = keyof ExplorerText["videoShapes"];

const SHAPES: Record<ShapeId, { width: number; height: number }> = {
  tall: { width: 1080, height: 1920 },
  square: { width: 1080, height: 1080 },
  wide: { width: 1920, height: 1080 },
};
const LENGTHS = [10, 20, 30, 60];

/** The picture and the time left change this often. */
const TELL_MS = 200;

/** A length that shows a zoom at an easy pace, as far as that goes. */
const lengthFor = (zoom: number) => (zoom < 1e4 ? 10 : zoom < 1e12 ? 20 : 30);

/** Makes a film of the zoom from the whole fractal to the view. */
export function VideoDialog({ text, view, shown, onClose }: {
  text: ExplorerText;
  view: ViewState;
  shown: { width: number; height: number };
  onClose: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const sample = useRef<HTMLCanvasElement>(null);
  const [shape, setShape] = useState<ShapeId>(shown.width > shown.height ? "wide" : "tall");
  const [seconds, setSeconds] = useState(() => lengthFor(view.zoom));
  const [label, setLabel] = useState(true);
  const job = useLongJob();
  const { state } = job;
  const [first] = useState({ view, shown });
  const size = SHAPES[shape];
  const shallow = first.view.zoom < SHALLOWEST;

  useEffect(() => dialog.current?.showModal(), []);

  const make = () => job.start(async (signal, onProgress) => {
    let told = 0;
    const video = await makeVideo({
      ...first, size, seconds, label: label ? SITE_NAME : null, signal,
      onProgress(share, left, frame) {
        const now = performance.now();
        if (now - told < TELL_MS) return;
        told = now;
        const canvas = sample.current;
        canvas?.getContext("2d")?.drawImage(frame, 0, 0, canvas.width, canvas.height);
        onProgress(share, left === null ? null : left / 60000);
      },
    });
    return new File([video], `${fileName(first.view.kind)}-zoom-${size.width}x${size.height}.mp4`, { type: "video/mp4" });
  });

  const making = state.step === "making";
  /** Another choice needs another video. */
  const choose = (action: () => void) => {
    action();
    job.reset();
  };

  return (
    <dialog ref={dialog} className={styles.dialog} aria-labelledby="video-title" onClose={onClose}
      // A slip must not lose minutes of work.
      onCancel={(event) => {
        if (making) event.preventDefault();
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget && state.step === "choosing") event.currentTarget.close();
      }}>
      <div>
        <h2 id="video-title">{text.video}</h2>
        {state.step === "choosing" ? <p>{shallow ? text.videoShallow : text.videoNote}</p> : (
          <div className={styles.picture} style={{ aspectRatio: `${size.width} / ${size.height}` }}>
            {making && <canvas ref={sample} width={size.width / 3} height={size.height / 3} />}
            {state.step === "done" && <video src={state.url} controls autoPlay muted loop playsInline />}
          </div>
        )}
        {state.step === "choosing" && state.failed && <p role="alert">{text.videoFailed}</p>}
        {state.step === "making" ? (
          <JobProgress text={text} title={text.videoMaking} state={state} />
        ) : !shallow && (
          <>
            <label className={styles.field}>
              <span>{text.videoShape}<output>{size.width} × {size.height}</output></span>
              <select value={shape} onChange={(event) => choose(() => setShape(event.target.value as ShapeId))}>
                {(Object.keys(text.videoShapes) as ShapeId[]).map((id) => <option key={id} value={id}>{text.videoShapes[id]}</option>)}
              </select>
            </label>
            <label className={styles.field}>
              <span>{text.videoLength}</span>
              <select value={seconds} onChange={(event) => choose(() => setSeconds(Number(event.target.value)))}>
                {LENGTHS.map((length) => <option key={length} value={length}>{text.videoSeconds.replace("{number}", String(length))}</option>)}
              </select>
            </label>
            <label className={styles.check}>
              <input type="checkbox" checked={label} onChange={(event) => choose(() => setLabel(event.target.checked))} />
              <span>{text.pictureLabel}</span>
            </label>
          </>
        )}
        <div className={styles.actions}>
          {making && <button type="button" onClick={job.stop}>{text.videoStop}</button>}
          {state.step === "choosing" && !shallow && <button type="button" className={styles.main} onClick={make}>{text.videoMake}</button>}
          {state.step === "done" && <a className={styles.main} href={state.url} download={state.file.name}>{text.videoSave}</a>}
          <ShareFile state={state}>{text.videoShare}</ShareFile>
          {!making && <button type="button" onClick={() => dialog.current?.close()}>{text.close}</button>}
        </div>
      </div>
    </dialog>
  );
}
