/** Works out pictures, row by row. Shared by the workers, the scripts for pictures and the tests. No React, no DOM. */
import { ruleOf, type FractalKind, type FractalParams } from "./index.ts";

export interface RenderRequest {
  kind: FractalKind;
  params: FractalParams;
  maxIterations: number;
  /** How deep the view is, whatever the size of the picture. Only for rules that colour by it. */
  zoom: number;
  /** Centre of the whole picture. */
  centerX: number;
  centerY: number;
  /** Size of one pixel on the plane. */
  pixelSize: number;
  width: number;
  height: number;
  /** The rows to compute: rowStart up to, not including, rowEnd. */
  rowStart: number;
  rowEnd: number;
  /** Degrees that the picture is turned clockwise about its centre. */
  angle?: number;
}

/** What a distance to the right, and one upwards, in a turned picture are on the plane: [cos, sin]. Quarter turns are exact. */
export function turnOf(angle = 0): [number, number] {
  const quarters = (((angle / 90) % 4) + 4) % 4;
  if (Number.isInteger(quarters)) return [[1, 0], [0, 1], [-1, 0], [0, -1]][quarters] as [number, number];
  const radians = (angle * Math.PI) / 180;
  return [Math.cos(radians), Math.sin(radians)];
}

export interface RenderedRows {
  values: Float32Array<ArrayBuffer>;
  roots: Uint8Array<ArrayBuffer>;
}

/** Computes a band of rows of a picture. */
export function renderRows(request: RenderRequest): RenderedRows {
  const { kind, params, maxIterations, zoom, centerX, centerY, pixelSize, width, height } = request;
  const rule = ruleOf(kind);
  const rows = request.rowEnd - request.rowStart;
  const values = new Float32Array(width * rows);
  const roots = new Uint8Array(width * rows);
  const [cos, sin] = turnOf(request.angle);
  let i = 0;
  for (let row = request.rowStart; row < request.rowEnd; row++) {
    const up = -(row + 0.5 - height / 2) * pixelSize;
    for (let col = 0; col < width; col++, i++) {
      const right = (col + 0.5 - width / 2) * pixelSize;
      const x = centerX + right * cos - up * sin;
      const y = centerY + right * sin + up * cos;
      if (rule.valueAndRoot) {
        const result = rule.valueAndRoot(x, y, maxIterations, params);
        values[i] = result.value;
        roots[i] = result.root;
      } else {
        values[i] = rule.value(x, y, maxIterations, params, zoom);
      }
    }
  }
  return { values, roots };
}
