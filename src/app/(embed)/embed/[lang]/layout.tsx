import type { Metadata } from "next";
import { SITE_NAME, SITE_ORIGIN } from "@/lib/config/site";
import { UI } from "@/lib/i18n";
import { LANGUAGES, htmlAttributes, type Lang } from "@/lib/i18n/languages";
import { fontClasses } from "@/lib/fonts";
import "@/app/globals.css";

export const dynamicParams = false;

export function generateStaticParams() {
  return LANGUAGES.map(({ code }) => ({ lang: code }));
}

type Params = { params: Promise<{ lang: string }> };

/** Search engines should list the explorer, not this. */
export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { title } = UI[(await params).lang as Lang].embedded;
  return { metadataBase: new URL(SITE_ORIGIN), title: `${title} | ${SITE_NAME}`, robots: { index: false, follow: true } };
}

/** A document of its own for other websites to show: no menus, and nothing saved for offline use. */
export default async function EmbedLayout({ children, params }: Params & { children: React.ReactNode }) {
  const { lang } = await params;
  return (
    <html {...htmlAttributes(lang as Lang)} className={fontClasses(lang as Lang)} suppressHydrationWarning>
      <body suppressHydrationWarning>{children}</body>
    </html>
  );
}
