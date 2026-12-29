"use client";

import { useEffect, useRef, useState } from "react";

export type JobState =
  | { step: "choosing"; failed?: boolean }
  | { step: "making"; share: number; minutes: number | null }
  | { step: "done"; url: string; file: File };

export type Progress = (share: number, minutes: number | null) => void;

/** Makes a file that takes a while, and can be stopped. The file's address lasts until the next one, or the end. */
export function useLongJob() {
  const [state, setState] = useState<JobState>({ step: "choosing" });
  const work = useRef<AbortController | null>(null);
  const url = state.step === "done" ? state.url : null;

  useEffect(() => () => work.current?.abort(), []);
  useEffect(() => () => {
    if (url) URL.revokeObjectURL(url);
  }, [url]);

  const reset = () => setState({ step: "choosing" });
  return {
    state,
    reset,
    stop() {
      work.current?.abort();
      reset();
    },
    async start(make: (signal: AbortSignal, onProgress: Progress) => Promise<File>): Promise<{ url: string; file: File } | "failed" | "stopped"> {
      const abort = new AbortController();
      work.current = abort;
      setState({ step: "making", share: 0, minutes: null });
      // Phones would otherwise switch the screen off, and stop.
      const awake = await navigator.wakeLock?.request("screen").catch(() => null);
      try {
        const file = await make(abort.signal, (share, minutes) => setState({ step: "making", share, minutes }));
        const done = { url: URL.createObjectURL(file), file };
        setState({ step: "done", ...done });
        return done;
      } catch {
        if (abort.signal.aborted) return "stopped";
        setState({ step: "choosing", failed: true });
        return "failed";
      } finally {
        await awake?.release().catch(() => {});
      }
    },
  };
}
