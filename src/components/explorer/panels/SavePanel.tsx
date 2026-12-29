import { useEffect, useState } from "react";
import { canMakeVideo } from "@/lib/drawing/makeVideo";
import type { ExplorerText } from "@/lib/i18n";
import type { ViewState } from "@/lib/view";
import { linkTo } from "../address";
import { fractalText } from "../names";
import type { PanelProps } from "./types";
import styles from "@/components/explorer/Explorer.module.css";

const RESULT_MS = 2500;

/** Pictures, videos, links and the code for other websites. */
export function SavePanel({ text, view, actions }: PanelProps) {
  return (
    <div className={styles.buttons}>
      <button type="button" onClick={() => actions.open("picture")}>{text.save}</button>
      {canMakeVideo() && <button type="button" onClick={() => actions.open("video")}>{text.saveVideo}</button>}
      <CopyLink text={text} view={view} />
      <ShareLink text={text} view={view} />
      <button type="button" onClick={() => actions.open("embed")}>{text.embed}</button>
    </div>
  );
}

/** Opens the device's own share menu. Browsers without one have the copy button. */
function ShareLink({ text, view }: { text: ExplorerText; view: ViewState }) {
  if (!navigator.share) return null;
  const share = async () => {
    try {
      await navigator.share({ title: fractalText(text, view.kind).full, url: linkTo(view) });
    } catch {
      // Closed without sharing.
    }
  };
  return <button type="button" onClick={share}>{text.share}</button>;
}

function CopyLink({ text, view }: { text: ExplorerText; view: ViewState }) {
  const [result, setResult] = useState<"copied" | "failed" | null>(null);

  useEffect(() => {
    if (!result) return;
    const timer = setTimeout(() => setResult(null), RESULT_MS);
    return () => clearTimeout(timer);
  }, [result]);

  async function copy() {
    try {
      await navigator.clipboard.writeText(linkTo(view));
      setResult("copied");
    } catch {
      setResult("failed");
    }
  }

  return (
    <button type="button" onClick={copy} aria-live="polite">
      {result === "copied" ? text.copied : result === "failed" ? text.copyFailed : text.copy}
    </button>
  );
}
