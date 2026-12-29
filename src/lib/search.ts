/** Finding fractals and places by name. No React, no DOM. */

/** One fractal or place. */
export interface Found {
  slug: string;
  /** The place, or "" for the whole fractal. */
  id: string;
  name: string;
  /** What it belongs to: a family, or the fractal of a place. */
  of: string;
  /** The English name, if the other is in another language. */
  english?: string;
  /** Picture file. Places have none. */
  src?: string;
  paletteId?: string;
}
export type SearchList = readonly Found[];

/** Small letters without accents. The marks of Bangla and Hindi stay, as they are part of the word. */
export function plain(text: string): string {
  return text.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().normalize("NFC").replace(/['’]/g, "").trim();
}

/** All entries with every word that was typed, those that begin with the first one on top. With no words, the fractals. */
export function findIn(list: SearchList, typed: string): Found[] {
  const words = plain(typed).split(/\s+/).filter(Boolean);
  if (!words.length) return list.filter(({ id }) => !id);
  const ranked = list.flatMap((item) => {
    const own = plain(`${item.name} ${item.english ?? ""}`);
    const all = `${own} ${plain(item.of)}`;
    if (!words.every((word) => all.includes(word))) return [];
    const rank = own.startsWith(words[0]) ? 0 : ` ${own}`.includes(` ${words[0]}`) ? 1 : own.includes(words[0]) ? 2 : 3;
    return [{ item, rank: rank * 2 + (item.id ? 1 : 0) }];
  });
  return ranked.sort((a, b) => a.rank - b.rank).map(({ item }) => item);
}
