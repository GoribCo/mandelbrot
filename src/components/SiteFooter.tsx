import Link from "next/link";
import { FRACTALS } from "@/config/fractals";
import { MAKER } from "@/config/site";

export function SiteFooter() {
  return (
    <footer className="site-footer">
      <nav aria-label="Fractals">
        {FRACTALS.map(({ slug, name }) => <Link key={slug} href={`/fractals/${slug}/`}>{name}</Link>)}
      </nav>
      <p>Every picture here is drawn from its formula. The explorer runs on your own device.</p>
      <p>
        <a href={MAKER.url}>{MAKER.copyright}</a>, makers of free websites, games and developer tools.
      </p>
    </footer>
  );
}
