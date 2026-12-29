import { familiesIn, fractalsIn } from "@/lib/i18n";
import type { Lang } from "@/lib/i18n/languages";
import { IMAGES } from "@/lib/images";
import type { SearchList } from "./search";

/** The names that the search looks through, as a file of its own in each language. */
export function searchResponse(lang: Lang): Response {
  const english = fractalsIn("en");
  const other = (name: string, inEnglish: string) => (name === inEnglish ? undefined : inEnglish);
  const list: SearchList = familiesIn(lang).flatMap((family) => family.fractals.flatMap(({ slug, full, places }) => {
    const twin = english.find((fractal) => fractal.slug === slug)!;
    return [
      { slug, id: "", name: full, of: family.name, english: other(full, twin.full), src: IMAGES[slug]?.src },
      ...places.map(({ id, name, paletteId }, i) => ({ slug, id, name, of: full, english: other(name, twin.places[i].name), paletteId })),
    ];
  }));
  return Response.json(list);
}
