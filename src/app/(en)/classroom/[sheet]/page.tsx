import { SHEETS } from "@/lib/config/sheets";
import { SheetView, sheetMetadata } from "@/components/views/SheetView";

export const dynamicParams = false;

export function generateStaticParams() {
  return SHEETS.map(({ id }) => ({ sheet: id }));
}

type Props = { params: Promise<{ sheet: string }> };

export async function generateMetadata({ params }: Props) {
  return sheetMetadata("en", (await params).sheet);
}

export default async function Page({ params }: Props) {
  return <SheetView lang="en" id={(await params).sheet} />;
}
