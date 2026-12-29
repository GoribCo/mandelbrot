import Link from "next/link";
import { HISTORY_PATH } from "@/lib/config/history";
import { INFO, type InfoId } from "@/lib/config/info";
import { MAKER, PLANT_PATH, SITE_NAME, SNOWFLAKE_PATH } from "@/lib/config/site";
import { UI, familiesIn } from "@/lib/i18n";
import { localPath, type Lang } from "@/lib/i18n/languages";
import styles from "./SiteFooter.module.css";

export function SiteFooter({ lang }: { lang: Lang }) {
  const ui = UI[lang];
  const { footer, nav, makers, make, learn } = ui;
  const about = (ids: readonly InfoId[]) => ids.map((id): [string, string] => [ui[id].heading, INFO[id].path]);
  const columns: [title: string, links: [name: string, path: string][]][] = [
    [nav.fractals, [...familiesIn(lang).map(({ id, name }): [string, string] => [name, `/fractals/#${id}`]), [nav.gallery, "/gallery/"]]],
    [nav.make, [
      [makers.snowflake.heading, SNOWFLAKE_PATH], [makers.plant.heading, PLANT_PATH],
      [make.formula.title, "/make/#formula"], [make.poster.title, "/make/#poster"], [make.video.title, "/make/#video"], [make.embed.title, "/make/#embed"],
    ]],
    [nav.learn, [
      [learn.how.title, "/how-it-works/"], [learn.history.title, HISTORY_PATH], [learn.classroom.title, "/classroom/"],
      [learn.legend, "/learn/#legend"],
    ]],
    [ui.help.heading, about(["help", "faq", "contact"])],
  ];
  return (
    <footer className={`site-footer ${styles.footer}`}>
      <div className={styles.about}>
        <p className={styles.name}>{SITE_NAME}</p>
        <p>{footer.drawn}</p>
      </div>
      {columns.map(([title, links]) => (
        <nav key={title} aria-label={title}>
          <h2>{title}</h2>
          <ul>{links.map(([name, path]) => <li key={path}><Link href={localPath(lang, path)} prefetch={false}>{name}</Link></li>)}</ul>
        </nav>
      ))}
      <ul className={styles.end}>
        <li>{MAKER.copyright}</li>
        <li><a href={MAKER.url}>{footer.more}</a></li>
        {about(["privacy", "terms"]).map(([name, path]) => <li key={path}><Link href={localPath(lang, path)} prefetch={false}>{name}</Link></li>)}
      </ul>
    </footer>
  );
}
