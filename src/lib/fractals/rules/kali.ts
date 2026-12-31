import type { FractalRule } from "../types.ts";

/** How much each step counts next to its neighbour that counts more. */
const FADE = 0.9;
/** How many steps later the detail of the next doubling of the zoom shows, for most constants. */
const PER_DOUBLING = 2.6;
/** Square root of the largest value that a point can have. */
const KALI_DEPTH = 9;

/** The step that counts most at a zoom. */
const mostAt = (zoom: number) => PER_DOUBLING * Math.log2(Math.max(zoom, 1));

/**
 * Kali: z -> (|Re z| + i |Im z|) / |z|² + c, starting from z. Nothing escapes: small values are thrown out and large
 * ones pulled in. So the colour is an average over the steps of how far the size of z jumps, e^(-1/jump), from 0 for
 * none to 1 for a huge one. At zoom 1 the first step counts most. Further in, the first steps are the same all over
 * the chart, so the weight moves on to the ones that tell its points apart. Else deep zooms would be all one colour.
 */
export function kali(zx: number, zy: number, cx: number, cy: number, steps: number, zoom = 1): number {
  const most = mostAt(zoom);
  let sum = 0;
  let total = 0;
  let size = Math.sqrt(zx * zx + zy * zy);
  for (let n = 0; n < steps; n++) {
    // Zero itself goes as far out as its neighbours do.
    const m = Math.max(size * size, 1e-30);
    zx = Math.abs(zx) / m + cx;
    zy = Math.abs(zy) / m + cy;
    const next = Math.sqrt(zx * zx + zy * zy);
    const weight = FADE ** Math.abs(n - most);
    sum += weight * Math.exp(-1 / Math.max(Math.abs(next - size), 1e-9));
    total += weight;
    size = next;
  }
  return (KALI_DEPTH * (sum / total)) ** 2;
}

export const kaliRule: FractalRule = {
  value: (x, y, maxIterations, { juliaRe, juliaIm }, zoom) => kali(x, y, juliaRe, juliaIm, maxIterations, zoom),
  gpu: `
float value(vec2 p) {
  vec2 z = p;
  float sum = 0.0;
  float total = 0.0;
  float most = ${PER_DOUBLING} * log2(max(uZoom, 1.0));
  float size = length(z);
  for (int n = 0; n < uLimit; n++) {
    z = abs(z) / max(size * size, 1e-30) + uConstant;
    float next = length(z);
    float weight = pow(${FADE}, abs(float(n) - most));
    sum += weight * exp(-1.0 / max(abs(next - size), 1e-9));
    total += weight;
    size = next;
  }
  float depth = ${KALI_DEPTH}.0 * sum / total;
  return depth * depth;
}`,
};
