"use client";

import { useSearchParams } from "next/navigation";
import { useMemo, useState } from "react";
import { DRESSES } from "@/lib/designs";
import {
  BASES, LINES, MAX_CORNERS, maxSteps, placeCorner, readSnowflake, snowflakeBounds, writeSnowflake, type Base, type SnowflakeDesign,
} from "@/lib/snowflake";
import { LineEditor } from "./LineEditor";
import { paintSnowflake } from "./paint";
import { Choice, Dresses, Presets, Slider, Workshop, useAddress, useGrowth, type MakerWords } from "./Workshop";
import styles from "./Workshop.module.css";

const STEP_MS = 1100;
/** Quick to rise, slow to settle, with a short rest after each step. */
const ease = (t: number) => 1 - (1 - Math.min(1, t * 1.25)) ** 3;
const pick = <T,>(list: readonly T[]) => list[Math.floor(Math.random() * list.length)];

export function SnowflakeMaker({ words, path }: { words: MakerWords; path: string }) {
  const { snowflake: text, startFrom, steps: stepsLabel } = words.text;
  const query = useSearchParams();
  const [design, setDesign] = useState(() => readSnowflake(query));
  const growth = useGrowth(Math.max(1, design.steps) * STEP_MS, Math.max(1, design.steps));
  const address = writeSnowflake(design);
  useAddress(address);

  /** Fewer steps fit if the line gets more corners. */
  const change = (part: Partial<SnowflakeDesign>) =>
    setDesign((current) => {
      const next = { ...current, ...part };
      return { ...next, steps: Math.min(next.steps, maxSteps(next)) };
    });

  function surprise() {
    const corners = 1 + Math.floor(Math.random() * 4);
    const line = Array.from({ length: Math.min(corners, MAX_CORNERS) }, (_, i) =>
      placeCorner([(i + 0.7 + Math.random() * 0.6) / (corners + 1), (Math.random() - 0.35) * 0.55]));
    const base = pick(["triangle", "square", "hexagon"] as const);
    setDesign({ base, line, inwards: false, steps: Math.min(corners === 1 ? 9 : 5, maxSteps({ base, line })), colours: pick(DRESSES).id });
    growth.start();
  }

  const bounds = useMemo(() => snowflakeBounds(design), [design]);
  const finished = useMemo(() => paintSnowflake(design, design.steps, bounds), [design, bounds]);
  const progress = growth.grown === null ? null : growth.grown * design.steps;
  const paint = useMemo(
    () => (progress === null ? finished : paintSnowflake(design, Math.floor(progress) + ease(progress % 1), bounds)),
    [progress, finished, design, bounds],
  );

  return (
    <Workshop words={words} name="snowflake" title={text.heading} label={text.picture.replace("{number}", String(design.steps))}
      path={`${path}?${address}`} paint={paint} finished={finished} growth={growth} onSurprise={surprise}>
      <LineEditor text={text} line={design.line} onChange={(line) => change({ line })} />
      <Presets label={startFrom} names={text.lines} onPick={(id) => {
        const line = LINES[id];
        // A line with a single corner needs more steps to show what it does.
        change({ line, inwards: false, steps: line.length === 1 ? 10 : 4 });
      }} />
      <Choice<Base> label={text.base} names={text.bases} value={design.base} onChange={(base) => base in BASES && change({ base })} />
      <Slider label={stepsLabel} value={design.steps} range={[0, maxSteps(design)]} onChange={(steps) => change({ steps })} />
      <label className={styles.check}>
        <input type="checkbox" checked={design.inwards} onChange={(event) => change({ inwards: event.target.checked })} />
        <b>{text.inwards}</b>
      </label>
      <Dresses words={words} value={design.colours} onChange={(colours) => change({ colours })} />
    </Workshop>
  );
}
