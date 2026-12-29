import type { ExplorerText } from "@/lib/i18n";
import type { JobState } from "./useLongJob";
import styles from "@/components/explorer/Explorer.module.css";

/** How far it is, and how long it will still take. */
export function JobProgress({ text, title, state: { share, minutes } }: {
  text: ExplorerText;
  title: string;
  state: Extract<JobState, { step: "making" }>;
}) {
  return (
    <label className={styles.making}>
      <span>
        {title}{" "}
        {minutes !== null && (minutes < 1 ? text.videoSoon : text.videoLeft.replace("{number}", String(Math.ceil(minutes))))}
      </span>
      <progress value={share} />
    </label>
  );
}

/** Opens the device's own share menu, where it takes files. */
export function ShareFile({ state, children }: { state: JobState; children: string }) {
  if (state.step !== "done" || typeof navigator.canShare !== "function" || !navigator.canShare({ files: [state.file] })) return null;
  return <button type="button" onClick={() => navigator.share({ files: [state.file] }).catch(() => {})}>{children}</button>;
}
