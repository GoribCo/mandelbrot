"use client";

import type { ColourFlow } from "../hooks/useColourFlow";
import type { Probing } from "../hooks/useFollowedPoint";
import { ColoursPanel } from "./ColoursPanel";
import { GoPanel } from "./GoPanel";
import { SavePanel } from "./SavePanel";
import { PANELS, type Panel, type PanelProps } from "./types";
import styles from "@/components/explorer/Explorer.module.css";

/** Three buttons, each with a panel of its own. Pressing the open one puts it away. */
export function Controls({ numbers, panel, onPanel, uncover, flow, probing, ...props }: PanelProps & {
  numbers: string;
  panel: Panel | null;
  onPanel: (next: Panel | null) => void;
  uncover: () => void;
  flow: ColourFlow;
  probing: Probing | null;
}) {
  const { text } = props;
  const panels: Record<Panel, React.ReactNode> = {
    go: <GoPanel {...props} numbers={numbers} probing={probing} uncover={uncover} />,
    colours: <ColoursPanel {...props} flow={flow} />,
    save: <SavePanel {...props} />,
  };

  return (
    <form
      className={styles.controls}
      onSubmit={(event) => event.preventDefault()}
      onKeyDown={(event) => {
        if (event.key !== "Escape" || !panel) return;
        onPanel(null);
        event.currentTarget.querySelector<HTMLElement>('[aria-expanded="true"]')?.focus();
      }}
    >
      <h1 className={styles.hidden}>{text.title}</h1>
      <div className={styles.tabs}>
        {PANELS.map((id) => (
          <button key={id} type="button" aria-expanded={panel === id} aria-controls={`panel-${id}`}
            onClick={() => onPanel(panel === id ? null : id)}>{text.tabs[id]}</button>
        ))}
      </div>
      {PANELS.map((id) => <div key={id} id={`panel-${id}`} className={styles.panel} hidden={panel !== id}>{panels[id]}</div>)}
    </form>
  );
}
