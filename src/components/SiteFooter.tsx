import Link from "next/link";
import { HISTORY_PATH } from "@/config/history";
import { MAKER, PLANT_PATH, SNOWFLAKE_PATH } from "@/config/site";
import { UI, fractalsIn } from "@/i18n";
import { localPath, type Lang } from "@/i18n/languages";

export function SiteFooter({ lang }: { lang: Lang }) {
  const { footer, nav, makers, history } = UI[lang];
  return (
    <footer className="site-footer">
      <nav aria-label={nav.fractals}>
        {fractalsIn(lang).map(({ slug, name }) => <Link key={slug} href={localPath(lang, `/fractals/${slug}/`)}>{name}</Link>)}
      </nav>
      <nav aria-label={nav.label}>
        <Link href={localPath(lang, "/gallery/")}>{nav.gallery}</Link>
        <Link href={localPath(lang, "/classroom/")}>{nav.classroom}</Link>
        <Link href={localPath(lang, HISTORY_PATH)}>{history.nav}</Link>
        <Link href={localPath(lang, SNOWFLAKE_PATH)}>{makers.snowflake.heading}</Link>
        <Link href={localPath(lang, PLANT_PATH)}>{makers.plant.heading}</Link>
      </nav>
      <p>{footer.drawn}</p>
      <p>
        <a href={MAKER.url}>{MAKER.copyright}</a>, {footer.makers}
      </p>
    </footer>
  );
}
