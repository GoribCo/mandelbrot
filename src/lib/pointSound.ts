/** Turns the path of a point into a tune. No React, no DOM, no sound. */
import type { PointPath } from "../fractals/path.ts";

export interface Note {
  /** As MIDI counts them: 69 is the A of 440 Hz, and each step of 12 is an octave. */
  pitch: number;
  /** From −1, left, to 1, right. */
  pan: number;
  /** The point that sounds. */
  point: readonly [x: number, y: number];
}

/** Five notes that sound well together in any order, so that every path is a tune. */
const SCALE = [0, 2, 4, 7, 9];
const LOWEST = 45;
/** Steps of the scale from the centre to infinitely far away. */
const REACH = 22;
const MOST = 48;
/** Steps before a loop is heard on its own. */
const APPROACH = 12;

function noteAt(point: readonly [number, number]): Note {
  const distance = Math.hypot(...point);
  const near = Number.isFinite(distance) ? distance / (1 + distance) : 1;
  const step = Math.round(near * REACH);
  return {
    pitch: LOWEST + 12 * Math.floor(step / SCALE.length) + SCALE[step % SCALE.length],
    pan: Math.max(-1, Math.min(1, point[0] / 2)),
    point,
  };
}

/** One note for each step. The further a point is from the centre, the higher it sounds. */
export function notesFor({ points, end }: PointPath): Note[] {
  if (end.type !== "loop") return points.slice(0, MOST).map(noteAt);
  const start = points.slice(0, APPROACH);
  const rounds = Math.max(1, Math.floor((MOST - APPROACH) / Math.max(end.points.length, 3)));
  // Settled on one point there is nothing new to hear, so three times is enough.
  const loop = Array.from({ length: end.points.length === 1 ? 3 : rounds }, () => end.points).flat();
  return [...start, ...loop].slice(0, MOST).map(noteAt);
}
