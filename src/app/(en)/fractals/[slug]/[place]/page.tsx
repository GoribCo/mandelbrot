import { PLACES } from "@/lib/config/places";
import { PlaceView, placeMetadata } from "@/components/views/PlaceView";

export const dynamicParams = false;

export function generateStaticParams() {
  return PLACES.map(({ slug, id }) => ({ slug, place: id }));
}

type Props = { params: Promise<{ slug: string; place: string }> };

export async function generateMetadata({ params }: Props) {
  const { slug, place } = await params;
  return placeMetadata("en", slug, place);
}

export default async function Page({ params }: Props) {
  const { slug, place } = await params;
  return <PlaceView lang="en" slug={slug} id={place} />;
}
