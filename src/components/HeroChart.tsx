import Image from "next/image";
import Link from "next/link";
import { HERO } from "@/config/hero";
import { UI, fractalIn } from "@/i18n";
import { localPath, type Lang } from "@/i18n/languages";
import { IMAGES } from "@/images";
import { explorerHref } from "@/lib/view";
import { ChartFrame, type ChartRange } from "./ChartFrame";
import styles from "./HeroChart.module.css";

const top = HERO.y + HERO.height / 2;
const bottom = HERO.y - HERO.height / 2;
const WIDE: ChartRange = { left: HERO.x - HERO.width / 2, right: HERO.x + HERO.width / 2, top, bottom };
/** On phones the empty water on the left is cut off. */
const NARROW: ChartRange = { left: -2.25, right: 0.95, top, bottom };

interface Name {
  name: string;
  href: string;
  /** The place itself. */
  at: readonly [number, number];
  /** Where its name sits. */
  label: readonly [number, number];
}

function namesIn(lang: Lang): Name[] {
  const [seahorse, elephant] = fractalIn(lang, "mandelbrot")!.places;
  const west = { x: -1.7549, y: 0, zoom: 45 };
  const names: Name[] = [
    { name: seahorse.name, href: explorerHref("mandelbrot", seahorse), at: [seahorse.x, seahorse.y], label: [-1.25, 0.82] },
    { name: elephant.name, href: explorerHref("mandelbrot", elephant), at: [elephant.x, elephant.y], label: [0.32, -0.98] },
    { name: UI[lang].home.westIsland, href: explorerHref("mandelbrot", west), at: [west.x, west.y], label: [-1.7, -0.6] },
  ];
  return names.map((name) => ({ ...name, href: localPath(lang, name.href) }));
}

function Chart({ range, className, names, alt }: { range: ChartRange; className: string; names: Name[]; alt: string }) {
  const width = range.right - range.left;
  const height = range.top - range.bottom;
  const left = (x: number) => `${((x - range.left) / width) * 100}%`;
  const down = (y: number) => `${((range.top - y) / height) * 100}%`;
  return (
    <ChartFrame range={range} columns={width > 4 ? 9 : 5} rows={5} className={className}>
      <div className={styles.sea} style={{ aspectRatio: width / height }}>
        <Image
          src={IMAGES.hero}
          alt={alt}
          loading="eager"
          fetchPriority="high"
          style={{ position: "absolute", top: 0, maxWidth: "none", height: "100%", width: `${(HERO.width / width) * 100}%`, left: left(HERO.x - HERO.width / 2) }}
        />
        <svg className={styles.leaders} aria-hidden="true">
          {names.map(({ name, at, label }) => (
            <g key={name}>
              <line x1={left(label[0])} y1={down(label[1])} x2={left(at[0])} y2={down(at[1])} />
              <circle cx={left(at[0])} cy={down(at[1])} r="4" />
            </g>
          ))}
        </svg>
        {names.map(({ name, href, label }) => (
          <Link key={name} href={href} className={styles.place} style={{ left: left(label[0]), top: down(label[1]) }}>
            {name}
          </Link>
        ))}
      </div>
    </ChartFrame>
  );
}

export function HeroChart({ lang }: { lang: Lang }) {
  const shared = { names: namesIn(lang), alt: UI[lang].home.chartAlt };
  return (
    <>
      <Chart range={WIDE} className={styles.wide} {...shared} />
      <Chart range={NARROW} className={styles.narrow} {...shared} />
    </>
  );
}
