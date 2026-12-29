import { findDress, fitInto, mix, type Bounds } from "@/lib/designs";
import { plantWidth, type Piece, type PlantDesign } from "@/lib/plant";
import { growSnowflake, type SnowflakeDesign } from "@/lib/snowflake";

/** Draws a picture of any size. The one on the page and the one to save are the same. */
export type Paint = (context: CanvasRenderingContext2D, width: number, height: number) => void;

function ground(context: CanvasRenderingContext2D, width: number, height: number, colours: string) {
  const dress = findDress(colours);
  context.fillStyle = dress.ground;
  context.fillRect(0, 0, width, height);
  return dress;
}

/** `steps` may be between two whole numbers, while it grows. */
export function paintSnowflake(design: SnowflakeDesign, steps: number, bounds: Bounds): Paint {
  const points = growSnowflake(design, steps);
  return (context, width, height) => {
    const { fill, edge } = ground(context, width, height, design.colours);
    const { scale, x, y } = fitInto(bounds, width, height);
    context.beginPath();
    for (let i = 0; i < points.length; i += 2) context.lineTo(points[i] * scale + x, points[i + 1] * scale + y);
    if (design.base !== "line") {
      context.closePath();
      context.fillStyle = fill;
      context.fill();
    }
    context.strokeStyle = edge;
    context.lineWidth = Math.min(width, height) / 400;
    context.lineJoin = "round";
    context.lineCap = "round";
    context.stroke();
  };
}

/** `grown` goes from 0 to 1. */
export function paintPlant(design: PlantDesign, pieces: readonly Piece[], grown: number, bounds: Bounds): Paint {
  return (context, width, height) => {
    const { stem, tip } = ground(context, width, height, design.colours);
    const { scale, x, y } = fitInto(bounds, width, height);
    context.lineCap = "round";
    // The thin ends first, so that the stem lies over them.
    for (let level = design.steps; level >= 0; level--) {
      context.beginPath();
      for (const { x1, y1, x2, y2, level: own, from, to } of pieces) {
        if (own !== level || (from >= grown && grown < 1)) continue;
        const part = grown >= to ? 1 : (grown - from) / (to - from);
        context.moveTo(x1 * scale + x, y1 * scale + y);
        context.lineTo((x1 + (x2 - x1) * part) * scale + x, (y1 + (y2 - y1) * part) * scale + y);
      }
      context.strokeStyle = mix(stem, tip, level / design.steps);
      context.lineWidth = Math.max(Math.min(width, height) / 900, plantWidth(design, level) * scale);
      context.stroke();
    }
  };
}
