import type { Change } from "@/components/chart/moves";
import type { TourId } from "@/lib/config/tours";
import type { ExplorerText } from "@/lib/i18n";
import type { ViewState } from "@/lib/view";
import type { ColourFlow } from "../hooks/useColourFlow";
import type { Probing } from "../hooks/useFollowedPoint";

/** The panels of the explorer, in the order of their buttons. Their names are `tabs` in contents/ui/. */
export const PANELS = ["go", "colours", "save"] as const;
export type Panel = (typeof PANELS)[number];

/** Windows over the explorer. */
export type Dialog = "picture" | "video" | "embed";

/** What the panels can do, besides changing the view. */
export interface Actions {
  reset: () => void;
  surprise: () => void;
  fullScreen: () => void;
  startTour: (id: TourId) => void;
  open: (dialog: Dialog) => void;
  setFlow: (next: ColourFlow) => void;
  follow: (next: Probing | null) => void;
  takeThumbnail: () => string;
}

/** What every panel gets. */
export interface PanelProps {
  text: ExplorerText;
  view: ViewState;
  /** Takes a new view, or a change to the one on show. */
  onChange: (next: ViewState | Change) => void;
  actions: Actions;
}
