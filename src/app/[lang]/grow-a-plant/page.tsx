import type { Lang } from "@/lib/i18n/languages";
import { MakerView, makerMetadata } from "@/components/views/MakerView";

type Props = { params: Promise<{ lang: string }> };

export async function generateMetadata({ params }: Props) {
  return makerMetadata((await params).lang as Lang, "plant");
}

export default async function Page({ params }: Props) {
  return <MakerView lang={(await params).lang as Lang} id="plant" />;
}
