import Link from "next/link";
import { SHEETS, sheetPath, type Sheet } from "@/lib/config/sheets";
import { UI, fill } from "@/lib/i18n";
import { localPath, type Lang } from "@/lib/i18n/languages";
import { sheetText } from "@/lib/i18n/sheets";
import styles from "@/components/views/sheet.module.css";
import { Picture } from "./Picture";

/** For whom a sheet is, and how long it takes. */
export function sheetFacts(lang: Lang, { ages: [from, to], minutes }: Sheet): string {
  const { ages, time } = UI[lang].classroom;
  return `${fill(ages, { from: String(from), to: String(to) })}, ${fill(time, { minutes: String(minutes) })}`;
}

export function SheetList({ lang, except }: { lang: Lang; except?: string }) {
  return (
    <ul className={styles.list}>
      {SHEETS.filter(({ id }) => id !== except).map((sheet) => (
        <li key={sheet.id}>
          <Picture name={sheet.picture} alt="" sizes="(max-width: 40rem) 100vw, 33vw" paletteId={sheet.id === "complex" ? "night" : undefined} />
          <h3><Link href={localPath(lang, sheetPath(sheet.id))}>{sheetText(lang, sheet.id).title}</Link></h3>
          <p>{sheetText(lang, sheet.id).summary}</p>
          <p className={styles.facts}>{sheetFacts(lang, sheet)}</p>
        </li>
      ))}
    </ul>
  );
}
