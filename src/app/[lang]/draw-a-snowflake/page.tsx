import type { Lang } from "@/i18n/languages";
import { MakerView, makerMetadata } from "@/views/MakerView";

type Props = { params: Promise<{ lang: string }> };

export async function generateMetadata({ params }: Props) {
  return makerMetadata((await params).lang as Lang, "snowflake");
}

export default async function Page({ params }: Props) {
  return <MakerView lang={(await params).lang as Lang} id="snowflake" />;
}
