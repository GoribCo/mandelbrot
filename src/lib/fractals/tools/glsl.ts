/**
 * Pieces of programs for graphics chips, in their language (GLSL). Chips have numbers of about 7 digits instead of
 * 16, so some formulas are written differently here, to lose fewer of them.
 */
import { BAILOUT_SQUARED } from "./escape.ts";

export const HEAD = `#version 300 es
precision highp float;
precision highp int;
uniform vec2 uCentre;
uniform vec2 uSize;
uniform float uPixel;
uniform float uRowStart;
uniform int uLimit;
uniform float uZoom;
uniform vec2 uConstant;
uniform vec2 uPhoenix;
uniform int uPower;
uniform int uSequence;
uniform int uLetters;
out vec4 bytes;

const float INSIDE = -1.0;
const float BAILOUT = ${BAILOUT_SQUARED}.0;
const float WAVE = 40.0;

vec2 times(vec2 a, vec2 b) { return vec2(a.x * b.x - a.y * b.y, a.x * b.y + a.y * b.x); }
vec2 square(vec2 z) { return vec2((z.x + z.y) * (z.x - z.y), 2.0 * z.x * z.y); }
/** 1 / z. Shrinks z first, as its square may be too small or large for a number here. */
vec2 inverse_(vec2 z) {
  float s = max(abs(z.x), abs(z.y));
  vec2 u = z / s;
  return vec2(u.x, -u.y) / dot(u, u) / s;
}
vec2 power(vec2 z, int n) {
  vec2 p = z;
  for (int k = 1; k < n; k++) p = times(p, z);
  return p;
}
float logSize(vec2 z) {
  vec2 a = abs(z);
  float high = min(max(a.x, a.y), 1e38);
  float part = min(a.x, a.y) / high;
  return log(high) + 0.5 * log(1.0 + part * part);
}
float smoothly(int n, vec2 z, float grows) {
  return max(0.0, float(n + 1) - log(logSize(z) / (0.5 * log(BAILOUT))) / log(grows));
}
bool gone(vec2 z) { return dot(z, z) > BAILOUT || max(abs(z.x), abs(z.y)) > 256.0; }
/** Where each step makes the next exponent about e^exponent. Takes the logarithm of the exponent. */
float smoothExponential(int n, float logExponent, float limit) {
  float top = log(limit);
  return float(n + 1) - min(1.0, log(logExponent / top) / log(limit / top));
}
/** (cosh y, sinh y), also near 0, where the usual sum loses digits. */
vec2 waves(float y) {
  float up = 0.5 * exp(y);
  float down = 0.25 / up;
  float s = y * y;
  return vec2(up + down, abs(y) < 0.5 ? y * (1.0 + s / 6.0 * (1.0 + s / 20.0 * (1.0 + s / 42.0))) : up - down);
}
`;

export const MAIN = `
void main() {
  vec2 at = vec2(gl_FragCoord.x - 0.5 * uSize.x, 0.5 * uSize.y - uRowStart - gl_FragCoord.y) * uPixel;
  uint bits = floatBitsToUint(value(uCentre + at));
  bytes = vec4(uvec4(bits, bits >> 8, bits >> 16, bits >> 24) & 255u) / 255.0;
}
`;

/**
 * A loop over the steps of an orbit. `step` works out the next z from z and n, and may return a value.
 * An orbit that lands exactly on an earlier value repeats for ever. With fewer digits that comes sooner.
 */
export const orbit = (start: string, step: string, end = "") => `
float value(vec2 p) {
  ${start}
  vec2 saved = vec2(1e30);
  int next = 8;
  for (int n = 0; n < uLimit; n++) {
    ${step}
    if (z == saved) return INSIDE;
    if (n == next) { saved = z; next *= 2; }
  }
  return INSIDE;
}
${end}`;

/** An orbit that is gone once it is far from 0. */
export const escaping = (step: string, { start = "vec2 z = vec2(0.0);", grows = "2.0" } = {}) =>
  orbit(start, `${step}\n    if (gone(z)) return smoothly(n, z, ${grows});`);
