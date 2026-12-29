"use client";

import { useRef, useState, type ReactNode } from "react";
import { SITE_NAME } from "@/lib/config/site";
import type { ExplorerText } from "@/lib/i18n";
import type { Framing, Size } from "@/lib/framing";
import { isLarge } from "@/lib/pictureSize";
import { FrameEditor } from "./FrameEditor";
import { makePicture } from "@/lib/drawing/makePicture";
import { angleName } from "@/lib/drawing/paintPicture";
import { fileName } from "../names";
import { JobProgress, ShareFile } from "./JobParts";
import { useLongJob } from "./useLongJob";
import styles from "@/components/explorer/Explorer.module.css";

/** Time left is only worth telling after this long. */
const GUESS_MS = 3000;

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
  const job = useLongJob();
  const { state } = job;
  // Another choice needs another picture. They cannot change while one is being drawn.
  const { width, height } = size;
  const [seen, setSeen] = useState({ framing, width, height, label });
  if (framing !== seen.framing || width !== seen.width || height !== seen.height || label !== seen.label) {
    setSeen({ framing, width, height, label });
    job.reset();
  }

  async function make() {
    onWork("making");
    const began = performance.now();
    const made = await job.start(async (signal, onProgress) => {
      const picture = await makePicture({
        framing, size, shown, label: label ? SITE_NAME : null, signal,
        onProgress(share, preview) {
          if (preview) show(preview, sample.current, share);
          const passed = performance.now() - began;
          onProgress(share, passed > GUESS_MS ? (passed * (1 - share)) / share / 60000 : null);
        },
      });
      show(picture.preview, sample.current, 1);
      const { type } = picture.file;
      const name = `${fileName(framing.view.kind)}-${width}x${height}${angleName(framing.angle)}.${type === "image/png" ? "png" : "jpg"}`;
      return new File([picture.file], name, { type });
    });
    if (made === "stopped") return;
    onWork(made === "failed" ? "none" : "done");
    if (made !== "failed") download(made.url, made.file.name);
  }

  function stop() {
    job.stop();
    onWork("none");
  }

  const making = state.step === "making";

  return (
    <>
      <FrameEditor name={text.frameNote} framing={framing} size={size} shown={shown} label={label} locked={making} onFraming={onFraming}>
        {state.step !== "choosing" && <canvas ref={sample} />}
      </FrameEditor>
      {state.step === "making" ? (
        <JobProgress text={text} title={text.pictureDrawing} state={state} />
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
        <ShareFile state={state}>{text.pictureShare}</ShareFile>
        {!making && <button type="button" onClick={onClose}>{text.close}</button>}
      </div>
    </>
  );
}
