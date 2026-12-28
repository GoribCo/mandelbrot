/** The way of a zoom video, from the whole fractal to a view. No React, no DOM. */
import { fixed, toNumber } from "./fixed.ts";
import { homeView, pixelSizeFor, type ViewState } from "./view.ts";

interface Size {
  width: number;
  height: number;
}

export interface ZoomPath {
  /** How much deeper each picture is than the one before. */
  step: number;
  /** From the outside in. The last is the end of the video. */
  pictures: number;
  pictureView(index: number): ViewState;
  /** How many times the zoom doubles in a second, on average. */
  pace: number;
  frames: number;
  /** The picture that fills a frame, and how much larger it is shown, from 1 up to `step`. */
  frame(index: number): { picture: number; scale: number };
  /** The point that stays still in every frame, in pixels right of and below the centre. */
  still: { x: number; y: number };
}

/** Past this many doublings a second, nobody can see fine detail go by, so half the pictures will do. */
const FAST = 6;
/** Below this there is nothing to zoom into. */
export const SHALLOWEST = 2;
/** Seconds that the first and last frames stay. */
const START = 0.4;
const END = 1.4;
/** Shares of the trip spent picking up speed, and slowing down. */
const RAMP = 0.12;

/** Distance covered at a moment from 0 to 1, at one speed except near the ends. */
export function ease(t: number): number {
  const top = 1 / (1 - RAMP);
  if (t <= 0) return 0;
  if (t >= 1) return 1;
  if (t < RAMP) return (top * t * t) / (2 * RAMP);
  if (t > 1 - RAMP) return 1 - (top * (1 - t) ** 2) / (2 * RAMP);
  return top * (t - RAMP / 2);
}

/** `shown` is the size of the chart. All that it shows is in the last frame. */
export function planZoom(view: ViewState, { width, height }: Size, shown: Size, seconds: number, fps: number): ZoomPath {
  const home = homeView(view.kind);
  const first = pixelSizeFor(home, width, height);
  const seen = pixelSizeFor(view, shown.width, shown.height);
  const goal = Math.max((seen * shown.width) / width, (seen * shown.height) / height);
  const depth = Math.max(1.01, first / goal);
  /** From the whole fractal's centre to the point that stays still, which must be well inside the frame. */
  const inside = (distance: number, pixels: number) => {
    const most = 0.45 * pixels * first;
    return Math.max(-most, Math.min(most, (distance * depth) / (depth - 1)));
  };
  const awayX = inside(toNumber(view.x - home.x), width);
  const awayY = inside(toNumber(view.y - home.y), height);
  const pace = Math.log2(depth) / seconds;
  const step = pace > FAST ? 4 : 2;
  const steps = Math.log2(depth) / Math.log2(step);
  const last = Math.ceil(steps);
  const frames = Math.round(seconds * fps);
  return {
    step,
    pictures: last + 1,
    pictureView(index) {
      const before = step ** (last - index);
      const zoom = depth / before;
      // How far this centre is from the last one, which is exact.
      const back = 1 / zoom - 1 / depth;
      return {
        ...view,
        x: view.x - fixed(awayX * back),
        y: view.y - fixed(awayY * back),
        zoom,
      };
    },
    pace,
    frames,
    frame(index) {
      const t = (index / fps - START) / (seconds - START - END);
      const place = last - steps * (1 - ease(t));
      const picture = Math.min(last, Math.floor(place + 1e-9));
      return { picture, scale: Math.max(1, step ** (place - picture)) };
    },
    still: { x: awayX / first, y: -awayY / first },
  };
}
