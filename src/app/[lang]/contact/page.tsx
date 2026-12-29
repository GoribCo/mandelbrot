import type { Lang } from "@/lib/i18n/languages";
import { InfoView, infoMetadata } from "@/components/views/InfoView";

type Props = { params: Promise<{ lang: string }> };

export async function generateMetadata({ params }: Props) {
  return infoMetadata((await params).lang as Lang, "contact");
}

export default async function Page({ params }: Props) {
  return <InfoView lang={(await params).lang as Lang} id="contact" />;
}
