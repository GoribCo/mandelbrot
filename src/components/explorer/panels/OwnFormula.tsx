"use client";

import { useState } from "react";
import type { ExplorerText } from "@/lib/i18n";
import type { FractalParams } from "@/lib/fractals";
import { FUNCTIONS, LONGEST_RULE, isProblem, readRule, type RuleProblem } from "@/lib/fractals/ownFormula";
import styles from "@/components/explorer/Explorer.module.css";

type Settings = Partial<FractalParams> & { rule: string };

/** Formulas to start from. Those with a constant draw a Julia set. */
const EXAMPLES: readonly Settings[] = [
  { rule: "z^3 + c/z" },
  { rule: "c sin(z)" },
  { rule: "z^-2 + c" },
  { rule: "conj(z)^3 + c" },
  { rule: "sin(z^2) + c" },
  { rule: "z^z + c" },
  { rule: "z^2 + c^3" },
  { rule: "(|re(z)| + i|im(z)|)^3 + c" },
  { rule: "z^2 + c/z^2", fixed: true, juliaRe: -0.1, juliaIm: 0.1 },
  { rule: "z - (z^3 - 1)/(3z^2)", fixed: true, juliaRe: 0, juliaIm: 0 },
];

/** Where people type a formula of their own. */
export function OwnFormula({ text: { own: text }, params, onChange, onExample }: {
  text: ExplorerText;
  params: FractalParams;
  onChange: (params: Settings) => void;
  /** Also goes back to the whole picture. */
  onExample: (params: Settings) => void;
}) {
  const [typed, setTyped] = useState(params.rule);
  const [seen, setSeen] = useState(params.rule);
  // A link or an example brought another one.
  if (params.rule !== seen) {
    setSeen(params.rule);
    if (typed.trim() !== params.rule) setTyped(params.rule);
  }
  const read = readRule(typed);
  const wrong = isProblem(read) ? read : null;
  const say = (problem: RuleProblem) => text.problems[problem.type].replaceAll("{part}", () => ("part" in problem ? problem.part : ""));

  return (
    <div className={styles.group}>
      <div className={styles.rule}>
        <label htmlFor="own-rule">{text.label}</label>
        <div>
          <span aria-hidden="true">z →</span>
          <input id="own-rule" value={typed} maxLength={LONGEST_RULE} autoComplete="off" autoCapitalize="none" autoCorrect="off" spellCheck={false} enterKeyHint="done"
            aria-invalid={wrong !== null} aria-describedby="own-rule-note"
            onChange={(event) => {
              const next = event.target.value;
              setTyped(next);
              if (!isProblem(readRule(next))) onChange({ rule: next.trim() });
            }}
            onKeyDown={(event) => {
              // Puts the keyboard of a phone away.
              if (event.key === "Enter") event.currentTarget.blur();
            }} />
        </div>
        <p id="own-rule-note" className={styles.note} role="status">{wrong ? say(wrong) : text.note}</p>
      </div>
      <label className={styles.field}>
        <span>{text.meaning}</span>
        <select value={params.fixed ? "fixed" : "point"} onChange={(event) => onChange({ rule: params.rule, fixed: event.target.value === "fixed" })}>
          <option value="point">{text.point}</option>
          <option value="fixed">{text.fixed}</option>
        </select>
      </label>
      <details className={styles.more}>
        <summary>{text.examples}</summary>
        <ul className={styles.examples}>
          {EXAMPLES.map((example) => (
            <li key={example.rule}>
              <button type="button" aria-current={example.rule === params.rule ? "true" : undefined}
                onClick={() => onExample({ fixed: false, ...example })}>{example.rule}</button>
            </li>
          ))}
        </ul>
      </details>
      <details className={styles.more}>
        <summary>{text.help}</summary>
        <dl className={styles.signs}>
          <dt>z, c</dt><dd>{text.letters}</dd>
          <dt>i, e, pi, 2.5</dt><dd>{text.numbers}</dd>
          <dt>+ − * / ^ ( )</dt><dd>{text.signs}</dd>
          <dt>|z|</dt><dd>{text.size}</dd>
          <dt>{FUNCTIONS.map((name) => `${name}( )`).join(" ")}</dt><dd>{text.functions}</dd>
        </dl>
      </details>
    </div>
  );
}
