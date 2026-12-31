/** What the rules share for telling when a point escapes, settles or repeats. */

/** Returned for points that never escape, or never settle on a root. */
export const INSIDE = -1;

/** |z|² past which a point counts as escaped. Large, so that colours stay smooth. */
export const BAILOUT_SQUARED = 65536;
export const LOG_BAILOUT = Math.log(BAILOUT_SQUARED) / 2;

/** For formulas that grow like e^z: they have escaped once the exponent passes this. */
export const WAVE_LIMIT = 40;

export const LOG_3 = Math.log(3);

/** Turns a whole escape step into a continuous value. */
export function smooth(step: number, magnitudeSquared: number, power: number): number {
  const ratio = Math.log(magnitudeSquared) / 2 / LOG_BAILOUT;
  return Math.max(0, step + 1 - Math.log(ratio) / Math.log(power));
}

/** A whole escape step made continuous, where each step makes the next exponent about e^(grows · exponent). */
export function smoothExponential(step: number, exponent: number, limit: number, grows = 1): number {
  const top = Math.log(limit);
  const part = Math.log(Math.log(exponent) / top) / Math.log((grows * limit) / top);
  return step + 1 - Math.min(1, part);
}

/** How far on the way from one value to the next a limit lies, from 0 to 1. This joins up the bands of colour of any formula. */
export function between(from: number, to: number, limit: number): number {
  const part = (limit - from) / (to - from);
  return part > 0 ? Math.min(1, part) : 0;
}

/** Says when an orbit comes back to an earlier value, or as near as makes no difference. */
export function repeatCheck(): (step: number, x: number, y: number) => boolean {
  let savedX = NaN;
  let savedY = NaN;
  let nextSave = 16;
  return (step, x, y) => {
    if (Math.abs(x - savedX) + Math.abs(y - savedY) < 1e-14) return true;
    if (step === nextSave) {
      savedX = x;
      savedY = y;
      nextSave *= 2;
    }
    return false;
  };
}
