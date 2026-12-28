import Link from "next/link";
import { MAKER } from "@/config/site";
import { UI, fractalsIn } from "@/i18n";
import { localPath, type Lang } from "@/i18n/languages";

export function SiteFooter({ lang }: { lang: Lang }) {
  const { footer, nav } = UI[lang];
  return (
    <footer className="site-footer">
      <nav aria-label={nav.fractals}>
        {fractalsIn(lang).map(({ slug, name }) => <Link key={slug} href={localPath(lang, `/fractals/${slug}/`)}>{name}</Link>)}
      </nav>
      <nav aria-label={nav.label}>
        <Link href={localPath(lang, "/gallery/")}>{nav.gallery}</Link>
        <Link href={localPath(lang, "/classroom/")}>{nav.classroom}</Link>
      </nav>
      <p>{footer.drawn}</p>
      <p>
        <a href={MAKER.url}>{MAKER.copyright}</a>, {footer.makers}
      </p>
    </footer>
  );
}
