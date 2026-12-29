import type { ComponentProps } from "react";
import { IMAGES } from "@/lib/images";
import { DEFAULT_PALETTE } from "@/lib/palettes";
import { pictureNamed } from "@/lib/pictures";
import { RecolouredImage } from "./Recoloured";

type Props = Omit<ComponentProps<typeof RecolouredImage>, "src" | "own" | "width" | "height"> & {
  /** The colours it was drawn in, if not the usual ones. */
  paletteId?: string;
};

/** A drawn picture, which follows the colours chosen in the settings. */
export function Picture({ name, paletteId = DEFAULT_PALETTE.id, ...props }: Props) {
  const { width, height } = pictureNamed(name);
  return <RecolouredImage {...props} name={name} own={paletteId} src={IMAGES[name]?.src} width={width} height={height} />;
}
