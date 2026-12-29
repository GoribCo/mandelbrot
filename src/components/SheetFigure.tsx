import { MAP_POINTS, type Sheet } from "@/lib/config/sheets";
import { UI, fill, fractalIn } from "@/lib/i18n";
import type { Lang } from "@/lib/i18n/languages";
import { carpetPath, kochPath } from "@/lib/figures";
import { pictureNamed } from "@/lib/pictures";
import { pixelSizeFor } from "@/lib/view";
import { ChartFrame } from "./ChartFrame";
import { Picture } from "./Picture";
import styles from "@/components/views/sheet.module.css";

/** Pictures that a printer must have before the page is scrolled to them. */
const READY = { loading: "eager" } as const;

/** The picture that the tasks of a sheet are about. */
export function SheetFigure({ lang, figure }: { lang: Lang; figure: NonNullable<Sheet["figure"]> }) {
  const { classroom, controls, fractal: words } = UI[lang];
  if (figure === "map") return <NumberMap lang={lang} />;
  if (figure === "zoom") {
    return (
      <div className={styles.steps} data-count="3">
        {([["mandelbrot", "1"], ["mandelbrot-seahorse-valley", "400"], ["mandelbrot-spiral-island", "40 000"]] as const).map(([name, zoom]) => (
          <figure key={name}>
            <Picture name={name} alt="" {...READY} />
            <figcaption>{controls.zoom} {zoom}</figcaption>
          </figure>
        ))}
      </div>
    );
  }
  const name = fractalIn(lang, figure === "carpet" ? "sierpinski-carpet" : "koch-snowflake")!.full;
  return (
    <div className={styles.steps} data-count="4" role="img" aria-label={fill(words.whole, { name })}>
      {[0, 1, 2, 3].map((step) => (
        <figure key={step}>
          <svg viewBox={figure === "carpet" ? "0 0 27 27" : "-1.05 -1.05 2.1 2.1"} aria-hidden="true">
            <path d={figure === "carpet" ? carpetPath(step) : kochPath(step)} className={figure === "carpet" ? styles.solid : styles.outline} />
          </svg>
          <figcaption>{fill(classroom.picture, { number: String(step) })}</figcaption>
        </figure>
      ))}
    </div>
  );
}

/** The Mandelbrot set with points to find. */
function NumberMap({ lang }: { lang: Lang }) {
  const { home, full } = fractalIn(lang, "mandelbrot")!;
  const { width, height } = pictureNamed("mandelbrot");
  const pixel = pixelSizeFor({ kind: "mandelbrot", zoom: 1 }, width, height);
  const range = {
    left: home.x - (width / 2) * pixel, right: home.x + (width / 2) * pixel,
    bottom: home.y - (height / 2) * pixel, top: home.y + (height / 2) * pixel,
  };
  return (
    <ChartFrame range={range} realAxes className={styles.map}>
      <Picture name="mandelbrot" alt={fill(UI[lang].fractal.whole, { name: full })} {...READY} />
      {MAP_POINTS.map(([name, x, y]) => (
        <b key={name} className={styles.point} style={{
          left: `${((x - range.left) / (range.right - range.left)) * 100}%`,
          top: `${((range.top - y) / (range.top - range.bottom)) * 100}%`,
        }}>{name}</b>
      ))}
    </ChartFrame>
  );
}

/** Something to draw in. With `solved`, what it should look like, if that can be shown. */
export function DrawingSpace({ kind, solved = false }: { kind: "grid" | "plane" | "line" | "box"; solved?: boolean }) {
  if (kind === "box") return solved ? null : <div className={styles.box} />;
  if (kind === "grid") {
    const lines = Array.from({ length: 10 }, (_, i) => i * 3);
    return (
      <svg viewBox="-0.2 -0.2 27.4 27.4" className={styles.grid} aria-hidden="true">
        {solved && <path d={carpetPath(2)} className={styles.solid} />}
        {lines.map((at) => <path key={at} d={`M${at} 0V27M0 ${at}H27`} className={at % 9 ? styles.thin : styles.thick} />)}
      </svg>
    );
  }
  if (solved) return null;
  if (kind === "line") {
    return (
      <svg viewBox="-3.4 -0.35 5.8 0.85" className={styles.numberLine} aria-hidden="true">
        <path d="M-3.3 0H2.3" className={styles.thick} />
        {[-3, -2, -1, 0, 1, 2].map((x) => (
          <g key={x}>
            <path d={`M${x} -0.09V0.09`} className={styles.thick} />
            <text x={x} y="0.36">{String(x).replace("-", "−")}</text>
          </g>
        ))}
      </svg>
    );
  }
  return (
    <svg viewBox="-2.4 -2.2 4.8 4.4" className={styles.plane} aria-hidden="true">
      {[-2, -1.5, -1, -0.5, 0, 0.5, 1, 1.5, 2].map((at) => (
        <path key={at} d={`M${at} -2V2M-2 ${at}H2`} className={at ? styles.thin : styles.thick} />
      ))}
      {[-2, -1, 1, 2].map((at) => (
        <g key={at}>
          <text x={at} y="0.32">{String(at).replace("-", "−")}</text>
          <text x="0.24" y={-at + 0.09}>{`${at < 0 ? "−" : ""}${Math.abs(at) === 1 ? "" : 2}i`}</text>
        </g>
      ))}
    </svg>
  );
}
