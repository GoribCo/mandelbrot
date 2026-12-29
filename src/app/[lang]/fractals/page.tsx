import type { Lang } from "@/i18n/languages";
import { FractalsView, fractalsMetadata } from "@/views/FractalsView";

type Props = { params: Promise<{ lang: string }> };

export async function generateMetadata({ params }: Props) {
  return fractalsMetadata((await params).lang as Lang);
}

export default async function Page({ params }: Props) {
  return <FractalsView lang={(await params).lang as Lang} />;
}
