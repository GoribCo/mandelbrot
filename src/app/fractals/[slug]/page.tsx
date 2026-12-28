import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ChartFrame } from "@/components/ChartFrame";
import { SiteFooter } from "@/components/SiteFooter";
import { Tex } from "@/components/Tex";
import { FRACTALS, findFractal } from "@/config/fractals";
import { IMAGES } from "@/images";
import { pageMetadata } from "@/lib/metadata";
import { explorerHref, pixelSizeFor } from "@/lib/view";
import styles from "./fractal.module.css";

export const dynamicParams = false;

export function generateStaticParams() {
  return FRACTALS.map(({ slug }) => ({ slug }));
}

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const fractal = findFractal(slug);
  if (!fractal) notFound();
  return pageMetadata({
    title: fractal.name,
    description: `${fractal.summary} See the formula, places worth visiting, and an interactive chart.`,
    path: `/fractals/${slug}/`,
    image: slug,
    imageAlt: `${fractal.name}, drawn as a sea chart.`,
  });
}

export default async function FractalPage({ params }: Props) {
  const { slug } = await params;
  const fractal = findFractal(slug);
  if (!fractal) notFound();
  const { name, summary, body, formula, formulaNote, home, places } = fractal;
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
        <ChartFrame range={range} columns={6} rows={5} className={styles.chart}>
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
              <Image src={IMAGES[`${slug}-${place.id}`]} alt="" />
              <h3><Link href={explorerHref(fractal.slug, place)}>{place.name}</Link></h3>
              <p>{place.note}</p>
            </li>
          ))}
        </ul>
      </section>
      <SiteFooter />
    </>
  );
}
