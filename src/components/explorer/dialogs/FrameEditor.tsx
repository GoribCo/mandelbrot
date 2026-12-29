"use client";

import { useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";
import { SITE_NAME } from "@/lib/config/site";
import { drag, pixelSizeIn, placeOf, type Framing, type Grip, type Size } from "@/lib/framing";
import { Painter, drawLabel } from "@/lib/drawing/paintPicture";
import styles from "@/components/explorer/Explorer.module.css";

/** Points for each pixel of the page: a rough picture first, to keep up with the hand, then a better one. */
const ROUGH = 0.5;
const FINE = 1.5;
const KEY_STEP = 0.05;
const KEY_ZOOM = 1.25;
const STILL: Grip = { x: 0, y: 0, spread: 1, angle: 0 };

interface Props {
  /** How to use it, for screen readers. */
  name: string;
  framing: Framing;
  size: Size;
  /** The size of the chart. */
  shown: Size;
  label: boolean;
  /** While the full picture is being drawn. */
  locked?: boolean;
  onFraming: (framing: Framing) => void;
  /** The finished picture, which covers this one. */
  children?: ReactNode;
}

/** The frame of the picture to save. What is in it can be moved, zoomed and turned. */
export function FrameEditor({ name, framing, size, shown, label, locked = false, onFraming, children }: Props) {
  const frame = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const labels = useRef<HTMLCanvasElement>(null);
  const [box, setBox] = useState(0);
  /** What should be on the screen. Handlers change it at once, ahead of the next render. */
  const now = useRef({ framing, pixelSize: 0 });
  /** What the canvas holds. */
  const drawn = useRef<{ framing: Framing; pixelSize: number } | null>(null);
  const draw = useRef<((job: { framing: Framing; pixelSize: number; width: number; height: number }) => void) | null>(null);
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const grabbed = useRef<{ framing: Framing; pixelSize: number; grip: Grip } | null>(null);
  const { width, height } = size;
  const { width: shownWidth, height: shownHeight } = shown;

  /** Puts the last drawing where it belongs by now. */
  function place() {
    if (!canvas.current || !drawn.current) return;
    const { x, y, scale, angle } = placeOf(drawn.current.framing, drawn.current.pixelSize, now.current.framing, now.current.pixelSize);
    canvas.current.style.transform = `translate(-50%, -50%) translate(${x}px, ${y}px) rotate(${angle}deg) scale(${scale})`;
  }

  useEffect(() => {
    const observer = new ResizeObserver(([entry]) => setBox(entry.contentRect.width));
    observer.observe(frame.current!);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const painter = new Painter(4);
    let next: Parameters<NonNullable<typeof draw.current>>[0] | null = null;
    let busy = false;
    async function run() {
      busy = true;
      try {
        while (next) {
          const job = next;
          next = null;
          for (const detail of [ROUGH, Math.min(FINE, devicePixelRatio)]) {
            const picture = document.createElement("canvas");
            picture.width = Math.max(1, Math.round(job.width * detail));
            picture.height = Math.max(1, Math.round(job.height * detail));
            await painter.paint(job.framing.view, picture, (job.pixelSize * job.width) / picture.width, 1, undefined, job.framing.angle);
            const target = canvas.current;
            if (!target) return;
            target.width = picture.width;
            target.height = picture.height;
            target.style.width = `${job.width}px`;
            target.style.height = `${job.height}px`;
            target.getContext("2d")?.drawImage(picture, 0, 0);
            drawn.current = job;
            place();
            if (next) break;
          }
        }
      } catch {
        // Closed, or no picture could be drawn. The full picture then says so.
      } finally {
        busy = false;
      }
    }
    draw.current = (job) => {
      next = job;
      if (!busy) void run();
    };
    return () => {
      draw.current = null;
      painter.stop();
    };
  }, []);

  useLayoutEffect(() => {
    if (!box) return;
    const pixelSize = (pixelSizeIn(framing, { width, height }, { width: shownWidth, height: shownHeight }) * width) / box;
    now.current = { framing, pixelSize };
    place();
    draw.current?.({ framing, pixelSize, width: box, height: (box * height) / width });
  }, [framing, width, height, shownWidth, shownHeight, box]);

  useEffect(() => {
    const target = labels.current;
    if (!target || !box) return;
    target.width = box * devicePixelRatio;
    target.height = (target.width * height) / width;
    if (label) drawLabel(target.getContext("2d")!, SITE_NAME);
  }, [label, width, height, box]);

  function change(from: Grip, to: Grip, base: { framing: Framing; pixelSize: number } = now.current) {
    const next = drag(base.framing, base.pixelSize, from, to);
    now.current = { framing: next, pixelSize: (base.pixelSize * base.framing.view.zoom) / next.view.zoom };
    onFraming(next);
  }
  const latest = useRef(change);
  useLayoutEffect(() => {
    latest.current = change;
  });

  /** A place on the page, from the middle of the frame. */
  function fromMiddle(event: { clientX: number; clientY: number }) {
    const { left, top, width, height } = frame.current!.getBoundingClientRect();
    return { x: event.clientX - left - width / 2, y: event.clientY - top - height / 2 };
  }

  // React's own wheel events cannot keep the window from scrolling.
  useEffect(() => {
    const target = frame.current!;
    function onWheel(event: WheelEvent) {
      event.preventDefault();
      if (locked) return;
      const { left, top, width, height } = target.getBoundingClientRect();
      const at = { ...STILL, x: event.clientX - left - width / 2, y: event.clientY - top - height / 2 };
      const lines = event.deltaMode === 1 ? 16 : 1;
      // Pinching on a trackpad arrives as small steps with ctrl held.
      latest.current(at, { ...at, spread: 2 ** (-event.deltaY * lines * (event.ctrlKey ? 0.015 : 0.003)) });
    }
    target.addEventListener("wheel", onWheel, { passive: false });
    return () => target.removeEventListener("wheel", onWheel);
  }, [locked]);

  function grip(): Grip | null {
    const [a, b] = pointers.current.values();
    if (!a) return null;
    if (!b) return { ...STILL, ...a };
    return {
      x: (a.x + b.x) / 2,
      y: (a.y + b.y) / 2,
      spread: Math.max(1, Math.hypot(b.x - a.x, b.y - a.y)),
      angle: (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI,
    };
  }

  /** Starts afresh from here whenever a finger comes or goes. */
  function grab() {
    const held = grip();
    grabbed.current = held && { ...now.current, grip: held };
  }

  function onPointerDown(event: PointerEvent<HTMLDivElement>) {
    if (locked || event.button !== 0) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    pointers.current.set(event.pointerId, fromMiddle(event));
    grab();
  }

  function onPointerMove(event: PointerEvent<HTMLDivElement>) {
    if (!pointers.current.has(event.pointerId) || !grabbed.current) return;
    pointers.current.set(event.pointerId, fromMiddle(event));
    change(grabbed.current.grip, grip()!, grabbed.current);
  }

  function onPointerEnd(event: PointerEvent<HTMLDivElement>) {
    if (pointers.current.delete(event.pointerId)) grab();
  }

  function onKeyDown(event: KeyboardEvent) {
    if (locked || event.ctrlKey || event.metaKey || event.altKey) return;
    const step = box * KEY_STEP;
    const to: Record<string, Partial<Grip>> = {
      ArrowLeft: { x: step }, ArrowRight: { x: -step }, ArrowUp: { y: step }, ArrowDown: { y: -step },
      "+": { spread: KEY_ZOOM }, "=": { spread: KEY_ZOOM }, "-": { spread: 1 / KEY_ZOOM },
    };
    if (!to[event.key]) return;
    event.preventDefault();
    change(STILL, { ...STILL, ...to[event.key] });
  }

  return (
    <div ref={frame} className={styles.frame} style={{ "--shape": width / height } as React.CSSProperties} data-locked={locked}
      role="group" aria-label={name} tabIndex={0} onKeyDown={onKeyDown}
      onPointerDown={onPointerDown} onPointerMove={onPointerMove} onPointerUp={onPointerEnd} onPointerCancel={onPointerEnd}>
      <canvas ref={canvas} />
      <canvas ref={labels} />
      {children}
    </div>
  );
}
