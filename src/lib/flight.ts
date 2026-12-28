/** A smooth way from one view to another. No React, no DOM. */
import { fixed, toNumber } from "./fixed.ts";
import { MAX_ZOOM, pixelSizeFor, type ViewState } from "./view.ts";

/** How strongly a long trip zooms out on the way. */
const RHO = 1.4;

export interface Flight {
  /** How long the trip should take. */
  ms: number;
  /** The view at a moment from 0 to 1. */
  at(t: number): ViewState;
}

const mix = (from: number, to: number, t: number) => from + (to - from) * t;

/**
 * The path of van Wijk and Nuij, "Smooth and efficient zooming and panning" (2003): it zooms out,
 * across and in so that the picture seems to move at one speed. The constant of a Julia set
 * changes evenly on the way. Between different fractals there is no way, so the result is null.
 */
export function planFlight(from: ViewState, to: ViewState): Flight | null {
  if (from.kind !== to.kind) return null;
  const w0 = pixelSizeFor(from, 1, 1);
  const w1 = pixelSizeFor(to, 1, 1);
  const dx = toNumber(to.x - from.x);
  const dy = toNumber(to.y - from.y);
  const distance = Math.hypot(dx, dy);

  let length: number;
  /** Shares of the distance covered and left, and the width in view. Deep down, 1 - covered would lose the rest. */
  let path: (t: number) => [covered: number, left: number, width: number];
  if (distance < 1e-6 * Math.min(w0, w1)) {
    length = Math.abs(Math.log(w1 / w0)) / RHO;
    path = (t) => [t, 1 - t, w0 * (w1 / w0) ** t];
  } else {
    const rho2 = RHO * RHO;
    const b0 = (w1 * w1 - w0 * w0 + rho2 * rho2 * distance * distance) / (2 * w0 * rho2 * distance);
    const b1 = (w1 * w1 - w0 * w0 - rho2 * rho2 * distance * distance) / (2 * w1 * rho2 * distance);
    const r0 = -Math.asinh(b0);
    const r1 = -Math.asinh(b1);
    length = (r1 - r0) / RHO;
    path = (t) => {
      const r = RHO * length * t + r0;
      const scale = w0 / rho2 / distance / Math.cosh(r);
      return [
        scale * Math.sinh(r - r0),
        scale * Math.sinh(r1 - r) * (Math.cosh(r0) / Math.cosh(r1)),
        (w0 * Math.cosh(r0)) / Math.cosh(r),
      ];
    };
  }
  const turns = Math.hypot(to.params.juliaRe - from.params.juliaRe, to.params.juliaIm - from.params.juliaIm);
  return {
    ms: Math.min(Math.max(from.zoom, to.zoom) > MAX_ZOOM ? 14000 : 7000, Math.max(turns > 0 ? 2500 : 600, length * 750)),
    at(t) {
      if (t <= 0) return from;
      if (t >= 1) return to;
      const eased = t * t * (3 - 2 * t);
      const [covered, left, width] = path(eased);
      return {
        ...to,
        // From the nearer end, where the picture is smaller and the digits count.
        x: covered < left ? from.x + fixed(dx * covered) : to.x - fixed(dx * left),
        y: covered < left ? from.y + fixed(dy * covered) : to.y - fixed(dy * left),
        zoom: (to.zoom * w1) / width,
        iterations: null,
        params: {
          ...to.params,
          juliaRe: mix(from.params.juliaRe, to.params.juliaRe, eased),
          juliaIm: mix(from.params.juliaIm, to.params.juliaIm, eased),
        },
      };
    },
  };
}
