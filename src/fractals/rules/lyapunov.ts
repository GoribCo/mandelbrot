import { INSIDE } from "../tools/escape.ts";
import type { FractalRule } from "../types.ts";

/** Square root of the largest value that a Lyapunov fractal can give. */
const LYAPUNOV_DEPTH = 6;

/**
 * The Lyapunov exponent of x -> r x (1 - x), where r follows `sequence`: `a` for A and `b` for B.
 * Below zero the values settle down. Above zero they are chaotic.
 */
export function lyapunovExponent(a: number, b: number, sequence: string, steps: number): number {
  const rates = Array.from(sequence, (letter) => (letter === "B" ? b : a));
  const warmUp = Math.ceil(steps / 4);
  let x = 0.5;
  let sum = 0;
  let product = 1;
  for (let n = 0, k = 0; n < warmUp + steps; n++) {
    const rate = rates[k];
    k = k + 1 === rates.length ? 0 : k + 1;
    if (n >= warmUp) {
      product *= Math.abs(rate * (1 - 2 * x));
      // One logarithm for every 16 steps. Rates near 4 or below cannot overflow in that time.
      if ((n - warmUp) % 16 === 15) {
        sum += Math.log(product);
        product = 1;
      }
    }
    x = rate * x * (1 - x);
    if (!(Math.abs(x) < 1e6)) return Infinity;
  }
  return (sum + Math.log(product)) / steps;
}

/** Colours the settled part of a Lyapunov fractal by how firmly it settles. Chaos counts as inside. */
export function lyapunov(a: number, b: number, sequence: string, steps: number): number {
  const exponent = lyapunovExponent(a, b, sequence, steps);
  // Levels off, because the exponent has no lower limit.
  return exponent < 0 ? (LYAPUNOV_DEPTH * (1 - Math.exp(exponent * 1.2))) ** 2 : INSIDE;
}

export const lyapunovRule: FractalRule = {
  value: (a, b, maxIterations, params) => lyapunov(a, b, params.sequence, maxIterations),
  gpu: `
float value(vec2 p) {
  int warmUp = (uLimit + 3) / 4;
  float x = 0.5;
  float sum = 0.0;
  float product = 1.0;
  int k = 0;
  for (int n = 0; n < warmUp + uLimit; n++) {
    float rate = ((uSequence >> k) & 1) == 1 ? p.y : p.x;
    k = k + 1 == uLetters ? 0 : k + 1;
    if (n >= warmUp) {
      product *= abs(rate * (1.0 - 2.0 * x));
      if (((n - warmUp) & 3) == 3) { sum += log(max(product, 1e-37)); product = 1.0; }
    }
    x = rate * x * (1.0 - x);
    if (!(abs(x) < 1e6)) return INSIDE;
  }
  float exponent = (sum + log(max(product, 1e-37))) / float(uLimit);
  float depth = 6.0 * (1.0 - exp(exponent * 1.2));
  return exponent < 0.0 ? depth * depth : INSIDE;
}`,
};
