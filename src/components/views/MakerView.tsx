import type { Metadata } from "next";
import { Suspense } from "react";
import { BrowserOnly } from "@/components/BrowserOnly";
import { JsonLd } from "@/components/JsonLd";
import { RichText } from "@/components/RichText";
import { SiteFooter } from "@/components/SiteFooter";
import { PLANT_PATH, SNOWFLAKE_PATH } from "@/lib/config/site";
import { UI } from "@/lib/i18n";
import { localPath, type Lang } from "@/lib/i18n/languages";
import { pageMetadata } from "@/lib/metadata";
import { appSchema, breadcrumbSchema } from "@/lib/schema";
import { PlantMaker } from "@/components/makers/PlantMaker";
import { SnowflakeMaker } from "@/components/makers/SnowflakeMaker";
import styles from "@/components/makers/Workshop.module.css";

const MAKERS = {
  snowflake: { path: SNOWFLAKE_PATH, image: "snowflakes.jpg", Maker: SnowflakeMaker },
  plant: { path: PLANT_PATH, image: "plants.jpg", Maker: PlantMaker },
} as const;
export type MakerId = keyof typeof MAKERS;

export function makerMetadata(lang: Lang, id: MakerId): Metadata {
  const { title, description, imageAlt } = UI[lang].makers[id];
  return pageMetadata({ lang, title, description, imageAlt, path: MAKERS[id].path, image: MAKERS[id].image });
}

/** A page to make a fractal of one's own. */
export function MakerView({ lang, id }: { lang: Lang; id: MakerId }) {
  const { makers, nav, palettes, controls: { share, copy, copied } } = UI[lang];
  const { path, image, Maker } = MAKERS[id];
  const { heading, intro, title, description, about } = makers[id];
  const waiting = <div className={styles.waiting}><noscript><p>{makers.noScript}</p></noscript></div>;
  return (
    <>
      <JsonLd data={appSchema({ lang, name: title, description, path, image })} />
      <JsonLd data={breadcrumbSchema(lang, nav.home, [[nav.make, "/make/"], [heading, path]])} />
      <header className={styles.intro}>
        <h1>{heading}</h1>
        <p className="lead">{intro}</p>
      </header>
      {/* What to show is in the address, which only the browser knows. */}
      <Suspense fallback={waiting}>
        <BrowserOnly fallback={waiting}>
          <Maker words={{ text: makers, palettes, share, copy, copied }} path={localPath(lang, path)} />
        </BrowserOnly>
      </Suspense>
      <section className={`band ${styles.about}`} data-depth="1" aria-labelledby="about">
        <h2 id="about">{makers.how}</h2>
        <div>{about.map((words) => <p key={words}><RichText lang={lang}>{words}</RichText></p>)}</div>
      </section>
      <SiteFooter lang={lang} />
    </>
  );
}
