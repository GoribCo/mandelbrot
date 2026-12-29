"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState, type ComponentProps, type ReactNode } from "react";
import { BASE_PATH, shareImageOf } from "@/lib/config/site";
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
  /** Its file. Without one, the browser draws the picture. */
  src?: string;
  /** Its usual colours. */
  own: string;
};

/** An empty chart, to hold the place of a picture that is not drawn yet. */
const emptyChart = (paletteId: string, width: unknown, height: unknown) =>
  `data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}"><path fill="${findPalette(paletteId).stops[2]}" d="M0 0h${width}v${height}H0z"/></svg>`)}`;

/**
 * Use `Picture`, which fills in the file. The browser itself draws places, which have no file, and
 * any picture in other colours, once it comes into view. Until then, and if that fails, the last one
 * stays. It also draws a picture whose file cannot be had, as happens offline.
 *
 * The build makes a picture of each place for shared links. It stands in where no scripts run, as in
 * some search engines, and where drawing fails.
 */
export function RecolouredImage({ name, src, own, alt, ...props }: Props) {
  const chosen = useColours();
  const [missing, setMissing] = useState(false);
  const colours = missing || !src ? chosen || own : chosen === own ? "" : chosen;
  const image = useRef<HTMLImageElement>(null);
  const [drawn, setDrawn] = useState("");

  const standIn = src ? undefined : `${BASE_PATH}/og/${shareImageOf(name)}`;
  // A printer needs these before anybody scrolls to them.
  const atOnce = !src && props.loading === "eager";

  useEffect(() => {
    if (!colours || !image.current) return;
    let current: AbortController | undefined;
    const draw = async (target: Element) => {
      const { signal } = (current = new AbortController());
      try {
        const { drawPicture } = await import("@/lib/drawing/drawPicture");
        const url = await drawPicture(name, colours, target.clientWidth, signal);
        if (!url) return;
        observer.disconnect();
        setDrawn(url);
      } catch {
        if (standIn && !signal.aborted) setDrawn((last) => last || standIn);
      }
    };
    const observer = new IntersectionObserver((entries) => {
      const { isIntersecting, target } = entries[entries.length - 1];
      current?.abort();
      if (isIntersecting) void draw(target);
    }, { rootMargin: "200px" });
    if (atOnce) void draw(image.current);
    else observer.observe(image.current);
    return () => {
      observer.disconnect();
      current?.abort();
    };
  }, [name, colours, standIn, atOnce]);

  useEffect(() => () => URL.revokeObjectURL(drawn), [drawn]);

  return (
    <>
      {standIn && <noscript><Image {...props} data-place alt={alt} src={standIn} /></noscript>}
      <Image {...props} ref={image} alt={alt} data-place={src ? undefined : true}
        src={(colours && drawn) || src || emptyChart(colours, props.width, props.height)}
        onError={() => setMissing(true)} />
    </>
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
