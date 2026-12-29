import { FRACTALS } from "./fractals.ts";
import { shareImageOf } from "./site.ts";

/** Every place of every fractal. */
export const PLACES = FRACTALS.flatMap(({ slug, places }) => places.map(({ id }) => ({ slug, id })));

/** Address of a place's own page, in English. */
export const placePath = (slug: string, id: string) => `/fractals/${slug}/${id}/`;

/** Its picture for links in chats and posts, made by scripts/make-share-pictures.mts. */
export const placeShareImage = (slug: string, id: string) => shareImageOf(`${slug}-${id}`);
