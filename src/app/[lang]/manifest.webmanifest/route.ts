import { OTHER_LANGS, type Lang } from "@/lib/i18n/languages";
import { manifestResponse } from "@/lib/manifest";

export const dynamic = "force-static";
export const dynamicParams = false;

export function generateStaticParams() {
  return OTHER_LANGS.map((lang) => ({ lang }));
}

export async function GET(_request: Request, { params }: { params: Promise<{ lang: string }> }) {
  return manifestResponse((await params).lang as Lang);
}
