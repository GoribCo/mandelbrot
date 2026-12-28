import { SHEETS } from "@/config/sheets";
import type { Lang } from "@/i18n/languages";
import { SheetView, sheetMetadata } from "@/views/SheetView";

export const dynamicParams = false;

export function generateStaticParams() {
  return SHEETS.map(({ id }) => ({ sheet: id }));
}

type Props = { params: Promise<{ lang: string; sheet: string }> };

export async function generateMetadata({ params }: Props) {
  const { lang, sheet } = await params;
  return sheetMetadata(lang as Lang, sheet);
}

export default async function Page({ params }: Props) {
  const { lang, sheet } = await params;
  return <SheetView lang={lang as Lang} id={sheet} />;
}
