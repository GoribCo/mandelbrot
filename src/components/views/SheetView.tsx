import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { JsonLd } from "@/components/JsonLd";
import { PrintButton } from "@/components/PrintButton";
import { QrCode } from "@/components/QrCode";
import { DrawingSpace, SheetFigure } from "@/components/SheetFigure";
import { SheetList, sheetFacts } from "@/components/SheetList";
import { SiteFooter } from "@/components/SiteFooter";
import { SHEETS, sheetPath, type AnswerSpace } from "@/lib/config/sheets";
import { MAKER, SITE_NAME, absoluteUrl } from "@/lib/config/site";
import { UI, fill } from "@/lib/i18n";
import { languageInfo, localPath, type Lang } from "@/lib/i18n/languages";
import { sheetText } from "@/lib/i18n/sheets";
import { pageMetadata } from "@/lib/metadata";
import { breadcrumbSchema, worksheetSchema } from "@/lib/schema";
import styles from "./sheet.module.css";

function find(lang: Lang, id: string) {
  const sheet = SHEETS.find((other) => other.id === id);
  if (!sheet) notFound();
  return { sheet, text: sheetText(lang, sheet.id) };
}

/** Shared by the page's metadata and its structured data. */
function describe(lang: Lang, id: string) {
  const { text } = find(lang, id);
  return {
    lang, title: fill(UI[lang].classroom.sheetTitle, { title: text.title }), description: text.summary,
    path: sheetPath(id), image: `classroom/${id}.jpg`, imageAlt: text.title,
  };
}

export function sheetMetadata(lang: Lang, id: string): Metadata {
  return pageMetadata(describe(lang, id));
}

/** One sheet: a page for pupils and a page of answers. */
export function SheetView({ lang, id }: { lang: Lang; id: string }) {
  const { sheet, text } = find(lang, id);
  const { classroom, nav } = UI[lang];
  const live = localPath(lang, sheet.live);
  const source = <p className={styles.source}>{SITE_NAME}, {MAKER.name}. {classroom.free}</p>;
  return (
    <>
      <JsonLd data={worksheetSchema({ ...describe(lang, id), ages: sheet.ages, minutes: sheet.minutes })} />
      <JsonLd data={breadcrumbSchema(lang, nav.home, [[nav.learn, "/learn/"], [nav.classroom, "/classroom/"], [text.title, sheetPath(id)]])} />
      <div className={styles.sheet}>
        <div className={`${styles.bar} screen-only`}>
          <p><Link href={localPath(lang, "/classroom/")}>{classroom.all}</Link><br />{sheetFacts(lang, sheet)}</p>
          <label><input type="checkbox" defaultChecked />{classroom.withAnswers}</label>
          <PrintButton>{classroom.print}</PrintButton>
        </div>

        <article className={styles.paper}>
          <p className={styles.names}><span>{classroom.name}</span><span>{classroom.date}</span></p>
          <header className={styles.head}>
            <div>
              <h1>{text.title}</h1>
              <p>{text.intro}</p>
            </div>
            <Link href={live} className={styles.live}>
              <QrCode url={absoluteUrl(live)} label={classroom.code} />
              {classroom.live}
            </Link>
          </header>
          {sheet.figure && <SheetFigure lang={lang} figure={sheet.figure} />}
          <ol className={styles.tasks}>
            {text.tasks.map(({ task }, i) => (
              <li key={task}>
                <p>{task}</p>
                <Space lang={lang} space={sheet.tasks[i]} words={text.table} />
              </li>
            ))}
          </ol>
          {source}
        </article>

        <section className={`${styles.paper} ${styles.answers}`} aria-labelledby="answers">
          <h2 id="answers">{classroom.answers}: {text.title}</h2>
          <ol className={styles.tasks}>
            {text.tasks.map(({ task, answer }, i) => (
              <li key={task}>
                <p>{answer}</p>
                <Space lang={lang} space={sheet.tasks[i]} words={text.table} solved />
              </li>
            ))}
          </ol>
          <h3>{classroom.teacher}</h3>
          <p>{text.teacher}</p>
          {source}
        </section>
      </div>
      <section className="band screen-only" data-depth="1" aria-labelledby="others">
        <div className="band-top"><h2 id="others">{classroom.others}</h2></div>
        <SheetList lang={lang} except={id} />
      </section>
      <SiteFooter lang={lang} />
    </>
  );
}

function Space({ lang, space, words = [], solved = false }: { lang: Lang; space: AnswerSpace; words?: readonly string[]; solved?: boolean }) {
  if ("drawing" in space) return <DrawingSpace kind={space.drawing} solved={solved} />;
  if ("lines" in space) return solved ? null : <div className={styles.lines}>{Array.from({ length: space.lines }, (_, i) => <i key={i} />)}</div>;
  const { decimal } = languageInfo(lang);
  const cell = (value: string) => {
    const word = value.replace(/^@(\d)/, (_, i) => words[Number(i)]);
    return decimal ? word.replace(/(\d)\.(\d)/g, `$1${decimal}$2`) : word;
  };
  return (
    <div className={styles.scroll}>
      <table>
        <thead><tr>{space.header.map((name) => <th key={name} scope="col">{cell(name)}</th>)}</tr></thead>
        <tbody>
          {space.rows.map((row, r) => (
            <tr key={row[0]}>
              {row.map((value, c) => (
                <td key={c} data-filled={solved && c >= space.given[r]}>{solved || c < space.given[r] ? cell(value) : ""}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
