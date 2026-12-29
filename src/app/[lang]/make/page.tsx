import type { Lang } from "@/lib/i18n/languages";
import { MakeView, makeMetadata } from "@/components/views/MakeView";

type Props = { params: Promise<{ lang: string }> };

export async function generateMetadata({ params }: Props) {
  return makeMetadata((await params).lang as Lang);
}

export default async function Page({ params }: Props) {
  return <MakeView lang={(await params).lang as Lang} />;
}
