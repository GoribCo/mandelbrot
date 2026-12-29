import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { GalleryFilter, GalleryFilterField } from "@/components/GalleryFilter";
import { JsonLd } from "@/components/JsonLd";
import { Picture } from "@/components/Picture";
import { SiteFooter } from "@/components/SiteFooter";
import { PLACES, placePath } from "@/lib/config/places";
import { absoluteUrl } from "@/lib/config/site";
import { UI, fill, fractalsIn } from "@/lib/i18n";
import { localPath, type Lang } from "@/lib/i18n/languages";
import { pageMetadata } from "@/lib/metadata";
import { breadcrumbSchema } from "@/lib/schema";
import styles from "./gallery.module.css";

const PATH = "/gallery/";
const count = String(PLACES.length);

export function galleryMetadata(lang: Lang): Metadata {
  const { title, description, imageAlt } = UI[lang].gallery;
  return pageMetadata({ lang, title: fill(title, { count }), description: fill(description, { count }), imageAlt, path: PATH, image: "gallery.jpg" });
}

/** Every place, by fractal. */
export function GalleryView({ lang }: { lang: Lang }) {
  const { gallery, fractal: words, nav } = UI[lang];
  const fractals = fractalsIn(lang);
  const filter = { label: gallery.filter, all: gallery.all, options: fractals.map(({ slug, full }) => ({ slug, name: full })) };
  return (
    <>
      <JsonLd
        data={{
          "@type": "ItemList",
          name: fill(gallery.title, { count }),
          itemListElement: fractals.flatMap(({ slug, places }) => places.map(({ id, name }) => ({ id, name, slug }))).map(({ slug, id, name }, i) => ({
            "@type": "ListItem", position: i + 1, name, url: absoluteUrl(localPath(lang, placePath(slug, id))),
          })),
        }}
      />
      <JsonLd data={breadcrumbSchema(lang, nav.home, [[nav.fractals, "/fractals/"], [nav.gallery, PATH]])} />
      <header className={styles.top}>
        <div>
          <h1>{nav.gallery}</h1>
          <p className="lead">{fill(gallery.intro, { count })}</p>
        </div>
        <Suspense fallback={<GalleryFilterField {...filter} />}><GalleryFilter {...filter} /></Suspense>
      </header>
      {fractals.map(({ slug, full, places }) => (
        <section key={slug} data-fractal={slug} className={styles.group} aria-labelledby={slug}>
          <h2 id={slug}><Link href={localPath(lang, `/fractals/${slug}/`)} prefetch={false}>{full}</Link></h2>
          <ul>
            {places.map((place) => (
              <li key={place.id}>
                {/* Loading 192 pages ahead would cost visitors a lot of data. */}
                <Link href={localPath(lang, placePath(slug, place.id))} prefetch={false}>
                  <Picture name={`${slug}-${place.id}`} paletteId={place.paletteId} alt={fill(words.placeAlt, { place: place.name, name: full })} sizes="(max-width: 52rem) 50vw, 33vw" />
                  <span>{place.name}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ))}
      <div className={styles.end} />
      <SiteFooter lang={lang} />
    </>
  );
}
