import { OTHER_LANGS, type Lang } from "@/lib/i18n/languages";
import { SiteLayout, siteMetadata, siteViewport } from "@/components/views/SiteLayout";

/** Only the languages listed here exist, so the pages below can trust `params.lang`. */
export const dynamicParams = false;

export function generateStaticParams() {
  return OTHER_LANGS.map((lang) => ({ lang }));
}

type Params = { params: Promise<{ lang: string }> };

export async function generateMetadata({ params }: Params) {
  return siteMetadata((await params).lang as Lang);
}
export const viewport = siteViewport;

export default async function LanguageLayout({ children, params }: Params & { children: React.ReactNode }) {
  return <SiteLayout lang={(await params).lang as Lang}>{children}</SiteLayout>;
}
