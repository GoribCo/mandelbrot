/** For Julia sets coloured by how near an orbit comes to a line or a ring, which is called an orbit trap. */

/** How much further off each step before the one that counts first seems. */
const FADE = 0.8;
/** Each doubling of the zoom needs about this many more steps until neighbours part ways, even where an orbit lingers. */
const PER_DOUBLING = 1.5;
/** Past this |z|² an orbit does not come back to the trap. */
export const TRAP_LIMIT_SQUARED = 10000;
const DEPTH = 1.05;

/**
 * How much nearer the trap has to be at step n to count the same. The first steps are alike all over a deep view, so
 * if they counted in full, one of them would give the whole view its colour.
 */
export const trapWeight = (n: number, zoom: number) => FADE ** Math.max(0, PER_DOUBLING * Math.log2(Math.max(zoom, 1)) - n);

/** From the smallest distance to a value for the colour. It grows without end towards the trap. */
export const trapValue = (distance: number) => (DEPTH * Math.log(1 + 1 / (distance + 1e-14))) ** 2;

/** z -> z² + c on a graphics chip. `distance` is how far z is from the trap. */
export const trapGpu = (distance: string) => `
float value(vec2 p) {
  vec2 z = p;
  float least = 1e30;
  float most = ${PER_DOUBLING.toFixed(1)} * log2(max(uZoom, 1.0));
  for (int n = 0; n < uLimit; n++) {
    z = square(z) + uConstant;
    least = min(least, ${distance} / pow(${FADE}, max(0.0, most - float(n))));
    if (dot(z, z) > ${TRAP_LIMIT_SQUARED}.0) break;
  }
  float depth = ${DEPTH} * log(1.0 + 1.0 / (least + 1e-14));
  return depth * depth;
}`;
