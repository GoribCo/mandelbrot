"use client";

import { useState } from "react";
import type { Point } from "@/lib/designs";
import { MAX_CORNERS, addCorner, lineFromStroke, placeCorner } from "@/lib/snowflake";
import type { MakerText } from "./Workshop";
import styles from "./Workshop.module.css";

/** The drawing is a hundred units wide from end to end, with a margin around it. */
const UNIT = 100;
const MARGIN = 7;
const HALF = 56;
const VIEW = { left: -MARGIN, top: -HALF, width: UNIT + 2 * MARGIN, height: 2 * HALF };
/** How near a press must be to a corner to take hold of it. */
const REACH = 0.08;
const NUDGE = 0.02;

const at = ([x, y]: Point) => `${x * UNIT},${-y * UNIT}`;

/** A box to draw a line in, whose corners can be moved. */
export function LineEditor({ text, line, onChange }: { text: MakerText["snowflake"]; line: readonly Point[]; onChange: (line: Point[]) => void }) {
  const [stroke, setStroke] = useState<Point[] | null>(null);
  const [held, setHeld] = useState<number | null>(null);
  const [picked, setPicked] = useState(0);
  const chosen = Math.min(picked, line.length - 1);
  const moveCorner = (index: number, to: Point) => onChange(line.map((corner, i) => (i === index ? placeCorner(to) : corner)));

  function pointOf(event: React.PointerEvent<SVGSVGElement>): Point {
    const box = event.currentTarget.getBoundingClientRect();
    return [
      ((event.clientX - box.left) / box.width * VIEW.width + VIEW.left) / UNIT,
      -((event.clientY - box.top) / box.height * VIEW.height + VIEW.top) / UNIT,
    ];
  }

  function onPointerDown(event: React.PointerEvent<SVGSVGElement>) {
    if (event.button !== 0 || !event.isPrimary) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    const point = pointOf(event);
    const distances = line.map(([x, y]) => Math.hypot(x - point[0], y - point[1]));
    const nearest = distances.indexOf(Math.min(...distances));
    if (distances[nearest] < REACH) {
      setHeld(nearest);
      setPicked(nearest);
    } else setStroke([point]);
  }

  function onPointerMove(event: React.PointerEvent<SVGSVGElement>) {
    if (!event.isPrimary) return;
    const point = pointOf(event);
    if (held !== null) moveCorner(held, point);
    else if (stroke) setStroke([...stroke, point]);
  }

  function onPointerEnd(event: React.PointerEvent<SVGSVGElement>) {
    if (!event.isPrimary) return;
    const next = stroke && event.type === "pointerup" ? lineFromStroke(stroke) : null;
    setHeld(null);
    setStroke(null);
    // A tap, or a line that is straight, changes nothing.
    if (next) onChange(next);
  }

  function onCornerKey(event: React.KeyboardEvent, index: number) {
    const [x, y] = line[index];
    const moves: Record<string, Point> = { ArrowLeft: [x - NUDGE, y], ArrowRight: [x + NUDGE, y], ArrowUp: [x, y + NUDGE], ArrowDown: [x, y - NUDGE] };
    const to = moves[event.key];
    if (!to) return;
    event.preventDefault();
    moveCorner(index, to);
  }

  return (
    <div className={styles.editor}>
      <b id="your-line">{text.line}</b>
      <svg viewBox={`${VIEW.left} ${VIEW.top} ${VIEW.width} ${VIEW.height}`} role="group" aria-labelledby="your-line" aria-describedby="line-note"
        onPointerDown={onPointerDown} onPointerMove={onPointerMove} onPointerUp={onPointerEnd} onPointerCancel={onPointerEnd}>
        <path d={`M0 0H${UNIT}`} className={styles.straight} />
        {stroke
          ? <polyline points={stroke.map(at).join(" ")} className={styles.stroke} />
          : <polyline points={[[0, 0], ...line, [1, 0]].map((point) => at(point as unknown as Point)).join(" ")} className={styles.drawn} />}
        <circle cx={0} cy={0} r={2.6} className={styles.end} />
        <circle cx={UNIT} cy={0} r={2.6} className={styles.end} />
        {!stroke && line.map(([x, y], i) => (
          <circle key={i} cx={x * UNIT} cy={-y * UNIT} r={3.6} className={styles.corner} data-chosen={i === chosen}
            tabIndex={0} role="button" aria-label={text.corner.replace("{number}", String(i + 1))}
            onFocus={() => setPicked(i)} onKeyDown={(event) => onCornerKey(event, i)} />
        ))}
      </svg>
      <p id="line-note">{text.lineNote}</p>
      <div className={styles.buttons}>
        <button type="button" disabled={line.length >= MAX_CORNERS} onClick={() => onChange(addCorner(line))}>{text.add}</button>
        <button type="button" disabled={line.length <= 1} onClick={() => onChange(line.filter((_, i) => i !== chosen))}>{text.remove}</button>
      </div>
    </div>
  );
}
