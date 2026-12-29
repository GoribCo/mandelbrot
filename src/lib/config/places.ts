import { FRACTALS } from "./fractals.ts";
import { shareImageOf } from "./site.ts";

/** Every place of every fractal. */
export const PLACES = FRACTALS.flatMap(({ slug, places }) => places.map(({ id }) => ({ slug, id })));

export { placePath } from "./paths.ts";

/** Its picture for links in chats and posts, made by scripts/make-share-pictures.mts. */
export const placeShareImage = (slug: string, id: string) => shareImageOf(`${slug}-${id}`);
