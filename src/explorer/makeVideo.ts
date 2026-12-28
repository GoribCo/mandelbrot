import { packMp4, type Mp4Frame, type Mp4Video } from "@/lib/mp4";
import { pixelSizeFor, type ViewState } from "@/lib/view";
import { planZoom } from "@/lib/zoomPath";
import { Painter, drawLabel } from "./paintPicture";

const FPS = 30;
const BITS_PER_SECOND = 12_000_000;
/** H.264, from the best profile down. Every social network and phone plays it. */
const CODECS = ["avc1.640028", "avc1.4d0028", "avc1.42e028"];
/**
 * Up to this many doublings a second, pictures get twice the detail, so that nothing is ever blurred.
 * That is four times the work, so only while all the pictures would take less than this together.
 */
const CALM_PACE = 3;
const FINE_MS = 60_000;
/** Finished frames that may wait for the encoder. */
const QUEUE = 6;
/** Share of a picture's shorter side over which its edge fades into the one around it. */
const FADE = 0.16;

interface Size {
  width: number;
  height: number;
}

export const canMakeVideo = () => typeof VideoEncoder === "function" && typeof VideoFrame === "function";

async function findConfig({ width, height }: Size): Promise<VideoEncoderConfig> {
  for (const codec of CODECS) {
    const config: VideoEncoderConfig = {
      codec, width, height, bitrate: BITS_PER_SECOND, framerate: FPS, avc: { format: "avc" },
    };
    if ((await VideoEncoder.isConfigSupported(config).catch(() => null))?.supported) return config;
  }
  throw new Error("This browser cannot make a video.");
}

/** Waits for the encoder's own word, as timers nearly stop while the page is in the background. */
const roomIn = (encoder: VideoEncoder) => new Promise<void>((resolve) => {
  const go = () => {
    clearTimeout(timer);
    encoder.removeEventListener("dequeue", go);
    resolve();
  };
  const timer = setTimeout(go, 50);
  encoder.addEventListener("dequeue", go);
});

function makeCanvas({ width, height }: Size): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  return canvas;
}

function contextOf(canvas: HTMLCanvasElement, alpha = false): CanvasRenderingContext2D {
  const context = canvas.getContext("2d", { alpha });
  if (!context) throw new Error("This browser cannot draw a video of this size.");
  context.imageSmoothingQuality = "high";
  return context;
}

/** Colour numbers from the H.264 standard, for the names that browsers use. */
const COLOURS = {
  primaries: { bt709: 1, bt470bg: 5, smpte170m: 6 } as Record<string, number>,
  transfer: { bt709: 1, smpte170m: 6, "iec61966-2-1": 13 } as Record<string, number>,
  matrix: { rgb: 0, bt709: 1, bt470bg: 5, smpte170m: 6 } as Record<string, number>,
};

/**
 * Makes a film of the zoom from the whole fractal to a view. A picture is drawn for each
 * step of the zoom, and the frames in between come from enlarging them.
 */
export async function makeVideo(
  { view, size, shown, seconds, label, onProgress, signal }: {
    view: ViewState;
    size: Size;
    /** The size of the chart. */
    shown: Size;
    seconds: number;
    label: string | null;
    /** `left` is a guess of the time still needed, in milliseconds, once there is something to go by. */
    onProgress: (share: number, left: number | null, frame: HTMLCanvasElement) => void;
    signal: AbortSignal;
  },
): Promise<Blob> {
  const config = await findConfig(size);
  signal.throwIfAborted();
  const { width, height } = size;
  const path = planZoom(view, size, shown, seconds, FPS);
  let detail = path.pace <= CALM_PACE ? 2 : 1;

  const frames: Mp4Frame[] = [];
  let details: Pick<Mp4Video, "description" | "colour"> | null = null;
  let broken: unknown = null;
  const encoder = new VideoEncoder({
    output(chunk, metadata) {
      const data = new Uint8Array(chunk.byteLength);
      chunk.copyTo(data);
      frames.push({ data, key: chunk.type === "key", shownAt: Math.round((chunk.timestamp * FPS) / 1e6) });
      const found = metadata?.decoderConfig;
      if (!found?.description || details) return;
      const { description, colorSpace } = found;
      const bytes = ArrayBuffer.isView(description)
        ? new Uint8Array(description.buffer, description.byteOffset, description.byteLength)
        : new Uint8Array(description);
      details = {
        description: Uint8Array.from(bytes),
        colour: {
          primaries: COLOURS.primaries[colorSpace?.primaries ?? ""] ?? 1,
          transfer: COLOURS.transfer[colorSpace?.transfer ?? ""] ?? 1,
          matrix: COLOURS.matrix[colorSpace?.matrix ?? ""] ?? 1,
          fullRange: colorSpace?.fullRange ?? false,
        },
      };
    },
    error(error) {
      broken = error;
    },
  });
  const painter = new Painter();
  const stop = () => painter.stop(signal.reason);
  signal.addEventListener("abort", stop);

  try {
    encoder.configure(config);
    // Three take turns: the picture that fills the frame, the one inside it, and the one being drawn.
    const frame = makeCanvas(size);
    const canvases = [0, 1, 2].map(() => makeCanvas(size));
    let last: Promise<unknown> = Promise.resolve();
    const painted = new Map<number, Promise<HTMLCanvasElement>>();
    /** Pictures finished, with the part of the one being drawn. */
    let ready = 0;
    let shownFrames = 0;
    /** Time that the last picture took for each of its pixels. Deeper ones are mostly slower. */
    let pixelMs = 0;
    const report = () => {
      const picturesLeft = path.pictures - ready;
      onProgress(
        (ready / path.pictures) * 0.9 + (shownFrames / path.frames) * 0.1,
        pixelMs ? picturesLeft * pixelMs * width * height * detail * detail : null,
        frame,
      );
    };
    /** Pictures are drawn one after another, and only once the canvas they take is free. */
    const draw = (index: number) => {
      if (index >= path.pictures || painted.has(index)) return;
      const canvas = canvases[index % canvases.length];
      const pictureView = path.pictureView(index);
      const picture = last.then(async () => {
        // Once it is too slow it stays plain, so that the look does not go back and forth.
        if (pixelMs * width * height * 4 * path.pictures > FINE_MS) detail = 1;
        // This also empties the canvas, which is free by now.
        canvas.width = width * detail;
        canvas.height = height * detail;
        const began = performance.now();
        await painter.paint(pictureView, canvas, pixelSizeFor(pictureView, width, height) / detail, 1, (share) => {
          ready = index + share;
          report();
        });
        pixelMs = (performance.now() - began) / (canvas.width * canvas.height);
        return canvas;
      });
      // An error is met where the picture is used. Until then, this keeps it from counting as unhandled.
      last = picture.catch(() => {});
      painted.set(index, picture);
    };

    const context = contextOf(frame);
    const inner = makeCanvas(size);
    const innerContext = contextOf(inner, true);

    for (let index = 0; index < path.frames; index++) {
      const { picture, scale } = path.frame(index);
      for (let i = 0; i < canvases.length; i++) draw(picture + i);
      const outside = await painted.get(picture)!;
      const place = (by: number) => ({
        left: width / 2 + path.still.x * (1 - by) - (width * by) / 2,
        top: height / 2 + path.still.y * (1 - by) - (height * by) / 2,
        wide: width * by,
        high: height * by,
      });
      const whole = place(scale);
      context.drawImage(outside, whole.left, whole.top, whole.wide, whole.high);
      if (picture + 1 < path.pictures && scale > 1) {
        // The next picture has finer detail. Its edge fades, and less so the nearer it is to filling the frame.
        const inside = await painted.get(picture + 1)!;
        const part = place(scale / path.step);
        innerContext.globalCompositeOperation = "copy";
        innerContext.drawImage(inside, part.left, part.top, part.wide, part.high);
        const fade = Math.min(part.wide, part.high) * FADE * ((path.step - scale) / (path.step - 1));
        innerContext.globalCompositeOperation = "destination-out";
        const right = part.left + part.wide;
        const bottom = part.top + part.high;
        for (const [x0, y0, x1, y1] of [
          [part.left, 0, part.left + fade, 0], [right, 0, right - fade, 0],
          [0, part.top, 0, part.top + fade], [0, bottom, 0, bottom - fade],
        ]) {
          if (fade < 0.5) break;
          const gradient = innerContext.createLinearGradient(x0, y0, x1, y1);
          gradient.addColorStop(0, "#000");
          gradient.addColorStop(1, "#0000");
          innerContext.fillStyle = gradient;
          innerContext.fillRect(0, 0, width, height);
        }
        context.drawImage(inner, 0, 0);
      }
      if (label) drawLabel(context, label);
      const time = (at: number) => Math.round((at * 1e6) / FPS);
      const image = new VideoFrame(frame, { timestamp: time(index), duration: time(index + 1) - time(index) });
      encoder.encode(image, { keyFrame: index % (2 * FPS) === 0 });
      image.close();
      shownFrames = index + 1;
      report();
      while (encoder.encodeQueueSize > QUEUE && !broken) await roomIn(encoder);
      if (broken) throw broken;
      signal.throwIfAborted();
    }
    await encoder.flush();
    signal.throwIfAborted();
    if (broken || !details) throw broken ?? new Error("The browser made no video.");
    return new Blob(packMp4({ ...size, fps: FPS, ...(details as Pick<Mp4Video, "description" | "colour">), frames }), { type: "video/mp4" });
  } finally {
    signal.removeEventListener("abort", stop);
    painter.stop();
    if (encoder.state !== "closed") encoder.close();
  }
}
