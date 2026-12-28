import Image from "next/image";
import Link from "next/link";
import { JsonLd } from "@/components/JsonLd";
import { HeroChart } from "@/components/HeroChart";
import { Questions } from "@/components/Questions";
import { SiteFooter } from "@/components/SiteFooter";
import { FRACTALS, fullName } from "@/config/fractals";
import { SITE_QUESTIONS } from "@/config/questions";
import { explorerHref } from "@/lib/view";
import { SITE_NAME, absoluteUrl } from "@/config/site";
import { IMAGES } from "@/images";
import { pageMetadata } from "@/lib/metadata";
import styles from "./home.module.css";

export const metadata = pageMetadata({
  title: `${SITE_NAME}: explore the Mandelbrot set and more`,
  description:
    "Chart the Mandelbrot set, Julia sets, the Burning Ship and nine more fractals. Read how each works, then zoom in up to a trillion times.",
  path: "/",
  image: "home",
  imageAlt: "The Mandelbrot set drawn as a sea chart, with buff land and blue contoured water.",
});

/** One place from each fractal, drawn in the explorer's other colours. */
const SIGHTS = FRACTALS.flatMap((fractal) => {
  const place = fractal.places.findLast(({ paletteId }) => paletteId);
  return place ? [{ fractal, place }] : [];
});

export default function Home() {
  return (
    <>
      <JsonLd
        data={{
          "@type": "ItemList",
          name: "The twelve fractals",
          itemListElement: FRACTALS.map((fractal, i) => ({
            "@type": "ListItem", position: i + 1, name: fullName(fractal), url: absoluteUrl(`/fractals/${fractal.slug}/`),
          })),
        }}
      />
      <section className={styles.hero}>
        <div className={styles.intro}>
          <h1>Twelve coastlines that never end</h1>
          <p>
            These shapes come from short formulas, repeated. Zoom in anywhere along the shore and there is more shore.
          </p>
          <Link href="/explorer/" className="button">Open the explorer</Link>
        </div>
        <HeroChart />
      </section>

      <section className={styles.legend} aria-labelledby="legend">
        <h2 id="legend">Reading a chart</h2>
        <dl>
          <div>
            <dt><i style={{ background: "var(--land)" }} />Land</dt>
            <dd>Points that stay put. Repeat the formula for ever and the numbers never run away.</dd>
          </div>
          <div>
            <dt><i style={{ background: "linear-gradient(90deg, #dff0f1, #b5dbe5, #7fbdd2, #4796b3)" }} />Water</dt>
            <dd>Points that escape. The colour shows how many steps it took, so it changes fastest near the coast.</dd>
          </div>
          <div>
            <dt><i className={styles.contour} />Contour</dt>
            <dd>A line where the count goes up by one step. Close lines mean a small move changes a lot.</dd>
          </div>
        </dl>
      </section>

      <section id="fractals" className={styles.fractals} aria-labelledby="fractals-title">
        <h2 id="fractals-title">The twelve fractals</h2>
        <ul>
          {FRACTALS.map(({ slug, name, summary }) => (
            <li key={slug}>
              <Image src={IMAGES[slug]} alt={`${name}, whole view`} sizes="(max-width: 40rem) 100vw, 33vw" />
              <div>
                <h3><Link href={`/fractals/${slug}/`}>{name}</Link></h3>
                <p>{summary}</p>
              </div>
            </li>
          ))}
        </ul>
      </section>
      <section className={styles.sights} aria-labelledby="sights">
        <h2 id="sights">The same coasts in other colours</h2>
        <p>Each picture opens that exact spot in the explorer.</p>
        <ul>
          {SIGHTS.map(({ fractal, place }) => (
            <li key={fractal.slug}>
              <Link href={explorerHref(fractal.slug, place)}>
                <Image src={IMAGES[`${fractal.slug}-${place.id}`]} alt={`${place.name} in the ${fullName(fractal)}`} />
                <span>{place.name}</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>
      <Questions title="Common questions" questions={SITE_QUESTIONS} />
      <SiteFooter />
    </>
  );
}
