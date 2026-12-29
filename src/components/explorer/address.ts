/** What the address of the explorer asks for. */
import { findTour, tourView } from "@/lib/config/tours";
import { DEFAULT_PALETTE } from "@/lib/palettes";
import { readPreference } from "@/lib/preferences";
import { randomSpot, spotView, type Spot } from "@/lib/randomPlace";
import type { ViewState } from "@/lib/view";
import { parseView, serialiseView } from "@/lib/viewLink";
import type { Panel } from "./panels/types";
import type { TourStop } from "./Tour";

/** The colours chosen in the site's settings, for addresses that name none. */
export const preferredColours = () => readPreference("colours") || DEFAULT_PALETTE.id;

/** Values of `open=` in an address, and the panels they open. The page "Make" links to them. */
const OPEN: Record<string, Panel> = { save: "save", formula: "go" };
export const askedPanel = (query: URLSearchParams): Panel | null => OPEN[query.get("open") ?? ""] ?? null;

/** An address can name a view, or a tour to start. One that names neither starts somewhere else every time. */
export function readAddress(query: URLSearchParams): { view: ViewState; tour: TourStop | null; spot?: Spot } {
  const id = findTour(query.get("tour"));
  if (id) return { view: tourView(id, 0, preferredColours()), tour: { id, stop: 0 } };
  if (["f", "x", "y", "z"].some((name) => query.has(name))) return { view: parseView(query, preferredColours()), tour: null };
  const spot = randomSpot();
  return { view: spotView(spot, readPreference("colours")), tour: null, spot };
}

/** The address bar lags slightly behind the view, so build the link afresh. */
export function linkTo(view: ViewState): string {
  return `${window.location.origin}${window.location.pathname}?${serialiseView(view, true)}`;
}
