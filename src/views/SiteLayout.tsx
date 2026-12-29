import type { Metadata, Viewport } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { EarlyScript } from "@/components/EarlyScript";
import { Picture } from "@/components/Picture";
import { InstallButton } from "@/components/InstallButton";
import { JsonLd } from "@/components/JsonLd";
import { OfflineSupport } from "@/components/OfflineSupport";
import { SettingsButton, SettingsMenu } from "@/components/SettingsMenu";
import { TabBar, TopNav } from "@/components/SiteNav";
import { BASE_PATH, MAKER, SITE_NAME, SITE_ORIGIN } from "@/config/site";
import { UI, fractalsIn } from "@/i18n";
import { htmlAttributes, localPath, type Lang } from "@/i18n/languages";
import { fontClasses } from "@/lib/fonts";
import { siteSchema } from "@/lib/schema";
import "@/app/globals.css";

export function siteMetadata(lang: Lang): Metadata {
  return {
    metadataBase: new URL(SITE_ORIGIN),
    title: SITE_NAME,
    description: UI[lang].description,
    applicationName: SITE_NAME,
    authors: [{ name: MAKER.name, url: MAKER.url }],
    creator: MAKER.name,
    publisher: MAKER.name,
    manifest: `${BASE_PATH}${localPath(lang, "/manifest.webmanifest")}`,
    appleWebApp: { capable: true, title: UI[lang].nav.fractals, statusBarStyle: "default" },
  };
}

// The same colours as THEME_COLOURS in lib/preferences.ts, which is for the browser only.
export const siteViewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f7fbfa" },
    { media: "(prefers-color-scheme: dark)", color: "#0c1c25" },
  ],
  viewportFit: "cover",
};

/** The whole document around a page. Every language has its own. */
export function SiteLayout({ lang, children }: { lang: Lang; children: ReactNode }) {
  const ui = UI[lang];
  return (
    // The early script adds attributes to <html> that React does not know about, and some browser extensions add some to <body>.
    <html {...htmlAttributes(lang)} className={fontClasses(lang)} data-scroll-behavior="smooth" suppressHydrationWarning>
      <body suppressHydrationWarning>
        <EarlyScript />
        <JsonLd data={siteSchema(lang)} />
        <a className="skip" href="#main">{ui.skip}</a>
        <header className="site-header">
          <Link href={localPath(lang, "/")} className="site-name">{SITE_NAME}</Link>
          <div>
            <TopNav lang={lang} text={ui.nav} />
            <InstallButton text={ui.install} />
            <SettingsButton lang={lang} label={ui.settings.title} />
          </div>
        </header>
        <main id="main">{children}</main>
        <TabBar lang={lang} text={ui.nav} settings={ui.settings.title}>
          <ul>
            {fractalsIn(lang).map(({ slug, name }) => (
              <li key={slug}>
                <Link href={localPath(lang, `/fractals/${slug}/`)}><Picture name={slug} alt="" sizes="33vw" />{name}</Link>
              </li>
            ))}
          </ul>
        </TabBar>
        <SettingsMenu lang={lang} text={ui.settings} palettes={ui.palettes} />
        <OfflineSupport />
      </body>
    </html>
  );
}
