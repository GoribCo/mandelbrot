import type { Lang } from "@/lib/i18n/languages";
import { ExplorerView, explorerMetadata } from "@/components/views/ExplorerView";

type Props = { params: Promise<{ lang: string }> };

export async function generateMetadata({ params }: Props) {
  return explorerMetadata((await params).lang as Lang);
}

export default async function Page({ params }: Props) {
  return <ExplorerView lang={(await params).lang as Lang} />;
}
