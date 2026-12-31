"use client";

import { useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { hasModifier, resetPlace, useHands, useWheel, type Change } from "@/components/chart/moves";
import { useFlight } from "@/components/chart/useFlight";
import { useMapRenderer, type ChartSize } from "@/components/chart/useMapRenderer";
import { RecolouredImage } from "@/components/Recoloured";
import { FRACTALS } from "@/lib/config/fractals";
import { tourView } from "@/lib/config/tours";
import type { RenderStatus } from "@/lib/drawing/MapRenderer";
import type { FractalKind, FractalParams } from "@/lib/fractals";
import type { ExplorerText } from "@/lib/i18n";
import type { Lang } from "@/lib/i18n/languages";
import { IMAGES } from "@/lib/images";
import { fixed } from "@/lib/fixed";
import { DEFAULT_PALETTE } from "@/lib/palettes";
import { onPreferenceChange } from "@/lib/preferences";
import type { Spot } from "@/lib/randomPlace";
import { MIN_ZOOM, homeView, infoFor, maxZoomFor, placeView, zoomAt, type ViewState } from "@/lib/view";
import { askedPanel, preferredColours, readAddress } from "./address";
import { EmbedDialog } from "./dialogs/EmbedDialog";
import { PictureDialog } from "./dialogs/PictureDialog";
import { VideoDialog } from "./dialogs/VideoDialog";
import { FractalMenu } from "./FractalMenu";
import { useAddress } from "./hooks/useAddress";
import { useColourFlow } from "./hooks/useColourFlow";
import { useFollowedPoint } from "./hooks/useFollowedPoint";
import { useFullScreen } from "./hooks/useFullScreen";
import { useToast } from "./hooks/useToast";
import { fractalText } from "./names";
import { Controls } from "./panels/Controls";
import type { Dialog, Panel } from "./panels/types";
import { PointOnChart } from "./PointOnChart";
import { takeThumbnail } from "./thumbnail";
import { TourPanel, type TourStop } from "./Tour";
import styles from "./Explorer.module.css";

/** From this width on there is room for the panel beside the chart. */
const isWide = () => window.matchMedia("(width >= 64rem)").matches;

export function Explorer({ lang, text, numbers }: {
  lang: Lang;
  text: ExplorerText;
  /** The locale to write numbers in. */
  numbers: string;
}) {
  const searchParams = useSearchParams();
  const nameOf = ({ fractal, place }: Spot) => `${text.fractals[fractal].places[place]}, ${text.fractals[fractal].name}`;

  // What is on show.
  const [start] = useState(() => readAddress(searchParams));
  const [view, setView] = useState(start.view);
  const [tour, setTour] = useState(start.tour);
  const [toast, setToast] = useToast(start.spot ? nameOf(start.spot) : "");
  const [panel, setPanel] = useState<Panel | null>(() => askedPanel(searchParams) ?? (isWide() ? "go" : null));
  const [dialog, setDialog] = useState<Dialog | null>(null);
  /** The last settings of somebody's own formula. */
  const typed = useRef<FractalParams | null>(null);

  // The chart.
  const frameRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [size, setSize] = useState<ChartSize>({ width: 4, height: 3 });
  const [status, setStatus] = useState<RenderStatus>("drawing");
  const rendererRef = useMapRenderer(canvasRef, { onStatus: setStatus, onSize: setSize });

  const flight = useFlight();
  /** Any move by hand ends a flight. */
  const move = (next: ViewState | Change) => {
    flight.stop();
    setView(next);
  };
  const hands = useHands(move);
  useWheel(canvasRef, move);
  const point = useFollowedPoint(view);
  const colours = useColourFlow(rendererRef, view.paletteId, setView);
  const screen = useFullScreen(frameRef);

  useAddress(searchParams, view, (query) => {
    const next = readAddress(query);
    setView(next.view);
    setTour(next.tour);
    if (next.spot) setToast(nameOf(next.spot));
    setPanel(askedPanel(query) ?? panel);
  });

  useEffect(() => {
    if (view.kind === "own") typed.current = view.params;
    rendererRef.current?.show(view);
  }, [rendererRef, view]);

  // Somebody chose other colours in the site's settings.
  useEffect(() => {
    let last = preferredColours();
    return onPreferenceChange(() => {
      const paletteId = preferredColours();
      if (paletteId === last) return;
      last = paletteId;
      setView((current) => ({ ...current, paletteId }));
    });
  }, []);

  function goTo(next: TourStop) {
    setToast("");
    setTour(next);
    flight.start(view, { ...tourView(next.id, next.stop, view.paletteId), relief: view.relief }, setView);
  }

  /** Jumps to a place, or to a whole fractal. */
  function visit(kind: FractalKind, id = "") {
    const place = infoFor(kind).places.find((other) => other.id === id);
    const next = place ? placeView(kind, place, place.paletteId ?? view.paletteId) : homeView(kind, view.paletteId);
    // What was typed is still there after a look at another fractal.
    const params = kind === "own" && typed.current ? typed.current : next.params;
    if (kind === "own") setPanel("go");
    setTour(null);
    move({ ...next, params, relief: view.relief });
  }

  /** Any place but the one on show. */
  function surprise() {
    const spots = FRACTALS.flatMap(({ slug, places }, fractal) => places.map((at, place) => ({ slug, at, fractal, place })))
      .filter(({ slug, at }) => slug !== view.kind || fixed(at.x) !== view.x || fixed(at.y) !== view.y);
    const spot = spots[Math.floor(Math.random() * spots.length)];
    visit(spot.slug, spot.at.id);
    setToast(nameOf(spot));
  }

  function openDialog(next: Dialog) {
    colours.hold();
    if (next === "video") flight.stop();
    setDialog(next);
  }

  function enterFull() {
    canvasRef.current?.focus();
    void screen.enter();
  }

  const current = fractalText(text, view.kind);
  const dialogProps = { text, view, shown: size, onClose: () => setDialog(null) };

  return (
    <div ref={frameRef} className={styles.explorer} data-full={screen.full} data-panel={panel ?? ""} data-quiet={screen.quiet}>
      <div className={styles.stage}>
        <div className={styles.chart}>
          <canvas
            ref={canvasRef}
            className={styles.canvas}
            tabIndex={0}
            role="application"
            aria-label={text.chartOf.replace("{name}", current.full)}
            aria-describedby="map-keys"
            {...hands}
            onPointerDown={(event) => {
              hands.onPointerDown(event);
              point.onPress(event);
            }}
            onPointerMove={(event) => {
              if (!hands.onPointerMove(event)) point.onHover(event);
            }}
            onClick={point.onClick}
            onKeyDown={(event) => {
              if (event.key.toLowerCase() !== "f" || hasModifier(event)) return hands.onKeyDown(event);
              event.preventDefault();
              if (screen.full) screen.leave();
              else enterFull();
            }}
          />
          {status === "failed" && <p className={styles.failure} role="alert">{text.failed}</p>}
          <PointOnChart text={text} view={view} size={size} point={point} onOpen={move} />
          <div className={styles.corner}>
            {screen.full ? <button type="button" className={styles.over} onClick={screen.leave}>{text.exitFull}</button> : (
              <FractalMenu text={text} current={view.kind} className={styles.pick} onPick={visit}>
                {view.kind === "own" ? <i aria-hidden="true">f(z)</i>
                  : <RecolouredImage key={view.kind} name={view.kind} src={IMAGES[view.kind]?.src} own={DEFAULT_PALETTE.id} width={800} height={600} alt="" />}
                <span><b>{current.name}</b>{text.change}</span>
              </FractalMenu>
            )}
            <p className={styles.toast} role="status">{toast && <b>{toast}</b>}</p>
            {status === "drawing" && <p className={styles.drawing}>{text.drawing}</p>}
          </div>
          <div className={styles.zoom}>
            <button type="button" aria-label={text.zoomIn} title={text.zoomIn} disabled={view.zoom >= maxZoomFor(view.kind)}
              onClick={() => move((now) => zoomAt(now, 2, 0, 0))}>+</button>
            <button type="button" aria-label={text.zoomOut} title={text.zoomOut} disabled={view.zoom <= MIN_ZOOM}
              onClick={() => move((now) => zoomAt(now, 0.5, 0, 0))}>−</button>
          </div>
          {colours.flow !== "off" && (
            <button type="button" className={`${styles.over} ${styles.flow}`} onClick={() => colours.setFlow(colours.flow === "moving" ? "held" : "moving")}>
              {colours.flow === "moving" ? text.flowHold : text.flowGo}
            </button>
          )}
        </div>
        {tour && <TourPanel text={text} at={tour} onGo={(stop) => goTo({ ...tour, stop })} onEnd={() => setTour(null)} />}
      </div>
      <Controls
        text={text}
        numbers={numbers}
        view={view}
        onChange={move}
        panel={panel}
        onPanel={setPanel}
        uncover={() => {
          if (!isWide()) setPanel(null);
        }}
        flow={colours.flow}
        probing={point.probing}
        actions={{
          reset: () => move(resetPlace),
          surprise,
          fullScreen: enterFull,
          startTour: (id) => goTo({ id, stop: 0 }),
          open: openDialog,
          setFlow: colours.setFlow,
          follow: point.choose,
          takeThumbnail: () => takeThumbnail(canvasRef.current),
        }}
      />
      {dialog === "picture" && <PictureDialog {...dialogProps} />}
      {dialog === "video" && <VideoDialog {...dialogProps} />}
      {dialog === "embed" && <EmbedDialog text={text} lang={lang} view={view} onClose={dialogProps.onClose} />}
    </div>
  );
}
