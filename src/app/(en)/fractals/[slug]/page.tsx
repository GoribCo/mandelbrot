import { FRACTALS } from "@/lib/config/fractals";
import { FractalView, fractalMetadata } from "@/components/views/FractalView";

export const dynamicParams = false;

export function generateStaticParams() {
  return FRACTALS.map(({ slug }) => ({ slug }));
}

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props) {
  return fractalMetadata("en", (await params).slug);
}

export default async function Page({ params }: Props) {
  return <FractalView lang="en" slug={(await params).slug} />;
}
