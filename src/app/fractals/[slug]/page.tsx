import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ChartFrame } from "@/components/ChartFrame";
import { JsonLd } from "@/components/JsonLd";
import { Questions } from "@/components/Questions";
import { SiteFooter } from "@/components/SiteFooter";
import { Tex } from "@/components/Tex";
import { FRACTALS, findFractal, fullName, type FractalInfo } from "@/config/fractals";
import { FRACTAL_QUESTIONS } from "@/config/questions";
import { IMAGES } from "@/images";
import { pageMetadata } from "@/lib/metadata";
import { articleSchema, breadcrumbSchema } from "@/lib/schema";
import { explorerHref, pixelSizeFor } from "@/lib/view";
import styles from "./fractal.module.css";

export const dynamicParams = false;

export function generateStaticParams() {
  return FRACTALS.map(({ slug }) => ({ slug }));
}

/** Shared by the page's metadata and its structured data. */
function describe(fractal: FractalInfo) {
  const name = fullName(fractal);
  return {
    // Search results cut off long titles.
    title: name.length > 30 ? `${name}: formula` : `${name}: formula and pictures`,
    description: `${fractal.summary} See the formula, places to visit and an interactive chart.`,
    path: `/fractals/${fractal.slug}/`,
    image: fractal.slug,
  };
}

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const fractal = findFractal(slug);
  if (!fractal) notFound();
  return pageMetadata({
    ...describe(fractal),
    imageAlt: `${fullName(fractal)}, drawn as a sea chart.`,
  });
}

export default async function FractalPage({ params }: Props) {
  const { slug } = await params;
  const fractal = findFractal(slug);
  if (!fractal) notFound();
  const { summary, body, formula, formulaNote, home, places } = fractal;
  const name = fullName(fractal);
  const picture = IMAGES[slug];
  const pixel = pixelSizeFor({ kind: fractal.slug, zoom: 1 }, picture.width, picture.height);
  const range = {
    left: home.x - (picture.width / 2) * pixel,
    right: home.x + (picture.width / 2) * pixel,
    bottom: home.y - (picture.height / 2) * pixel,
    top: home.y + (picture.height / 2) * pixel,
  };

  return (
    <>
      <JsonLd data={articleSchema({ ...describe(fractal), about: [{ name, description: summary }] })} />
      <JsonLd data={breadcrumbSchema([[name, `/fractals/${slug}/`]])} />
      <article className={styles.article}>
        <div className={styles.text}>
          <h1>{name}</h1>
          <p className={styles.summary}>{summary}</p>
          <div>
            <div className="formula"><Tex block>{formula}</Tex></div>
            <p className={styles.note}>{formulaNote}</p>
          </div>
          <Link href={explorerHref(fractal.slug)} className="button">Explore this fractal</Link>
        </div>
        <ChartFrame range={range} columns={6} rows={5} realAxes={fractal.realAxes} className={styles.chart}>
          <Image src={picture} alt={`${name}, whole view.`} loading="eager" fetchPriority="high" />
        </ChartFrame>
        <div className={styles.body}>
          {body.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}
        </div>
      </article>

      <section className={styles.places} aria-labelledby="places">
        <h2 id="places">Places to visit</h2>
        <ul>
          {places.map((place) => (
            <li key={place.id}>
              <Image src={IMAGES[`${slug}-${place.id}`]} alt={`${place.name} in the ${name}`} />
              <h3><Link href={explorerHref(fractal.slug, place)}>{place.name}</Link></h3>
              <p>{place.note}</p>
            </li>
          ))}
        </ul>
      </section>
      <Questions title={`Questions about the ${name}`} questions={FRACTAL_QUESTIONS[fractal.slug]} />
      <SiteFooter />
    </>
  );
}
