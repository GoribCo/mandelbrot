import { PLACES } from "@/config/places";
import type { Lang } from "@/i18n/languages";
import { PlaceView, placeMetadata } from "@/views/PlaceView";

export const dynamicParams = false;

export function generateStaticParams() {
  return PLACES.map(({ slug, id }) => ({ slug, place: id }));
}

type Props = { params: Promise<{ lang: string; slug: string; place: string }> };

export async function generateMetadata({ params }: Props) {
  const { lang, slug, place } = await params;
  return placeMetadata(lang as Lang, slug, place);
}

export default async function Page({ params }: Props) {
  const { lang, slug, place } = await params;
  return <PlaceView lang={lang as Lang} slug={slug} id={place} />;
}
