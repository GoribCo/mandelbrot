import type { Lang } from "@/lib/i18n/languages";
import { LearnView, learnMetadata } from "@/components/views/LearnView";

type Props = { params: Promise<{ lang: string }> };

export async function generateMetadata({ params }: Props) {
  return learnMetadata((await params).lang as Lang);
}

export default async function Page({ params }: Props) {
  return <LearnView lang={(await params).lang as Lang} />;
}
