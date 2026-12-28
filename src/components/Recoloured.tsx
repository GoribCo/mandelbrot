"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState, type ComponentProps, type ReactNode } from "react";
import { DEFAULT_PALETTE, findPalette } from "@/lib/palettes";
import { usePreference } from "@/lib/preferences";

/** The colours chosen in the settings, or "" to leave each picture in its own. */
function useColours(): string {
  const chosen = usePreference("colours");
  return findPalette(chosen).id === chosen && chosen !== DEFAULT_PALETTE.id ? chosen : "";
}

type Props = Omit<ComponentProps<typeof Image>, "src" | "ref"> & {
  /** File name, without the ending. */
  name: string;
  src: string;
  /** The colours that `src` is drawn in. */
  own: string;
};

/**
 * Use `Picture`, which fills in the file. In other colours, the browser draws the picture itself
 * once it comes into view. Until then, and if that fails, the last one stays. It also draws a picture
 * whose file cannot be had, as happens offline.
 */
export function RecolouredImage({ name, src, own, alt, ...props }: Props) {
  const chosen = useColours();
  const [missing, setMissing] = useState(false);
  const colours = missing ? chosen || own : chosen === own ? "" : chosen;
  const image = useRef<HTMLImageElement>(null);
  const [drawn, setDrawn] = useState("");

  useEffect(() => {
    if (!colours || !image.current) return;
    let current: AbortController | undefined;
    const observer = new IntersectionObserver(async (entries) => {
      const { isIntersecting, target } = entries[entries.length - 1];
      current?.abort();
      if (!isIntersecting) return;
      const { signal } = (current = new AbortController());
      try {
        const { drawPicture } = await import("@/explorer/drawPicture");
        const url = await drawPicture(name, colours, target.clientWidth, signal);
        if (!url) return;
        observer.disconnect();
        setDrawn(url);
      } catch {
        // The picture stays as it is.
      }
    }, { rootMargin: "200px" });
    observer.observe(image.current);
    return () => {
      observer.disconnect();
      current?.abort();
    };
  }, [name, colours]);

  useEffect(() => () => URL.revokeObjectURL(drawn), [drawn]);

  return <Image {...props} ref={image} alt={alt} src={(colours && drawn) || src}
    onError={() => setMissing(true)} />;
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
