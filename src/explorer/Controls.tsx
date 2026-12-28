"use client";

import { useEffect, useState } from "react";
import { FRACTALS } from "@/config/fractals";
import type { FractalKind, FractalParams } from "@/lib/formulas";
import { PALETTES } from "@/lib/palettes";
import {
  MAX_ZOOM, MIN_ZOOM,
  homeView, infoFor, iterationRange, iterationsFor, serialiseView, zoomAt, type ViewState,
} from "@/lib/view";
import styles from "./Explorer.module.css";

type Change = (next: ViewState | ((current: ViewState) => ViewState)) => void;

function formatZoom(zoom: number): string {
  if (zoom < 1e6) return zoom.toLocaleString("en", { maximumFractionDigits: zoom < 10 ? 2 : 0 });
  return zoom.toLocaleString("en", { notation: "compact", compactDisplay: "long", maximumFractionDigits: 1 });
}

function formatCentre(value: number, zoom: number, suffix = ""): string {
  const decimals = Math.min(17, Math.max(3, Math.ceil(Math.log10(zoom)) + 3));
  return `${value.toFixed(decimals).replace("-", "−")}${suffix}`;
}

export function Controls({
  view, drawing, onChange, onReset,
}: {
  view: ViewState;
  drawing: boolean;
  onChange: Change;
  onReset: () => void;
}) {
  const info = infoFor(view.kind);
  /** Phones and tablets keep everything but the basics in a sheet. */
  const [open, setOpen] = useState(false);
  const setParams = (params: Partial<FractalParams>) =>
    onChange((current) => ({ ...current, params: { ...current.params, ...params } }));

  return (
    <form
      className={styles.controls}
      onSubmit={(event) => event.preventDefault()}
      onKeyDown={(event) => {
        if (event.key === "Escape") setOpen(false);
      }}
    >
      <h1 className={styles.title}>Explorer</h1>

      <label className={`${styles.field} ${styles.fractal}`}>
        <span>Fractal</span>
        <select
          value={view.kind}
          onChange={(event) => onChange(homeView(event.target.value as FractalKind, view.paletteId))}
        >
          {FRACTALS.map(({ slug, name }) => <option key={slug} value={slug}>{name}</option>)}
        </select>
      </label>

      <div className={styles.zoom}>
        <button type="button" disabled={view.zoom <= MIN_ZOOM}
          onClick={() => onChange((current) => zoomAt(current, 0.5, 0, 0))}><b aria-hidden="true">−</b><span>Zoom out</span></button>
        <button type="button" disabled={view.zoom >= MAX_ZOOM}
          onClick={() => onChange((current) => zoomAt(current, 2, 0, 0))}><b aria-hidden="true">+</b><span>Zoom in</span></button>
      </div>
      <button type="button" className={styles.toggle} aria-expanded={open} aria-controls="settings"
        onClick={() => setOpen(!open)}>{open ? "Done" : "Settings"}</button>

      <div id="settings" className={styles.settings} data-open={open}>
        <div className={styles.buttons}>
          <button type="button" onClick={onReset}>Show all</button>
          <CopyLink view={view} />
        </div>

        {info.constant && (
          <>
            <Slider label={`Constant ${info.constant}, real part`} value={view.params.juliaRe} min={-2} max={2} step={0.001}
              onChange={(juliaRe) => setParams({ juliaRe })} />
            <Slider label={`Constant ${info.constant}, imaginary part`} value={view.params.juliaIm} min={-2} max={2} step={0.001}
              onChange={(juliaIm) => setParams({ juliaIm })} />
          </>
        )}
        {view.kind === "phoenix" && (
          <>
            <Slider label="Constant c" value={view.params.phoenixC} min={-2} max={2} step={0.0001}
              onChange={(phoenixC) => setParams({ phoenixC })} />
            <Slider label="Memory p" value={view.params.phoenixP} min={-1} max={1} step={0.001}
              onChange={(phoenixP) => setParams({ phoenixP })} />
          </>
        )}
        {info.power && (
          <Slider label={info.power.label} value={view.params.power} min={info.power.min} max={info.power.max} step={1}
            onChange={(power) => setParams({ power })} />
        )}

        {info.sequences && (
          <label className={styles.field}>
            <span>Order of A and B</span>
            <select value={view.params.sequence} onChange={(event) => setParams({ sequence: event.target.value })}>
              {info.sequences.map((sequence) => <option key={sequence}>{sequence}</option>)}
            </select>
          </label>
        )}

        <fieldset className={styles.palettes}>
          <legend>Colours</legend>
          {PALETTES.map(({ id, name, stops, inside }) => (
            <label key={id}>
              <input type="radio" name="palette" value={id} checked={view.paletteId === id}
                onChange={() => onChange((current) => ({ ...current, paletteId: id }))} />
              <span
                className={styles.swatch}
                style={{ background: `linear-gradient(90deg, ${stops.join(", ")} 78%, ${inside} 78%)` }}
              />
              <span>{name}</span>
            </label>
          ))}
        </fieldset>

        <dl className={styles.position}>
          <dt>Centre</dt>
          <dd>
            {formatCentre(view.x, view.zoom)}<br />
            {formatCentre(view.y, view.zoom, info.realAxes ? "" : "i")}
          </dd>
          <dt>Zoom</dt>
          <dd>{formatZoom(view.zoom)}×</dd>
        </dl>
        {view.zoom >= MAX_ZOOM && (
          <p className={styles.note}>This is the deepest zoom. Past here, ordinary numbers run out of digits.</p>
        )}

        {view.kind === "mandelbrot" && (
          <button
            type="button"
            className={styles.wide}
            onClick={() =>
              onChange({
                ...homeView("julia", view.paletteId),
                params: {
                  ...view.params,
                  juliaRe: Number(Math.max(-2, Math.min(2, view.x)).toFixed(6)),
                  juliaIm: Number(Math.max(-2, Math.min(2, view.y)).toFixed(6)),
                },
              })
            }
          >
            Show the Julia set for this centre
          </button>
        )}

        <div className={styles.iterations}>
          <Slider label={info.levels ? "Levels of detail" : "Step limit"} value={iterationsFor(view)} {...iterationRange(view.kind)} step={info.levels ? 1 : 10}
            onChange={(iterations) => onChange((current) => ({ ...current, iterations }))} />
          <label className={styles.check}>
            <input type="checkbox" checked={view.iterations === null}
              onChange={(event) => {
                const iterations = event.target.checked ? null : iterationsFor(view);
                onChange((current) => ({ ...current, iterations }));
              }} />
            <span>Set it from the zoom</span>
          </label>
          <p className={styles.note}>
            {info.levels
              ? "Each level adds smaller pieces. Lower it to see how the shape is built."
              : `A higher limit sharpens the coast${info.sequences ? "" : " in deep zooms"}, and takes longer to draw.`}
          </p>
        </div>

        <p id="map-keys" className={styles.note}>
          Drag to move, scroll or pinch to zoom. With the chart selected, use the arrow keys, + and −, and 0 to show all.
        </p>
        <a href="#about" className={styles.aboutLink} onClick={() => setOpen(false)}>About the explorer</a>
      </div>
      <p className={styles.status}>{drawing ? "Drawing…" : ""}</p>
    </form>
  );
}

function Slider({
  label, value, min, max, step, onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  onChange: (value: number) => void;
}) {
  return (
    <label className={styles.field}>
      <span>
        {label}
        <output>{String(value).replace("-", "−")}</output>
      </span>
      <input type="range" min={min} max={max} step={step} value={value}
        onChange={(event) => onChange(Number(event.target.value))} />
    </label>
  );
}

function CopyLink({ view }: { view: ViewState }) {
  const [result, setResult] = useState<"copied" | "failed" | null>(null);

  useEffect(() => {
    if (!result) return;
    const timer = setTimeout(() => setResult(null), 2500);
    return () => clearTimeout(timer);
  }, [result]);

  async function copy() {
    // The address bar lags slightly behind the view, so build the link afresh.
    const url = `${window.location.origin}${window.location.pathname}?${serialiseView(view)}`;
    try {
      await navigator.clipboard.writeText(url);
      setResult("copied");
    } catch {
      setResult("failed");
    }
  }

  return (
    <button type="button" onClick={copy} aria-live="polite">
      {result === "copied" ? "Link copied" : result === "failed" ? "Copy failed" : "Copy link"}
    </button>
  );
}
