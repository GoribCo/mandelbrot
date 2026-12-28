"use client";

import { useSearchParams } from "next/navigation";

const NAME = "f";

interface Props {
  label: string;
  all: string;
  options: readonly { slug: string; name: string }[];
}

/** The filter before the address is known. */
export function GalleryFilterField({ label, all, options, value = "", onPick }: Props & { value?: string; onPick?: (slug: string) => void }) {
  return (
    <label>
      <span>{label}</span>
      <select value={value} onChange={(event) => onPick?.(event.target.value)}>
        <option value="">{all}</option>
        {options.map(({ slug, name }) => <option key={slug} value={slug}>{name}</option>)}
      </select>
    </label>
  );
}

/**
 * Shows one fractal's places, or all. The choice is in the address, so that it is still there on the
 * way back from a place. The pictures are plain page content, which a style hides.
 */
export function GalleryFilter(props: Props) {
  const asked = useSearchParams().get(NAME);
  const chosen = props.options.find(({ slug }) => slug === asked)?.slug ?? "";
  return (
    <>
      <GalleryFilterField {...props} value={chosen} onPick={(slug) => {
        history.replaceState(null, "", slug ? `?${NAME}=${slug}` : location.pathname);
      }} />
      {chosen && <style>{`[data-fractal]:not([data-fractal="${chosen}"]) { display: none; }`}</style>}
    </>
  );
}
