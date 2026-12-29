"use client";

import { useSearchParams } from "next/navigation";
import { useMemo, useState } from "react";
import { DRESSES } from "@/lib/designs";
import {
  MAX_SEED, PLANTS, RANGES, fitPlant, growPlant, maxPlantSteps, plantBounds, readPlant, writePlant, type PlantDesign, type PlantId, type PlantKind,
} from "@/lib/plant";
import { paintPlant } from "./paint";
import { Choice, Dresses, Presets, Slider, Workshop, useAddress, useGrowth, type MakerWords } from "./Workshop";
import styles from "./Workshop.module.css";

const GROW_MS = 6000;
const newSeed = () => 1 + Math.floor(Math.random() * MAX_SEED);
const between = ([min, max]: readonly [number, number]) => Math.round(min + Math.random() * (max - min));

export function PlantMaker({ words, path }: { words: MakerWords; path: string }) {
  const { plant: text, startFrom, steps: stepsLabel } = words.text;
  const query = useSearchParams();
  const [design, setDesign] = useState(() => readPlant(query));
  const growth = useGrowth(GROW_MS, 8);
  const address = writePlant(design);
  useAddress(address);

  const change = (part: Partial<PlantDesign>) => setDesign((current) => fitPlant({ ...current, ...part }));
  const { colours, ...rule } = design;
  const ranges = RANGES[design.kind];

  function surprise() {
    const kind = Math.random() < 0.6 ? "tree" : "fern";
    const isTree = kind === "tree";
    setDesign(fitPlant({
      kind,
      branches: between(isTree ? [2, 4] : [6, 15]), angle: between(isTree ? [18, 60] : [35, 80]),
      size: between(isTree ? [58, 80] : [80, 92]), bend: between(isTree ? [-10, 10] : [-50, 50]),
      wild: between([0, 70]), steps: isTree ? 9 : 3, seed: newSeed(), colours: DRESSES[Math.floor(Math.random() * DRESSES.length)].id,
    }));
    growth.start();
  }

  // Colours do not change its shape.
  const shape = JSON.stringify(rule);
  const { pieces, bounds } = useMemo(() => {
    const grown = growPlant(JSON.parse(shape) as typeof rule);
    return { pieces: grown, bounds: plantBounds(grown) };
  }, [shape]);
  const finished = useMemo(() => paintPlant(design, pieces, 1, bounds), [design, pieces, bounds]);
  const { grown } = growth;
  const paint = useMemo(() => (grown === null ? finished : paintPlant(design, pieces, grown, bounds)), [grown, finished, design, pieces, bounds]);

  return (
    <Workshop words={words} name="plant" title={text.heading} label={text.picture.replace("{name}", text.kinds[design.kind])}
      path={`${path}?${address}`} paint={paint} finished={finished} growth={growth} onSurprise={surprise}>
      <Presets<PlantId> label={startFrom} names={text.plants} onPick={(id) => change(PLANTS[id])} />
      <Choice<PlantKind> label={text.kind} names={text.kinds} value={design.kind} onChange={(kind) => change({ ...PLANTS[kind], wild: design.wild })} />
      <Slider label={design.kind === "tree" ? text.branches : text.leaves} value={design.branches} range={ranges.branches} onChange={(branches) => change({ branches })} />
      <Slider label={text.angle} value={design.angle} range={ranges.angle} unit="°" onChange={(angle) => change({ angle })} />
      <Slider label={text.size} value={design.size} range={ranges.size} unit=" %" onChange={(size) => change({ size })} />
      <Slider label={text.bend} value={design.bend} range={ranges.bend} unit="°" onChange={(bend) => change({ bend })} />
      <Slider label={stepsLabel} value={design.steps} range={[1, maxPlantSteps(design)]} onChange={(steps) => change({ steps })} />
      <Slider label={text.wild} value={design.wild} range={[0, 100]} unit=" %" onChange={(wild) => change({ wild })} />
      <div className={styles.buttons}>
        <button type="button" disabled={design.wild === 0} onClick={() => change({ seed: newSeed() })}>{text.another}</button>
      </div>
      <Dresses words={words} value={colours} plant onChange={(next) => change({ colours: next })} />
    </Workshop>
  );
}
