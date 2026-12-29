import { formatFixed, type Fixed } from "@/lib/fixed";

/** Past this, words such as "trillion" stop helping. */
const WORDS_END = 1e15;

export function formatZoom(zoom: number, numbers: string): string {
  if (zoom < 1e6) return zoom.toLocaleString(numbers, { maximumFractionDigits: zoom < 10 ? 2 : 0 });
  if (zoom < WORDS_END) return zoom.toLocaleString(numbers, { notation: "compact", compactDisplay: "long", maximumFractionDigits: 1 });
  const [lead, power] = zoom.toExponential(1).split("e+");
  const raised = `10${[...power].map((digit) => "⁰¹²³⁴⁵⁶⁷⁸⁹"[Number(digit)]).join("")}`;
  return lead === "1.0" ? raised : `${Number(lead).toLocaleString(numbers)} × ${raised}`;
}

export function formatCentre(value: Fixed, zoom: number, suffix = ""): string {
  return `${formatFixed(value, Math.max(3, Math.ceil(Math.log10(zoom)) + 3)).replace("-", "−")}${suffix}`;
}

export function formatConstant(value: number): string {
  return value.toFixed(3).replace("-", "−");
}
