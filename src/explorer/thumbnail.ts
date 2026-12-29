const WIDTH = 160;
const HEIGHT = 120;

/** A small picture of the middle of a chart, as an address for an <img>. */
export function takeThumbnail(chart: HTMLCanvasElement | null): string {
  if (!chart) return "";
  const small = document.createElement("canvas");
  small.width = WIDTH;
  small.height = HEIGHT;
  const scale = Math.max(WIDTH / chart.width, HEIGHT / chart.height);
  const [width, height] = [chart.width * scale, chart.height * scale];
  const context = small.getContext("2d")!;
  context.imageSmoothingQuality = "high";
  context.drawImage(chart, (WIDTH - width) / 2, (HEIGHT - height) / 2, width, height);
  return small.toDataURL("image/jpeg", 0.8);
}
