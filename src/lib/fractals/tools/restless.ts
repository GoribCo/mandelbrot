/**
 * For methods that settle on a root, coloured by how restless they were on the way: the sum of e^(-1/move) over the
 * steps. A long move adds almost 1 and a short one nothing, so the last steps fade out and no bands show.
 */

/** A step shorter than this means that the point has settled. */
export const SETTLED = 1e-5;

export const restless = (move: number) => (move > 0 ? Math.exp(-1 / move) : 0);

/** The same loop on a graphics chip. `step` works out `next` from z. */
export const restlessGpu = (step: string, scale: number) => `
float value(vec2 p) {
  vec2 z = p;
  float sum = 0.0;
  for (int n = 0; n < uLimit; n++) {
    vec2 next;
    ${step}
    float move = length(next - z);
    if (!(move < 1e15)) return ${scale.toFixed(1)} * (sum + 1.0);
    if (move < ${SETTLED}) return ${scale.toFixed(1)} * sum;
    sum += exp(-1.0 / move);
    z = next;
  }
  return INSIDE;
}`;
