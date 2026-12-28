export function formatZoom(zoom: number, numbers: string): string {
  if (zoom < 1e6) return zoom.toLocaleString(numbers, { maximumFractionDigits: zoom < 10 ? 2 : 0 });
  return zoom.toLocaleString(numbers, { notation: "compact", compactDisplay: "long", maximumFractionDigits: 1 });
}

export function formatCentre(value: number, zoom: number, suffix = ""): string {
  const decimals = Math.min(17, Math.max(3, Math.ceil(Math.log10(zoom)) + 3));
  return `${value.toFixed(decimals).replace("-", "−")}${suffix}`;
}
