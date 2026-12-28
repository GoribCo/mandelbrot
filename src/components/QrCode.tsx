import { encode } from "uqr";

/** A code for phone cameras, drawn when the site is built. */
export function QrCode({ url, label, className }: { url: string; label: string; className?: string }) {
  const { data, size } = encode(url, { border: 4, ecc: "M" });
  const path = data.flatMap((row, y) => row.flatMap((dark, x) => (dark ? [`M${x} ${y}h1v1h-1z`] : []))).join("");
  return (
    <svg viewBox={`0 0 ${size} ${size}`} role="img" aria-label={label} className={className} shapeRendering="crispEdges">
      <path d={`M0 0h${size}v${size}h${-size}z`} fill="#fff" />
      <path d={path} fill="#000" />
    </svg>
  );
}
