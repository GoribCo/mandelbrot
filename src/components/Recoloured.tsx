"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState, type ComponentProps, type ReactNode } from "react";
import { BASE_PATH } from "@/config/site";
import { DEFAULT_PALETTE, PALETTES, findPalette } from "@/lib/palettes";
import { usePreference } from "@/lib/preferences";

/** The colours chosen in the settings, or "" to leave each picture in its own. */
function useColours(): string {
  const chosen = usePreference("colours");
  return PALETTES.some(({ id }) => id === chosen) && chosen !== DEFAULT_PALETTE.id ? chosen : "";
}

type Props = Omit<ComponentProps<typeof Image>, "src" | "onError"> & {
  /** File name, without the ending. */
  name: string;
  src: string;
  /** The colours that `src` is drawn in. */
  own: string;
};

/** Use `Picture`, which fills in the file. */
export function RecolouredImage({ name, src, own, alt, ...props }: Props) {
  const colours = useColours();
  /** Offline, only the pictures seen before are there. The first one is the likeliest. */
  const [missing, setMissing] = useState("");
  // EarlyScript hides the pictures until they have the chosen colours.
  useEffect(() => document.documentElement.removeAttribute("data-recolour"), []);
  const other = colours && colours !== own && colours !== missing;
  return (
    <Image
      {...props}
      alt={alt}
      src={other ? `${BASE_PATH}/pictures/${colours}/${name}.webp` : src}
      data-picture=""
      onError={() => other && setMissing(colours)}
    />
  );
}

/** A link to a spot in the explorer, which opens in the chosen colours like the picture beside it. */
export function SpotLink({ href, ...props }: ComponentProps<typeof Link> & { href: string }) {
  const colours = useColours();
  return <Link {...props} href={colours ? href.replace(/([?&]p=)\w+/, `$1${colours}`) : href} />;
}

/** The key to the charts on the home page, in the colours of the pictures. */
export function Legend({ entries }: { entries: Record<"land" | "water" | "contour", { name: string; note: ReactNode }> }) {
  const { stops, inside, contour } = findPalette(useColours());
  const backgrounds = {
    land: inside,
    water: `linear-gradient(90deg, ${stops.slice(1, 5).join(", ")})`,
    contour: contour && `repeating-linear-gradient(100deg, ${contour} 0 1.5px, ${stops[2]} 1.5px 1.1rem)`,
  };
  return (
    <dl>
      {(["land", "water", "contour"] as const).map((key) => {
        const background = backgrounds[key];
        // Only some colours come with contour lines.
        return background && (
          <div key={key}>
            <dt><i style={{ background }} />{entries[key].name}</dt>
            <dd>{entries[key].note}</dd>
          </div>
        );
      })}
    </dl>
  );
}
