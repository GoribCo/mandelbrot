"use client";

import { useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { ChartFrame } from "@/components/ChartFrame";
import { FRACTALS } from "@/config/fractals";
import { findTour, tourView } from "@/config/tours";
import { planFlight } from "@/lib/flight";
import { fixed, toNumber, type Fixed } from "@/lib/fixed";
import { followPoint, hasPath } from "@/lib/pointPath";
import { DEEP_FROM, homeView, infoFor, iterationsFor, parseView, pixelSizeFor, serialiseView, type ViewState } from "@/lib/view";
import type { ExplorerText } from "@/i18n";
import type { Lang } from "@/i18n/languages";
import { onPreferenceChange, readPreference } from "@/lib/preferences";
import { DEFAULT_PALETTE, movedPaletteId, stillPaletteId } from "@/lib/palettes";
import { Controls } from "./Controls";
import { EmbedDialog } from "./EmbedDialog";
import { JuliaPreview } from "./JuliaPreview";
import { MapRenderer, type RenderStatus } from "./MapRenderer";
import { followSize, keyMove, resetPlace, usePointers, wheelFactor, zoomAround, type Point } from "./moves";
import { PathOnChart, PathPanel } from "./PathOfPoint";
import { PictureDialog } from "./PictureDialog";
import { VideoDialog } from "./VideoDialog";
import { TourPanel, type TourStop } from "./Tour";
import { usePointSound } from "./usePointSound";
import styles from "./Explorer.module.css";

const URL_DELAY_MS = 250;
const TOAST_MS = 5000;
/** In full screen, the button to leave fades after this long. */
const QUIET_MS = 2500;
/** Closer in than this, most paths lead out of the chart, so they get a drawing of their own. */
const PATH_ON_CHART = 3;
/** A press that moves less than this is a click. */
const CLICK_PIXELS = 5;

export type Probing = "julia" | "path";
/** Whether the colours move. Once held, they stay where they are. */
export type ColourFlow = "off" | "moving" | "held";

/** The colours chosen in the site's settings, for addresses that name none. */
const preferredColours = () => readPreference("colours") || DEFAULT_PALETTE.id;

/** An address can name a view, or a tour to start. */
function readAddress(query: URLSearchParams): { view: ViewState; tour: TourStop | null } {
  const id = findTour(query.get("tour"));
  if (id) return { view: tourView(id, 0, preferredColours()), tour: { id, stop: 0 } };
  return { view: parseView(query, preferredColours()), tour: null };
}

export function Explorer({ lang, text, numbers }: { lang: Lang; text: ExplorerText; numbers: string }) {
  const searchParams = useSearchParams();
  const query = searchParams.toString();
  const [start] = useState(() => readAddress(searchParams));
  const [view, setView] = useState(start.view);
  const [tour, setTour] = useState(start.tour);
  const [toast, setToast] = useState("");
  const [picture, setPicture] = useState(false);
  const [video, setVideo] = useState(false);
  const [embed, setEmbed] = useState(false);
  const [full, setFull] = useState(false);
  const [quiet, setQuiet] = useState(false);
  const [chosenFlow, setFlow] = useState<ColourFlow>("off");
  /** A link or a saved place can come with colours that were held. */
  const flow = chosenFlow === "off" && view.paletteId !== stillPaletteId(view.paletteId) ? "held" : chosenFlow;
  /** What to show of a point of the chart. */
  const [probing, setProbing] = useState<Probing | null>(null);
  /** The point itself, or null for the centre. */
  const [probe, setProbe] = useState<{ x: Fixed; y: Fixed; held: boolean } | null>(null);
  const frameRef = useRef<HTMLDivElement>(null);
  const flight = useRef(0);
  const pressed = useRef<Point>({ x: 0, y: 0 });
  const [seenQuery, setSeenQuery] = useState(query);
  const [writtenQuery, setWrittenQuery] = useState(query);
  const [size, setSize] = useState({ width: 4, height: 3 });
  const [status, setStatus] = useState<RenderStatus>("drawing");
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const rendererRef = useRef<MapRenderer | null>(null);
  const pointers = usePointers();
  const pathing = probing === "path" && hasPath(view.kind) && view.zoom < DEEP_FROM;
  const sound = usePointSound(pathing);

  // A link on this page changed the address. Ignore changes this component made.
  if (query !== seenQuery) {
    setSeenQuery(query);
    if (query !== writtenQuery) {
      setWrittenQuery(query);
      const next = readAddress(searchParams);
      setView(next.view);
      setTour(next.tour);
    }
  }

  /** Any move by hand ends a flight. */
  const move = (next: ViewState | ((current: ViewState) => ViewState)) => {
    cancelAnimationFrame(flight.current);
    setView(next);
  };

  /** Travels to a view, or jumps there if there is no way or the visitor wants less motion. */
  function flyTo(to: ViewState) {
    cancelAnimationFrame(flight.current);
    const plan = window.matchMedia("(prefers-reduced-motion: reduce)").matches ? null : planFlight(view, to);
    if (!plan) return setView(to);
    let began: number | undefined;
    const step = (now: number) => {
      began ??= now;
      const t = Math.min(1, (now - began) / plan.ms);
      setView(plan.at(t));
      if (t < 1) flight.current = requestAnimationFrame(step);
    };
    flight.current = requestAnimationFrame(step);
  }

  function goTo(next: TourStop) {
    setToast("");
    setTour(next);
    flyTo({ ...tourView(next.id, next.stop, view.paletteId), relief: view.relief });
  }

  function surprise() {
    const places = FRACTALS.flatMap(({ slug, places }, f) => places.map((place, i) => ({ slug, place, f, i })))
      .filter(({ slug, place }) => slug !== view.kind || fixed(place.x) !== view.x || fixed(place.y) !== view.y);
    const { slug, place, f, i } = places[Math.floor(Math.random() * places.length)];
    const home = homeView(slug, place.paletteId ?? view.paletteId);
    setTour(null);
    move({ ...home, relief: view.relief, x: fixed(place.x), y: fixed(place.y), zoom: place.zoom, params: { ...home.params, ...place.params } });
    setToast(`${text.fractals[f].places[i]}, ${text.fractals[f].name}`);
  }

  function setColourFlow(next: ColourFlow) {
    const renderer = rendererRef.current;
    if (!renderer || next === flow) return;
    setFlow(next);
    if (next === "moving") return renderer.moveColours();
    const shift = renderer.holdColours();
    setView((current) => ({ ...current, paletteId: next === "held" ? movedPaletteId(current.paletteId, shift) : stillPaletteId(current.paletteId) }));
  }

  /** Holds moving colours, so that what is saved looks like what was seen. */
  function holdColours() {
    if (flow === "moving") setColourFlow("held");
  }

  async function enterFull() {
    setFull(true);
    canvasRef.current?.focus();
    try {
      await frameRef.current?.requestFullscreen({ navigationUI: "hide" });
    } catch {
      // Not on iPhones. The chart still covers the page.
    }
  }

  function leaveFull() {
    setFull(false);
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
  }

  /** A small picture of the middle of the chart. */
  function takeThumbnail(): string {
    const chart = canvasRef.current;
    const small = document.createElement("canvas");
    small.width = 160;
    small.height = 120;
    if (!chart) return "";
    const scale = Math.max(160 / chart.width, 120 / chart.height);
    const context = small.getContext("2d")!;
    context.imageSmoothingQuality = "high";
    context.drawImage(chart, (160 - chart.width * scale) / 2, (120 - chart.height * scale) / 2, chart.width * scale, chart.height * scale);
    return small.toDataURL("image/jpeg", 0.8);
  }

  useEffect(() => () => cancelAnimationFrame(flight.current), []);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(""), TOAST_MS);
    return () => clearTimeout(timer);
  }, [toast]);

  useEffect(() => {
    if (!full) return;
    let timer = setTimeout(() => setQuiet(true), QUIET_MS);
    const wake = () => {
      clearTimeout(timer);
      setQuiet(false);
      timer = setTimeout(() => setQuiet(true), QUIET_MS);
    };
    // The browser leaves full screen by itself on Escape.
    const onChange = () => {
      if (!document.fullscreenElement) setFull(false);
    };
    const onKey = (event: KeyboardEvent) => {
      wake();
      if (event.key === "Escape") setFull(false);
    };
    window.addEventListener("pointermove", wake);
    window.addEventListener("pointerdown", wake);
    window.addEventListener("keydown", onKey);
    document.addEventListener("fullscreenchange", onChange);
    return () => {
      clearTimeout(timer);
      setQuiet(false);
      window.removeEventListener("pointermove", wake);
      window.removeEventListener("pointerdown", wake);
      window.removeEventListener("keydown", onKey);
      document.removeEventListener("fullscreenchange", onChange);
    };
  }, [full]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const renderer = new MapRenderer(canvas, setStatus);
    rendererRef.current = renderer;
    const observer = followSize(canvas, renderer, setSize);
    const onWheel = (event: WheelEvent) => {
      event.preventDefault();
      const factor = wheelFactor(event);
      const at = { x: event.clientX, y: event.clientY };
      const box = canvas.getBoundingClientRect();
      if (!box.width || !box.height) return;
      cancelAnimationFrame(flight.current);
      setView((current) => zoomAround(current, factor, at, box));
    };
    canvas.addEventListener("wheel", onWheel, { passive: false });
    return () => {
      canvas.removeEventListener("wheel", onWheel);
      observer.disconnect();
      renderer.dispose();
      rendererRef.current = null;
    };
  }, []);

  useEffect(() => {
    let last = preferredColours();
    return onPreferenceChange(() => {
      const paletteId = preferredColours();
      if (paletteId === last) return;
      last = paletteId;
      setView((current) => ({ ...current, paletteId }));
    });
  }, []);

  useEffect(() => {
    rendererRef.current?.show(view);
  }, [view]);

  useEffect(() => {
    const timer = setTimeout(() => {
      const next = serialiseView(view, true);
      setWrittenQuery(next);
      window.history.replaceState(null, "", `?${next}`);
    }, URL_DELAY_MS);
    return () => clearTimeout(timer);
  }, [view]);

  function onPointerDown(event: React.PointerEvent<HTMLCanvasElement>) {
    if (event.button !== 0) return;
    pointers.down(event);
    pressed.current = { x: event.clientX, y: event.clientY };
  }

  function pointAt(event: React.MouseEvent<HTMLCanvasElement>): { x: Fixed; y: Fixed } {
    const box = event.currentTarget.getBoundingClientRect();
    const pixel = pixelSizeFor(view, box.width, box.height);
    return {
      x: view.x + fixed((event.clientX - box.left - box.width / 2) * pixel),
      y: view.y - fixed((event.clientY - box.top - box.height / 2) * pixel),
    };
  }

  /** While a point is followed, a click holds the point, or lets go of it. */
  function onClick(event: React.MouseEvent<HTMLCanvasElement>) {
    if (!previewing && !pathing) return;
    if (Math.hypot(event.clientX - pressed.current.x, event.clientY - pressed.current.y) > CLICK_PIXELS) return;
    const touch = (event.nativeEvent as PointerEvent).pointerType === "touch";
    const point = pointAt(event);
    const held = touch || !probe?.held;
    setProbe({ ...point, held });
    if (!pathing || !sound.on) return;
    if (held) sound.play(followPoint(view.kind, toNumber(point.x), toNumber(point.y), view.params, iterationsFor(view)));
    else sound.stop();
  }

  function onPointerMove(event: React.PointerEvent<HTMLCanvasElement>) {
    const drag = pointers.drag(event);
    if (drag) return move(drag);
    if ((previewing || pathing) && !probe?.held && event.pointerType === "mouse") setProbe({ ...pointAt(event), held: false });
  }

  function onPointerEnd(event: React.PointerEvent<HTMLCanvasElement>) {
    pointers.up(event);
  }

  function onKeyDown(event: React.KeyboardEvent<HTMLCanvasElement>) {
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    if (!event.currentTarget.clientWidth || !event.currentTarget.clientHeight) return;
    if (event.key.toLowerCase() === "f") {
      event.preventDefault();
      return full ? leaveFull() : void enterFull();
    }
    const box = event.currentTarget.getBoundingClientRect();
    const action = keyMove(event.key, box);
    if (!action) return;
    event.preventDefault();
    move(action);
  }

  const previewing = probing === "julia" && view.kind === "mandelbrot";
  const { x: probeX, y: probeY } = probe ?? view;
  const pixel = pixelSizeFor(view, size.width, size.height);
  const area = { x: view.x, y: view.y, width: size.width * pixel, height: size.height * pixel };
  const pointX = toNumber(probeX);
  const pointY = toNumber(probeY);
  const path = pathing ? followPoint(view.kind, pointX, pointY, view.params, iterationsFor(view)) : null;
  /** A held point starts its drawing afresh, which plays its path. */
  const pathKey = probe?.held ? `${pointX} ${pointY}` : "";
  const pathOnChart = view.zoom <= PATH_ON_CHART;

  return (
    <div ref={frameRef} className={styles.explorer} data-full={full} data-quiet={quiet}>
      <div className={styles.stage}>
        <ChartFrame
          area={area}
          columns={Math.max(3, size.width / 130)}
          rows={Math.max(3, size.height / 110)}
          realAxes={infoFor(view.kind).realAxes}
          className={styles.chart}
        >
          <canvas
            ref={canvasRef}
            className={styles.canvas}
            tabIndex={0}
            role="application"
            aria-label={text.chartOf.replace("{name}", text.fractals.find(({ slug }) => slug === view.kind)!.full)}
            aria-describedby="map-keys"
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerEnd}
            onPointerCancel={onPointerEnd}
            onClick={onClick}
            onDoubleClick={(event) => {
              const at = { x: event.clientX, y: event.clientY };
              const box = event.currentTarget.getBoundingClientRect();
              move((current) => zoomAround(current, 2.5, at, box));
            }}
            onKeyDown={onKeyDown}
          />
          {status === "failed" && (
            <p className={styles.failure} role="alert">
              {text.failed}
            </p>
          )}
          {path && pathOnChart && (
            <PathOnChart key={pathKey} path={path} playing={probe?.held ?? false} sounding={sound.point} place={([x, y]) => [
              (x - toNumber(view.x)) / pixel + size.width / 2,
              (toNumber(view.y) - y) / pixel + size.height / 2,
            ]} />
          )}
          {(previewing || pathing) && (
            <>
              <i className={styles.probe} style={{
                left: `${50 + (toNumber(probeX - area.x) / area.width) * 100}%`,
                top: `${50 - (toNumber(probeY - area.y) / area.height) * 100}%`,
              }} />
              {previewing && <JuliaPreview text={text} x={pointX} y={pointY} paletteId={view.paletteId} relief={view.relief} onOpen={move} />}
              {path && <PathPanel key={pathKey} text={text} x={pointX} y={pointY} path={path} plot={!pathOnChart} playing={probe?.held ?? false}
                sounding={sound.point} soundOn={sound.on} onSound={() => sound.toggle(path)} />}
            </>
          )}
          <p className={styles.toast} role="status">{toast && <b>{toast}</b>}</p>
          {flow !== "off" && (
            <button type="button" className={styles.flow} onClick={() => setColourFlow(flow === "moving" ? "held" : "moving")}>
              {flow === "moving" ? text.flowHold : text.flowGo}
            </button>
          )}
          {full && <button type="button" className={styles.leave} onClick={leaveFull}>{text.exitFull}</button>}
        </ChartFrame>
        {tour && <TourPanel text={text} at={tour} onGo={(stop) => goTo({ ...tour, stop })} onEnd={() => setTour(null)} />}
      </div>
      <Controls text={text} numbers={numbers} view={view} drawing={status === "drawing"} onChange={move} onReset={() => move(resetPlace)}
        onSurprise={surprise}
        flow={flow}
        onFlow={setColourFlow}
        onPicture={() => {
          holdColours();
          setPicture(true);
        }}
        onVideo={() => {
          holdColours();
          cancelAnimationFrame(flight.current);
          setVideo(true);
        }}
        onEmbed={() => {
          holdColours();
          setEmbed(true);
        }}
        onFull={enterFull}
        onTour={(id) => goTo({ id, stop: 0 })}
        probing={probing}
        onProbing={(next) => {
          setProbing(next);
          setProbe(null);
        }}
        takeThumbnail={takeThumbnail} />
      {picture && <PictureDialog text={text} view={view} shown={size} onClose={() => setPicture(false)} />}
      {embed && <EmbedDialog text={text} lang={lang} view={view} onClose={() => setEmbed(false)} />}
      {video && <VideoDialog text={text} view={view} shown={size} onClose={() => setVideo(false)} />}
    </div>
  );
}
