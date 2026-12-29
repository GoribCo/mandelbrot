"use client";

import { useEffect, useState } from "react";
import type { PointPath } from "@/lib/fractals/path";
import { notesFor, type Note } from "@/lib/pointSound";

const NOTE_SECONDS = 0.17;

/** Plays notes one after another. A browser allows sound only after a click, so make it in one. */
class Player {
  private context: AudioContext | null = null;
  private output: GainNode | null = null;
  private timers: ReturnType<typeof setTimeout>[] = [];

  play(notes: readonly Note[], onNote: (note: Note | null) => void): void {
    this.stop();
    const context = (this.context ??= new AudioContext());
    void context.resume();
    const output = context.createGain();
    output.gain.value = 0.3;
    output.connect(context.destination);
    this.output = output;
    const start = context.currentTime + 0.05;
    notes.forEach(({ pitch, pan }, i) => {
      const at = start + i * NOTE_SECONDS;
      const tone = context.createOscillator();
      const volume = context.createGain();
      const side = context.createStereoPanner();
      tone.type = "triangle";
      tone.frequency.value = 440 * 2 ** ((pitch - 69) / 12);
      side.pan.value = pan * 0.7;
      // Struck like a xylophone. High notes sound louder than low ones, so take them down a little.
      volume.gain.setValueAtTime(0, at);
      volume.gain.linearRampToValueAtTime(1 - (pitch - 45) / 120, at + 0.01);
      volume.gain.exponentialRampToValueAtTime(0.001, at + 0.5);
      tone.connect(volume).connect(side).connect(output);
      tone.start(at);
      tone.stop(at + 0.55);
    });
    this.timers = notes.map((note, i) => setTimeout(() => onNote(note), 50 + i * NOTE_SECONDS * 1000));
    this.timers.push(setTimeout(() => onNote(null), 50 + notes.length * NOTE_SECONDS * 1000));
  }

  stop(): void {
    this.timers.forEach(clearTimeout);
    this.timers = [];
    if (this.context && this.output) this.output.gain.setTargetAtTime(0, this.context.currentTime, 0.02);
    this.output = null;
  }

  close(): void {
    this.stop();
    void this.context?.close();
    this.context = null;
  }
}

/** The sound of a point's path. Once it is on, every point that is held sounds. */
export function usePointSound(listening: boolean) {
  const [player] = useState(() => new Player());
  const [on, setOn] = useState(false);
  const [note, setNote] = useState<Note | null>(null);

  useEffect(() => () => player.close(), [player]);
  useEffect(() => {
    if (!listening) player.stop();
  }, [listening, player]);

  const play = (path: PointPath) => player.play(notesFor(path), setNote);
  const stop = () => {
    player.stop();
    setNote(null);
  };
  return {
    on,
    /** Where the path is right now, if it sounds. */
    point: listening ? note?.point ?? null : null,
    play,
    stop,
    toggle(path: PointPath) {
      setOn(!on);
      if (on) stop();
      else play(path);
    },
  };
}
