/**
 * Exact positions on the plane. Ordinary numbers hold about 16 digits, which run out at a zoom of
 * a trillion, so a position is a whole number of tiny steps instead. No React, no DOM.
 */
export type Fixed = bigint;

/** A step is 2^-400, or about 1e-120. */
export const FIXED_BITS = 400;
const BITS = BigInt(FIXED_BITS);
const ONE = 1n << BITS;
/** Longer texts hold digits too small to matter, and could be sent to waste time. */
const MAX_TEXT = 200;

const DECIMAL = /^\s*([+-]?)(\d*)\.?(\d*)(?:e([+-]?\d{1,3}))?\s*$/i;

function divideRounded(value: bigint, by: bigint): bigint {
  const half = by / 2n;
  return value < 0n ? -((-value + half) / by) : (value + half) / by;
}

/** Reads a decimal such as "-0.75" or "1.5e-30". Null if it is not one. */
export function parseFixed(text: string): Fixed | null {
  const match = text.length <= MAX_TEXT ? DECIMAL.exec(text) : null;
  if (!match || !(match[2] || match[3])) return null;
  const [, sign, whole, part, exponent = "0"] = match;
  const digits = BigInt(whole + part) << BITS;
  const power = Number(exponent) - part.length;
  const value = power >= 0 ? digits * 10n ** BigInt(power) : divideRounded(digits, 10n ** BigInt(-power));
  return sign === "-" ? -value : value;
}

/** An ordinary number, taken as the decimal that it prints as. */
export function fixed(value: number): Fixed {
  return parseFixed(String(value)) ?? 0n;
}

export function toNumber(value: Fixed): number {
  return Number(value) / 2 ** FIXED_BITS;
}

export function multiply(a: Fixed, b: Fixed): Fixed {
  return (a * b) >> BITS;
}

/** The value as a whole number of steps of 10^-decimals. */
export function inDecimals(value: Fixed, decimals: number): bigint {
  return divideRounded(value * 10n ** BigInt(decimals), ONE);
}

export function formatFixed(value: Fixed, decimals: number): string {
  const steps = inDecimals(value, decimals);
  const digits = String(steps < 0n ? -steps : steps).padStart(decimals + 1, "0");
  const cut = digits.length - decimals;
  return `${steps < 0n ? "-" : ""}${digits.slice(0, cut)}${decimals ? "." : ""}${digits.slice(cut)}`;
}
