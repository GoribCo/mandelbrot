"use client";

import { useEffect, useState } from "react";
import type { ExplorerText } from "@/i18n";
import type { FractalKind, FractalParams } from "@/lib/formulas";
import { PALETTES } from "@/lib/palettes";
import {
  MAX_ZOOM, MIN_ZOOM,
  homeView, infoFor, iterationRange, iterationsFor, serialiseView, zoomAt, type ViewState,
} from "@/lib/view";
import styles from "./Explorer.module.css";

type Change = (next: ViewState | ((current: ViewState) => ViewState)) => void;

function formatZoom(zoom: number, numbers: string): string {
  if (zoom < 1e6) return zoom.toLocaleString(numbers, { maximumFractionDigits: zoom < 10 ? 2 : 0 });
  return zoom.toLocaleString(numbers, { notation: "compact", compactDisplay: "long", maximumFractionDigits: 1 });
}

function formatCentre(value: number, zoom: number, suffix = ""): string {
  const decimals = Math.min(17, Math.max(3, Math.ceil(Math.log10(zoom)) + 3));
  return `${value.toFixed(decimals).replace("-", "−")}${suffix}`;
}

export function Controls({
  text, numbers, view, drawing, onChange, onReset,
}: {
  text: ExplorerText;
  /** The locale to write numbers in. */
  numbers: string;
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
      <h1 className={styles.title}>{text.title}</h1>

      <label className={`${styles.field} ${styles.fractal}`}>
        <span>{text.fractal}</span>
        <select
          value={view.kind}
          onChange={(event) => onChange(homeView(event.target.value as FractalKind, view.paletteId))}
        >
          {text.fractals.map(({ slug, name }) => <option key={slug} value={slug}>{name}</option>)}
        </select>
      </label>

      <div className={styles.zoom}>
        <button type="button" disabled={view.zoom <= MIN_ZOOM}
          onClick={() => onChange((current) => zoomAt(current, 0.5, 0, 0))}><b aria-hidden="true">−</b><span>{text.zoomOut}</span></button>
        <button type="button" disabled={view.zoom >= MAX_ZOOM}
          onClick={() => onChange((current) => zoomAt(current, 2, 0, 0))}><b aria-hidden="true">+</b><span>{text.zoomIn}</span></button>
      </div>
      <button type="button" className={styles.toggle} aria-expanded={open} aria-controls="settings"
        onClick={() => setOpen(!open)}>{open ? text.done : text.settings}</button>

      <div id="settings" className={styles.settings} data-open={open}>
        <div className={styles.buttons}>
          <button type="button" onClick={onReset}>{text.showAll}</button>
          <CopyLink text={text} view={view} />
        </div>

        {info.constant && (
          <>
            <Slider label={text.realPart.replace("{name}", info.constant)} value={view.params.juliaRe} min={-2} max={2} step={0.001}
              onChange={(juliaRe) => setParams({ juliaRe })} />
            <Slider label={text.imaginaryPart.replace("{name}", info.constant)} value={view.params.juliaIm} min={-2} max={2} step={0.001}
              onChange={(juliaIm) => setParams({ juliaIm })} />
          </>
        )}
        {view.kind === "phoenix" && (
          <>
            <Slider label={text.constant.replace("{name}", "c")} value={view.params.phoenixC} min={-2} max={2} step={0.0001}
              onChange={(phoenixC) => setParams({ phoenixC })} />
            <Slider label={text.memory.replace("{name}", "p")} value={view.params.phoenixP} min={-1} max={1} step={0.001}
              onChange={(phoenixP) => setParams({ phoenixP })} />
          </>
        )}
        {info.power && (
          <Slider label={text.fractals.find(({ slug }) => slug === view.kind)?.power ?? info.power.label} value={view.params.power} min={info.power.min} max={info.power.max} step={1}
            onChange={(power) => setParams({ power })} />
        )}

        {info.sequences && (
          <label className={styles.field}>
            <span>{text.order}</span>
            <select value={view.params.sequence} onChange={(event) => setParams({ sequence: event.target.value })}>
              {info.sequences.map((sequence) => <option key={sequence}>{sequence}</option>)}
            </select>
          </label>
        )}

        <fieldset className={styles.palettes}>
          <legend>{text.colours}</legend>
          {PALETTES.map(({ id, stops, inside }) => (
            <label key={id}>
              <input type="radio" name="palette" value={id} checked={view.paletteId === id}
                onChange={() => onChange((current) => ({ ...current, paletteId: id }))} />
              <span
                className={styles.swatch}
                style={{ background: `linear-gradient(90deg, ${stops.join(", ")} 78%, ${inside} 78%)` }}
              />
              <span>{text.palettes[id]}</span>
            </label>
          ))}
        </fieldset>

        <dl className={styles.position}>
          <dt>{text.centre}</dt>
          <dd>
            {formatCentre(view.x, view.zoom)}<br />
            {formatCentre(view.y, view.zoom, info.realAxes ? "" : "i")}
          </dd>
          <dt>{text.zoom}</dt>
          <dd>{formatZoom(view.zoom, numbers)}×</dd>
        </dl>
        {view.zoom >= MAX_ZOOM && (
          <p className={styles.note}>{text.deepest}</p>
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
            {text.julia}
          </button>
        )}

        <div className={styles.iterations}>
          <Slider label={info.levels ? text.levels : text.steps} value={iterationsFor(view)} {...iterationRange(view.kind)} step={info.levels ? 1 : 10}
            onChange={(iterations) => onChange((current) => ({ ...current, iterations }))} />
          <label className={styles.check}>
            <input type="checkbox" checked={view.iterations === null}
              onChange={(event) => {
                const iterations = event.target.checked ? null : iterationsFor(view);
                onChange((current) => ({ ...current, iterations }));
              }} />
            <span>{text.auto}</span>
          </label>
          <p className={styles.note}>
            {info.levels ? text.levelsNote : info.sequences ? text.averageNote : text.stepsNote}
          </p>
        </div>

        <p id="map-keys" className={styles.note}>
          {text.keys}
        </p>
        <a href="#about" className={styles.aboutLink} onClick={() => setOpen(false)}>{text.about}</a>
      </div>
      <p className={styles.status}>{drawing ? text.drawing : ""}</p>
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

function CopyLink({ text, view }: { text: ExplorerText; view: ViewState }) {
  const [result, setResult] = useState<"copied" | "failed" | null>(null);

  useEffect(() => {
    if (!result) return;
    const timer = setTimeout(() => setResult(null), 2500);
    return () => clearTimeout(timer);
  }, [result]);

  async function copy() {
    // The address bar lags slightly behind the view, so build the link afresh.
    const url = `${window.location.origin}${window.location.pathname}?${serialiseView(view, true)}`;
    try {
      await navigator.clipboard.writeText(url);
      setResult("copied");
    } catch {
      setResult("failed");
    }
  }

  return (
    <button type="button" onClick={copy} aria-live="polite">
      {result === "copied" ? text.copied : result === "failed" ? text.copyFailed : text.copy}
    </button>
  );
}
