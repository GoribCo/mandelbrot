"use client";

import { useState, type RefObject } from "react";
import type { Change } from "@/components/chart/moves";
import type { MapRenderer } from "@/lib/drawing/MapRenderer";
import { movedPaletteId, stillPaletteId } from "@/lib/palettes";

/** Whether the colours move. Once held, they stay where they are. */
export type ColourFlow = "off" | "moving" | "held";

export function useColourFlow(rendererRef: RefObject<MapRenderer | null>, paletteId: string, setView: (change: Change) => void) {
  const [chosen, setChosen] = useState<ColourFlow>("off");
  /** A link or a saved place can come with colours that were held. */
  const flow = chosen === "off" && paletteId !== stillPaletteId(paletteId) ? "held" : chosen;

  function setFlow(next: ColourFlow) {
    const renderer = rendererRef.current;
    if (!renderer || next === flow) return;
    setChosen(next);
    if (next === "moving") return renderer.moveColours();
    const shift = renderer.holdColours();
    setView((view) => ({ ...view, paletteId: next === "held" ? movedPaletteId(view.paletteId, shift) : stillPaletteId(view.paletteId) }));
  }

  return {
    flow,
    setFlow,
    /** Holds moving colours, so that what is saved looks like what was seen. */
    hold() {
      if (flow === "moving") setFlow("held");
    },
  };
}
