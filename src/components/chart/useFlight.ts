"use client";

import { useEffect, useState } from "react";
import { planFlight } from "@/lib/flight";
import type { ViewState } from "@/lib/view";

/** Travels from one view to another, one step for each frame of the screen. */
class Flight {
  private frame = 0;

  stop(): void {
    cancelAnimationFrame(this.frame);
  }

  /** Jumps there if there is no way, or the visitor wants less motion. */
  start(from: ViewState, to: ViewState, onView: (view: ViewState) => void): void {
    this.stop();
    const plan = window.matchMedia("(prefers-reduced-motion: reduce)").matches ? null : planFlight(from, to);
    let began: number | undefined;
    const step = (now: number) => {
      if (!plan) return onView(to);
      began ??= now;
      const t = Math.min(1, (now - began) / plan.ms);
      onView(plan.at(t));
      if (t < 1) this.frame = requestAnimationFrame(step);
    };
    this.frame = requestAnimationFrame(step);
  }
}

export function useFlight(): Flight {
  const [flight] = useState(() => new Flight());
  useEffect(() => () => flight.stop(), [flight]);
  return flight;
}
