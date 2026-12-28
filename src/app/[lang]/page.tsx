import type { Lang } from "@/i18n/languages";
import { HomeView, homeMetadata } from "@/views/HomeView";

type Props = { params: Promise<{ lang: string }> };

export async function generateMetadata({ params }: Props) {
  return homeMetadata((await params).lang as Lang);
}

export default async function Page({ params }: Props) {
  return <HomeView lang={(await params).lang as Lang} />;
}
