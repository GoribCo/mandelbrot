"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { ShareButton, type ShareWords } from "@/components/ShareButton";
import type { Ui } from "@/lib/i18n/types";
import { DRESSES } from "@/lib/designs";
import type { Paint } from "./paint";
import styles from "./Workshop.module.css";

export type MakerText = Ui["makers"];
export interface MakerWords extends ShareWords {
  text: MakerText;
  palettes: Record<string, string>;
}

const PICTURE_SIZE = 2400;
const URL_DELAY_MS = 250;

/** Something that grows from 0 to 1 when asked. `jumps` is how many steps to show to those who want less motion. */
export function useGrowth(ms: number, jumps: number) {
  const [grown, setGrown] = useState<number | null>(null);
  const [run, setRun] = useState(0);
  const latest = useRef({ ms, jumps });
  useEffect(() => {
    latest.current = { ms, jumps };
  }, [ms, jumps]);

  useEffect(() => {
    if (!run) return;
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let began: number | undefined;
    let frame = 0;
    const step = (now: number) => {
      began ??= now;
      const t = (now - began) / latest.current.ms;
      if (t >= 1) return setGrown(null);
      setGrown(calm ? Math.floor(t * latest.current.jumps) / latest.current.jumps : t);
      frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [run]);

  return {
    /** Null when it is not growing. */
    grown,
    start: () => setRun((last) => Math.abs(last) + 1),
    stop: () => {
      setRun(0);
      setGrown(null);
    },
  };
}

/** Keeps the address in step with what is on the page, so that copying it is enough to share it. */
export function useAddress(query: string): void {
  useEffect(() => {
    const timer = setTimeout(() => window.history.replaceState(null, "", `?${query}`), URL_DELAY_MS);
    return () => clearTimeout(timer);
  }, [query]);
}

function Sheet({ paint, label }: { paint: Paint; label: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const [size, setSize] = useState(0);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const observer = new ResizeObserver(() => setSize(Math.round(canvas.clientWidth * Math.min(2, window.devicePixelRatio || 1))));
    observer.observe(canvas);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const canvas = ref.current;
    const context = canvas?.getContext("2d", { alpha: false });
    if (!canvas || !context || size < 1) return;
    if (canvas.width !== size) canvas.width = canvas.height = size;
    paint(context, size, size);
  }, [paint, size]);

  return <canvas ref={ref} role="img" aria-label={label} />;
}

async function pictureOf(paint: Paint, name: string): Promise<File> {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = PICTURE_SIZE;
  const context = canvas.getContext("2d", { alpha: false });
  if (!context) throw new Error("This browser cannot draw on a canvas.");
  paint(context, PICTURE_SIZE, PICTURE_SIZE);
  const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/png"));
  if (!blob) throw new Error("The picture could not be written.");
  return new File([blob], `${name}.png`, { type: "image/png" });
}

const canShareFiles = () =>
  typeof navigator.canShare === "function" && navigator.canShare({ files: [new File([""], "picture.png", { type: "image/png" })] });

/** The picture with its buttons, and the settings beside it. */
export function Workshop({ words, name, label, title, path, paint, finished, growth, onSurprise, children }: {
  words: MakerWords;
  /** Name of the saved file. */
  name: string;
  label: string;
  title: string;
  /** Address to share, with its settings. */
  path: string;
  paint: Paint;
  /** Draws it fully grown, for saving. */
  finished: Paint;
  growth: ReturnType<typeof useGrowth>;
  onSurprise: () => void;
  children: ReactNode;
}) {
  const { text } = words;
  const [failed, setFailed] = useState(false);

  async function withPicture(send: (file: File) => Promise<void> | void) {
    setFailed(false);
    try {
      await send(await pictureOf(finished, name));
    } catch (error) {
      // Closing the share menu is no failure.
      if (!(error instanceof DOMException && error.name === "AbortError")) setFailed(true);
    }
  }

  function download(file: File) {
    const link = document.createElement("a");
    link.href = URL.createObjectURL(file);
    link.download = file.name;
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 10_000);
  }

  return (
    <div className={styles.workshop}>
      <div className={styles.stage}>
        <Sheet paint={paint} label={label} />
        <div className={styles.buttons}>
          <button type="button" className={styles.main} onClick={growth.grown === null ? growth.start : growth.stop}>
            {growth.grown === null ? text.grow : text.stop}
          </button>
          <button type="button" onClick={onSurprise}>{text.surprise}</button>
        </div>
      </div>
      <form className={styles.settings} onSubmit={(event) => event.preventDefault()}>
        {children}
        <div className={styles.buttons}>
          <button type="button" onClick={() => withPicture(download)}>{text.save}</button>
          {canShareFiles() && <button type="button" onClick={() => withPicture((file) => navigator.share({ files: [file] }))}>{text.sharePicture}</button>}
          <ShareButton path={path} title={title} text={title} words={words} />
        </div>
        {failed && <p role="alert">{text.failed}</p>}
      </form>
    </div>
  );
}

export function Slider({ label, value, range: [min, max], unit = "", onChange }: {
  label: string;
  value: number;
  range: readonly [min: number, max: number];
  unit?: string;
  onChange: (value: number) => void;
}) {
  return (
    <label className={styles.slider}>
      <span>{label}<output>{String(value).replace("-", "−")}{unit}</output></span>
      <input type="range" min={min} max={max} value={value} onChange={(event) => onChange(Number(event.target.value))} />
    </label>
  );
}

/** Buttons that each put something ready-made on the page. */
export function Presets<Id extends string>({ label, names, onPick }: { label: string; names: Readonly<Record<Id, string>>; onPick: (id: Id) => void }) {
  return (
    <div role="group" aria-label={label} className={styles.presets}>
      <b>{label}</b>
      {(Object.keys(names) as Id[]).map((id) => <button key={id} type="button" onClick={() => onPick(id)}>{names[id]}</button>)}
    </div>
  );
}

export function Choice<Id extends string>({ label, names, value, onChange }: {
  label: string; names: Readonly<Record<Id, string>>; value: Id; onChange: (id: Id) => void;
}) {
  return (
    <label className={styles.choice}>
      <span>{label}</span>
      <select value={value} onChange={(event) => onChange(event.target.value as Id)}>
        {(Object.keys(names) as Id[]).map((id) => <option key={id} value={id}>{names[id]}</option>)}
      </select>
    </label>
  );
}

export function Dresses({ words, value, plant = false, onChange }: { words: MakerWords; value: string; plant?: boolean; onChange: (id: string) => void }) {
  return (
    <fieldset className={styles.dresses}>
      <legend>{words.text.colours}</legend>
      {DRESSES.map(({ id, ground, fill, edge, stem, tip }) => (
        <label key={id} title={words.palettes[id]}>
          <input type="radio" name="colours" checked={value === id} onChange={() => onChange(id)} aria-label={words.palettes[id]} />
          <i style={{ background: `linear-gradient(135deg, ${ground} 40%, ${plant ? stem : fill} 40% 70%, ${plant ? tip : edge} 70%)` }} />
        </label>
      ))}
    </fieldset>
  );
}
