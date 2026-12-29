import type { Lang } from "@/lib/i18n/languages";
import { HowView, howMetadata } from "@/components/views/HowView";

type Props = { params: Promise<{ lang: string }> };

export async function generateMetadata({ params }: Props) {
  return howMetadata((await params).lang as Lang);
}

export default async function Page({ params }: Props) {
  return <HowView lang={(await params).lang as Lang} />;
}
