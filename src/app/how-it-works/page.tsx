import Link from "next/link";
import { JsonLd } from "@/components/JsonLd";
import { OrbitFigure } from "@/components/OrbitFigure";
import { SiteFooter } from "@/components/SiteFooter";
import { Tex } from "@/components/Tex";
import { pageMetadata } from "@/lib/metadata";
import { articleSchema, breadcrumbSchema } from "@/lib/schema";
import { explorerHref } from "@/lib/view";
import styles from "./how.module.css";

const PAGE = {
  title: "How fractals work: orbits, escape and colour",
  description:
    "How repeating a short formula makes a fractal: orbits, escape, smooth colour, Newton's method, and why the zoom has a floor.",
  path: "/how-it-works/",
  image: "how-it-works",
};

export const metadata = pageMetadata({
  ...PAGE,
  imageAlt: "Curling trunks in Elephant Valley, on the edge of the Mandelbrot set.",
});

export default function HowItWorks() {
  return (
    <>
      <JsonLd data={articleSchema({ ...PAGE, about: [{ name: "Fractal" }, { name: "Mandelbrot set" }, { name: "Newton's method" }] })} />
      <JsonLd data={breadcrumbSchema([["How it works", "/how-it-works/"]])} />
      <article className={styles.article}>
        <header>
          <h1>How fractals work</h1>
          <p className={styles.lead}>
            A picture of a fractal is a survey. For every pixel, take its position as a number, repeat a formula, and write down what happens.
          </p>
        </header>

        <section>
          <h2>Follow one point</h2>
          <p>
            Each position on the plane is a complex number, <Tex>{String.raw`c = x + yi`}</Tex>. For the Mandelbrot set, start with zero and keep applying this rule:
          </p>
          <div className="formula"><Tex block>{String.raw`z_{n+1} = z_n^2 + c`}</Tex></div>
          <p>The trail of values is called the orbit of the point. Orbits do one of a few things:</p>
          <div className={styles.orbits}>
            <OrbitFigure re={-0.4} im={0.55} steps={60} caption="With c = −0.4 + 0.55i, the orbit spirals in to one value. The point is land." />
            <OrbitFigure re={-0.12} im={0.75} steps={60} caption="With c = −0.12 + 0.75i, it settles into a loop of three values. Still land." />
            <OrbitFigure re={0.35} im={0.5} steps={60} caption="With c = 0.35 + 0.5i, it wanders, then leaves. The point is water." />
          </div>
        </section>

        <section>
          <h2>Know when to stop</h2>
          <p>
            Once an orbit of the Mandelbrot set goes further than 2 from the centre, it can never come back. That is the dashed circle above. So the test for water is short:
          </p>
          <div className="formula"><Tex block>{String.raw`|z_n| > 2 \;\text{ for some } n`}</Tex></div>
          <p>
            Land is harder to prove, because the orbit has to stay for ever. The computer gives up after a set number of steps and calls the point land. In the explorer that number is the step limit. If it is too low, narrow inlets fill in with false land.
          </p>
        </section>

        <section>
          <h2>Colour the water</h2>
          <p>
            Counting whole steps gives flat bands of colour. To blend them, the site lets each orbit run on to a larger radius <Tex>R</Tex>, then uses how far past it the last value landed to work out a fraction of a step:
          </p>
          <div className="formula">
            <Tex block>{String.raw`\nu = n + 1 - \log_2 \frac{\ln |z_n|}{\ln R}, \qquad R = 256`}</Tex>
          </div>
          <p>
            The value <Tex>{String.raw`\nu`}</Tex> picks the colour. The contour lines on the Chart colours sit where <Tex>{String.raw`\nu`}</Tex> passes a whole number.
          </p>
        </section>

        <section>
          <h2>Newton is different</h2>
          <p>
            The <Link href="/fractals/newton/">Newton fractal</Link> has no escape. Every starting point is a guess at a root, and the formula improves the guess until it is close enough. The colour records which root it found, and the shade records how long it took.
          </p>
        </section>

        <section>
          <h2>Other kinds of land and water</h2>
          <p>
            Some charts use land and water in their own way. In <Link href="/fractals/nova/">Nova</Link>, water is where the orbit settles down and land is where it never does. In both <Link href="/fractals/magnet/">Magnet</Link> fractals, water is where it either escapes or settles on 1.
          </p>
          <p>
            The <Link href="/fractals/lyapunov/">Lyapunov fractal</Link> has no complex numbers at all. It measures whether small differences fade or grow. Water is order, and land is chaos.
          </p>
          <p>
            Three shapes come from cutting and filling, not from orbits. In the <Link href="/fractals/apollonian-gasket/">Apollonian gasket</Link> and the <Link href="/fractals/sierpinski-carpet/">Sierpinski carpet</Link>, the shade shows how many rounds passed before a circle or a hole appeared. Around the <Link href="/fractals/koch-snowflake/">Koch snowflake</Link>, it shows how near the coast is.
          </p>
        </section>

        <section>
          <h2>Where the zoom ends</h2>
          <p>
            The coast has no end, but the numbers do. Your browser stores each coordinate with about 16 significant digits. At a zoom of a trillion, neighbouring pixels differ only in the last few of them. Any deeper and they would round to the same number, so the explorer stops there.
          </p>
          <p>
            Programs that go further use slower arithmetic with hundreds of digits. This site trades that depth for speed: it splits the chart into strips and shares them between the processor cores on your device.
          </p>
          <p>
            <Link href={explorerHref("mandelbrot", { x: -0.743643887037151, y: 0.13182590420533, zoom: 4e7 })}>
              See a spot forty million times deeper than the first view
            </Link>
          </p>
        </section>
      </article>
      <SiteFooter />
    </>
  );
}
