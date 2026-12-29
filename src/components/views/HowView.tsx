import type { Metadata } from "next";
import Link from "next/link";
import { JsonLd } from "@/components/JsonLd";
import { OrbitFigure } from "@/components/OrbitFigure";
import { RichText } from "@/components/RichText";
import { SiteFooter } from "@/components/SiteFooter";
import { Tex } from "@/components/Tex";
import { HISTORY_PATH } from "@/lib/config/history";
import { UI } from "@/lib/i18n";
import { localPath, type Lang } from "@/lib/i18n/languages";
import { pageMetadata } from "@/lib/metadata";
import { articleSchema, breadcrumbSchema } from "@/lib/schema";
import { explorerHref } from "@/lib/viewLink";
import styles from "./how.module.css";

const PATH = "/how-it-works/";
const ORBITS = [[-0.4, 0.55], [-0.12, 0.75], [0.35, 0.5]] as const;

export function howMetadata(lang: Lang): Metadata {
  const { title, description, imageAlt } = UI[lang].how;
  return pageMetadata({ lang, title, description, imageAlt, path: PATH, image: "how-it-works.png" });
}

export function HowView({ lang }: { lang: Lang }) {
  const { how, nav, tex, history } = UI[lang];
  const { title, description, subjects } = how;
  const rich = (text: string) => <p key={text}><RichText lang={lang}>{text}</RichText></p>;
  return (
    <>
      <JsonLd data={articleSchema({ lang, title, description, path: PATH, image: "how-it-works.png", about: subjects.map((name) => ({ name })) })} />
      <JsonLd data={breadcrumbSchema(lang, nav.home, [[nav.learn, "/learn/"], [nav.how, PATH]])} />
      <article className={styles.article}>
        <header>
          <h1>{how.heading}</h1>
          <p className="lead">{how.lead}</p>
        </header>

        <section>
          <h2>{how.follow}</h2>
          {rich(how.followRule)}
          <div className="formula"><Tex block>{String.raw`z_{n+1} = z_n^2 + c`}</Tex></div>
          {rich(how.followOrbit)}
          <div className={styles.orbits}>
            {ORBITS.map(([re, im], i) => <OrbitFigure key={re} re={re} im={im} steps={60} caption={how.orbits[i]} />)}
          </div>
        </section>

        <section>
          <h2>{how.stop}</h2>
          {rich(how.stopTest)}
          <div className="formula"><Tex block>{String.raw`|z_n| > 2 \;\text{ ${tex.some} } n`}</Tex></div>
          {rich(how.stopLand)}
        </section>

        <section>
          <h2>{how.colour}</h2>
          {rich(how.colourBlend)}
          <div className="formula">
            <Tex block>{String.raw`\begin{aligned} &\nu = n + 1 - \log_2 \frac{\ln |z_n|}{\ln R} \\ &R = 256 \end{aligned}`}</Tex>
          </div>
          {rich(how.colourPick)}
        </section>

        <section>
          <h2>{how.newton}</h2>
          {rich(how.newtonText)}
        </section>

        <section>
          <h2>{how.other}</h2>
          {how.otherText.map(rich)}
        </section>

        <section>
          <h2>{how.end}</h2>
          {how.endText.map(rich)}
          <p>
            <Link href={localPath(lang, explorerHref("mandelbrot", { x: -0.743643887037151, y: 0.13182590420533, zoom: 4e7 }))}>
              {how.endLink}
            </Link>
          </p>
          <p><Link href={localPath(lang, HISTORY_PATH)}>{history.more}</Link></p>
        </section>
      </article>
      <SiteFooter lang={lang} />
    </>
  );
}
