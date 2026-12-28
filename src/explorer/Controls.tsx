"use client";

import { useEffect, useState } from "react";
import type { ExplorerText } from "@/i18n";
import { toNumber } from "@/lib/fixed";
import type { FractalKind, FractalParams } from "@/lib/formulas";
import type { TourId } from "@/config/tours";
import { hasPath } from "@/lib/pointPath";
import { PALETTES, isOwnPalette, ownPaletteId, stillPaletteId } from "@/lib/palettes";
import { readPreference } from "@/lib/preferences";
import {
  DEEP_FROM, DEEP_MAX_ZOOM, MIN_ZOOM,
  homeView, infoFor, iterationRange, iterationsFor, maxZoomFor, serialiseView, zoomAt, type ViewState,
} from "@/lib/view";
import type { ColourFlow, Probing } from "./Explorer";
import { formatCentre, formatZoom } from "./format";
import { canMakeVideo } from "./makeVideo";
import { OwnColours, startingColours } from "./OwnColours";
import { SavedPlaces } from "./SavedPlaces";
import { TourList } from "./Tour";
import styles from "./Explorer.module.css";

type Change = (next: ViewState | ((current: ViewState) => ViewState)) => void;

export function Controls({
  text, numbers, view, drawing, onChange, onReset, onSurprise, onPicture, onVideo, onEmbed, onFull, onTour, flow, onFlow, probing, onProbing, takeThumbnail,
}: {
  text: ExplorerText;
  /** The locale to write numbers in. */
  numbers: string;
  view: ViewState;
  drawing: boolean;
  onChange: Change;
  onReset: () => void;
  onSurprise: () => void;
  onPicture: () => void;
  onVideo: () => void;
  onEmbed: () => void;
  onFull: () => void;
  onTour: (id: TourId) => void;
  flow: ColourFlow;
  onFlow: (next: ColourFlow) => void;
  probing: Probing | null;
  onProbing: (next: Probing | null) => void;
  takeThumbnail: () => string;
}) {
  const info = infoFor(view.kind);
  const { constantReach = 2 } = info;
  /** Phones and tablets keep everything but the basics in a sheet. */
  const [open, setOpen] = useState(false);
  /** Runs something that happens on the chart, so uncover it. */
  const close = (action: () => void) => () => {
    setOpen(false);
    action();
  };
  const paletteId = stillPaletteId(view.paletteId);
  const own = isOwnPalette(paletteId);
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
          onChange={(event) => onChange({ ...homeView(event.target.value as FractalKind, view.paletteId), relief: view.relief })}
        >
          {text.fractals.map(({ slug, name }) => <option key={slug} value={slug}>{name}</option>)}
        </select>
      </label>
      {/* Like the list above, this goes to another fractal. Small screens have it at the top of the sheet. */}
      <button type="button" className={`${styles.wide} ${styles.besideList}`} onClick={onSurprise}>{text.surprise}</button>

      <div className={styles.zoom}>
        <button type="button" disabled={view.zoom <= MIN_ZOOM}
          onClick={() => onChange((current) => zoomAt(current, 0.5, 0, 0))}><b aria-hidden="true">−</b><span>{text.zoomOut}</span></button>
        <button type="button" disabled={view.zoom >= maxZoomFor(view.kind)}
          onClick={() => onChange((current) => zoomAt(current, 2, 0, 0))}><b aria-hidden="true">+</b><span>{text.zoomIn}</span></button>
      </div>
      <button type="button" className={styles.toggle} aria-expanded={open} aria-controls="settings"
        onClick={() => setOpen(!open)}>{open ? text.done : text.settings}</button>

      <div id="settings" className={styles.settings} data-open={open}>
        <button type="button" className={`${styles.wide} ${styles.inSheet}`} onClick={close(onSurprise)}>{text.surprise}</button>
        <div className={styles.buttons}>
          <button type="button" onClick={onReset}>{text.showAll}</button>
          <button type="button" onClick={close(onFull)}>{text.full}</button>
          <button type="button" onClick={close(onPicture)}>{text.save}</button>
          {canMakeVideo() && <button type="button" onClick={close(onVideo)}>{text.saveVideo}</button>}
          <CopyLink text={text} view={view} />
          <ShareLink text={text} view={view} />
          <button type="button" onClick={close(onEmbed)}>{text.embed}</button>
        </div>

        {info.constant && (
          <>
            <Slider label={text.realPart.replace("{name}", info.constant)} value={view.params.juliaRe} min={-constantReach} max={constantReach} step={0.001}
              onChange={(juliaRe) => setParams({ juliaRe })} />
            <Slider label={text.imaginaryPart.replace("{name}", info.constant)} value={view.params.juliaIm} min={-constantReach} max={constantReach} step={0.001}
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
              <input type="radio" name="palette" value={id} checked={paletteId === id}
                onChange={() => onChange((current) => ({ ...current, paletteId: id }))} />
              <span
                className={styles.swatch}
                style={{ background: `linear-gradient(90deg, ${stops.join(", ")} 78%, ${inside} 78%)` }}
              />
              <span>{text.palettes[id]}</span>
            </label>
          ))}
          <label>
            <input type="radio" name="palette" checked={own}
              onChange={() => {
                const saved = readPreference("own");
                const next = isOwnPalette(saved) ? saved : ownPaletteId(...startingColours(paletteId));
                onChange((current) => ({ ...current, paletteId: next }));
              }} />
            <span className={`${styles.swatch} ${styles.mixed}`} />
            <span>{text.palettes.own}</span>
          </label>
          {own && <OwnColours text={text} paletteId={paletteId} onChange={(next) => onChange((current) => ({ ...current, paletteId: next }))} />}
        </fieldset>
        <label className={styles.check}>
          <input type="checkbox" checked={view.relief}
            onChange={(event) => {
              const relief = event.target.checked;
              onChange((current) => ({ ...current, relief }));
            }} />
          <b>{text.relief}</b>
        </label>
        <div className={styles.iterations}>
          <label className={styles.check}>
            <input type="checkbox" checked={flow !== "off"} onChange={(event) => onFlow(event.target.checked ? "moving" : "off")} />
            <b>{text.flow}</b>
          </label>
          {flow !== "off" && <p className={styles.note}>{text.flowNote}</p>}
        </div>

        <details className={styles.more}>
          <summary>{text.tours}</summary>
          <TourList text={text} onStart={(id) => close(() => onTour(id))()} />
        </details>
        <SavedPlaces text={text} numbers={numbers} view={view} takeThumbnail={takeThumbnail} onOpen={(next) => close(() => onChange(next))()} />

        <dl className={styles.position}>
          <dt>{text.centre}</dt>
          <dd>
            {formatCentre(view.x, view.zoom)}<br />
            {formatCentre(view.y, view.zoom, info.realAxes ? "" : "i")}
          </dd>
          <dt>{text.zoom}</dt>
          <dd>{formatZoom(view.zoom, numbers)}×</dd>
        </dl>
        {view.zoom >= maxZoomFor(view.kind) && (
          <p className={styles.note}>{view.zoom >= DEEP_MAX_ZOOM ? text.deepestExact : text.deepest}</p>
        )}

        {(view.kind === "mandelbrot" || hasPath(view.kind)) && (
          <div className={styles.iterations}>
            {hasPath(view.kind) && (
              <>
                <label className={styles.check}>
                  <input type="checkbox" checked={probing === "path"} onChange={(event) => onProbing(event.target.checked ? "path" : null)} />
                  <b>{text.path}</b>
                </label>
                <p className={styles.note}>{view.zoom < DEEP_FROM ? text.pathNote : text.pathDeep}</p>
                {probing === "path" && view.zoom < DEEP_FROM && <p className={styles.note}>{text.soundNote}</p>}
              </>
            )}
            {view.kind === "mandelbrot" && (
              <>
                <label className={styles.check}>
                  <input type="checkbox" checked={probing === "julia"} onChange={(event) => onProbing(event.target.checked ? "julia" : null)} />
                  <b>{text.preview}</b>
                </label>
                <p className={styles.note}>{text.previewNote}</p>
                <button type="button" className={styles.wide} onClick={() => onChange(juliaOf(toNumber(view.x), toNumber(view.y), view))}>{text.julia}</button>
              </>
            )}
          </div>
        )}

        <div className={styles.iterations}>
          <Slider label={info.levels ? text.levels : text.steps} value={iterationsFor(view)} {...iterationRange(view.kind, view.zoom)} step={info.levels ? 1 : 10}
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

/** The Julia set whose constant is a point of the Mandelbrot set. */
export function juliaOf(x: number, y: number, { paletteId, relief }: Pick<ViewState, "paletteId" | "relief">): ViewState {
  const home = homeView("julia", paletteId);
  const constant = (value: number) => Number(Math.max(-2, Math.min(2, value)).toFixed(6));
  return { ...home, relief, params: { ...home.params, juliaRe: constant(x), juliaIm: constant(y) } };
}

/** The address bar lags slightly behind the view, so build the link afresh. */
function linkTo(view: ViewState): string {
  return `${window.location.origin}${window.location.pathname}?${serialiseView(view, true)}`;
}

/** Opens the device's own share menu. Browsers without one have the copy button. */
function ShareLink({ text, view }: { text: ExplorerText; view: ViewState }) {
  if (!navigator.share) return null;
  const share = async () => {
    try {
      await navigator.share({ title: text.fractals.find(({ slug }) => slug === view.kind)!.full, url: linkTo(view) });
    } catch {
      // Closed without sharing.
    }
  };
  return <button type="button" onClick={share}>{text.share}</button>;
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
    try {
      await navigator.clipboard.writeText(linkTo(view));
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
