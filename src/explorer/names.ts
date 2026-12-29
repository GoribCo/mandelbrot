import type { FractalKind } from "@/fractals";
import type { ExplorerText } from "@/i18n";

/** The names and words of a fractal in the language of the page. */
export const fractalText = (text: ExplorerText, kind: FractalKind) => text.fractals.find(({ slug }) => slug === kind)!;

/** How the names of saved files begin. */
export const fileName = (kind: FractalKind): string => (kind === "own" ? "formula" : kind);
