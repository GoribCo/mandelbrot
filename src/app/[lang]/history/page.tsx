import type { Lang } from "@/lib/i18n/languages";
import { HistoryView, historyMetadata } from "@/components/views/HistoryView";

type Props = { params: Promise<{ lang: string }> };

export async function generateMetadata({ params }: Props) {
  return historyMetadata((await params).lang as Lang);
}

export default async function Page({ params }: Props) {
  return <HistoryView lang={(await params).lang as Lang} />;
}
