import { FRACTALS } from "@/config/fractals";
import type { Lang } from "@/i18n/languages";
import { FractalView, fractalMetadata } from "@/views/FractalView";

export const dynamicParams = false;

export function generateStaticParams() {
  return FRACTALS.map(({ slug }) => ({ slug }));
}

type Props = { params: Promise<{ lang: string; slug: string }> };

export async function generateMetadata({ params }: Props) {
  const { lang, slug } = await params;
  return fractalMetadata(lang as Lang, slug);
}

export default async function Page({ params }: Props) {
  const { lang, slug } = await params;
  return <FractalView lang={lang as Lang} slug={slug} />;
}
