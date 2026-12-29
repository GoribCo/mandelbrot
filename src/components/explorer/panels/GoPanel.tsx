import { hasPath } from "@/lib/fractals/path";
import type { FractalParams } from "@/lib/fractals";
import { toNumber } from "@/lib/fixed";
import { numberSettings } from "@/lib/settings";
import { DEEP_FROM, DEEP_MAX_ZOOM, homeView, infoFor, iterationRange, iterationsFor, juliaOf, maxZoomFor } from "@/lib/view";
import { formatCentre, formatZoom } from "../format";
import type { Probing } from "../hooks/useFollowedPoint";
import { fractalText } from "../names";
import { TourList } from "../Tour";
import { OwnFormula } from "./OwnFormula";
import { SavedPlaces } from "./SavedPlaces";
import { Slider } from "./Slider";
import type { PanelProps } from "./types";
import styles from "@/components/explorer/Explorer.module.css";

type GoPanelProps = PanelProps & {
  /** The locale to write numbers in. */
  numbers: string;
  probing: Probing | null;
  /** Gives the chart its room back, where the panel takes much of it, for something that happens there. */
  uncover: () => void;
};

/** Where to go, and the numbers of the formula. */
export function GoPanel(props: GoPanelProps) {
  const { text, view, numbers, onChange, actions, uncover } = props;
  const setParams = (params: Partial<FractalParams>) => onChange((current) => ({ ...current, params: { ...current.params, ...params } }));
  return (
    <>
      {view.kind === "own" && (
        <OwnFormula text={text} params={view.params} onChange={setParams}
          onExample={(params) => {
            uncover();
            onChange((current) => {
              const home = homeView("own", current.paletteId);
              return { ...home, relief: current.relief, params: { ...home.params, ...params } };
            });
          }} />
      )}
      <div className={styles.buttons}>
        <button type="button" onClick={() => {
          uncover();
          actions.surprise();
        }}>{text.surprise}</button>
        <button type="button" onClick={actions.reset}>{text.showAll}</button>
        <button type="button" onClick={() => {
          uncover();
          actions.fullScreen();
        }}>{text.full}</button>
      </div>

      <Settings {...props} setParams={setParams} />

      <details className={styles.more}>
        <summary>{text.tours}</summary>
        <TourList text={text} onStart={(id) => {
          uncover();
          actions.startTour(id);
        }} />
      </details>
      <SavedPlaces text={text} numbers={numbers} view={view} takeThumbnail={actions.takeThumbnail} onOpen={(next) => {
        uncover();
        onChange(next);
      }} />
      {(view.kind === "mandelbrot" || hasPath(view.kind)) && <Follow {...props} />}
      <Detail {...props} />
    </>
  );
}

/** The numbers of the formula that can be changed. */
function Settings({ text, view, setParams }: GoPanelProps & { setParams: (params: Partial<FractalParams>) => void }) {
  const info = infoFor(view.kind);
  return (
    <>
      {numberSettings(info, view.params).map(({ param, min, max, step, label }) => (
        <Slider key={param} min={min} max={max} step={step} label={label ? text[label.text].replace("{name}", label.name) : (fractalText(text, view.kind).power ?? "")}
          value={view.params[param]} onChange={(value) => setParams({ [param]: value })} />
      ))}
      {info.sequences && (
        <label className={styles.field}>
          <span>{text.order}</span>
          <select value={view.params.sequence} onChange={(event) => setParams({ sequence: event.target.value })}>
            {info.sequences.map((sequence) => <option key={sequence}>{sequence}</option>)}
          </select>
        </label>
      )}
    </>
  );
}

/** What to show of the point under the mouse. */
function Follow({ text, view, probing, onChange, actions }: GoPanelProps) {
  return (
    <details className={styles.more}>
      <summary>{text.follow}</summary>
      <div className={styles.group}>
        {hasPath(view.kind) && (
          <>
            <label className={styles.check}>
              <input type="checkbox" checked={probing === "path"} onChange={(event) => actions.follow(event.target.checked ? "path" : null)} />
              <b>{text.path}</b>
            </label>
            <p className={styles.note}>{view.zoom < DEEP_FROM ? text.pathNote : text.pathDeep}</p>
            {probing === "path" && view.zoom < DEEP_FROM && <p className={styles.note}>{text.soundNote}</p>}
          </>
        )}
        {view.kind === "mandelbrot" && (
          <>
            <label className={styles.check}>
              <input type="checkbox" checked={probing === "julia"} onChange={(event) => actions.follow(event.target.checked ? "julia" : null)} />
              <b>{text.preview}</b>
            </label>
            <p className={styles.note}>{text.previewNote}</p>
            <button type="button" className={styles.wide} onClick={() => onChange(juliaOf(toNumber(view.x), toNumber(view.y), view))}>{text.julia}</button>
          </>
        )}
      </div>
    </details>
  );
}

/** Where the chart is, and how many steps it takes. */
function Detail({ text, view, numbers, onChange }: GoPanelProps) {
  const info = infoFor(view.kind);
  return (
    <details className={styles.more}>
      <summary>{text.detail}</summary>
      <div className={styles.group}>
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
      </div>
    </details>
  );
}
