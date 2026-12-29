import type { Lang } from "@/lib/i18n/languages";
import { GalleryView, galleryMetadata } from "@/components/views/GalleryView";

type Props = { params: Promise<{ lang: string }> };

export async function generateMetadata({ params }: Props) {
  return galleryMetadata((await params).lang as Lang);
}

export default async function Page({ params }: Props) {
  return <GalleryView lang={(await params).lang as Lang} />;
}
