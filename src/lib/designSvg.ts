/** Snowflakes and plants as SVG, for pictures made while the site is built. No React, no DOM. */
import { findDress, fitInto, mix } from "./designs.ts";
import { growPlant, plantBounds, plantWidth, type PlantDesign } from "./plant.ts";
import { growSnowflake, snowflakeBounds, type SnowflakeDesign } from "./snowflake.ts";

const short = (value: number) => String(Number(value.toFixed(1)));

function wrap(width: number, height: number, ground: string, content: string): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}"><path fill="${ground}" d="M0 0h${width}v${height}H0z"/>${content}</svg>`;
}

export function snowflakeSvg(design: SnowflakeDesign, width: number, height: number): string {
  const { ground, fill, edge } = findDress(design.colours);
  const { scale, x, y } = fitInto(snowflakeBounds(design), width, height);
  const points = growSnowflake(design, design.steps);
  const corners = Array.from({ length: points.length / 2 }, (_, i) => `${short(points[2 * i] * scale + x)} ${short(points[2 * i + 1] * scale + y)}`);
  return wrap(width, height, ground, `<path fill="${fill}" stroke="${edge}" stroke-width="${short(height / 260)}" stroke-linejoin="round" d="M${corners.join("L")}z"/>`);
}

export function plantSvg(design: PlantDesign, width: number, height: number): string {
  const { ground, stem, tip } = findDress(design.colours);
  const pieces = growPlant(design);
  const { scale, x, y } = fitInto(plantBounds(pieces), width, height);
  const levels = Array.from({ length: design.steps + 1 }, (_, i) => design.steps - i).map((level) => {
    const lines = pieces.filter((piece) => piece.level === level)
      .map(({ x1, y1, x2, y2 }) => `M${short(x1 * scale + x)} ${short(y1 * scale + y)}L${short(x2 * scale + x)} ${short(y2 * scale + y)}`).join("");
    return lines && `<path fill="none" stroke="${mix(stem, tip, level / design.steps)}" stroke-width="${Math.max(0.6, plantWidth(design, level) * scale).toFixed(2)}" stroke-linecap="round" d="${lines}"/>`;
  });
  return wrap(width, height, ground, levels.join(""));
}
