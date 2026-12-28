import type { Metadata, Viewport } from "next";
import { Alegreya_Sans } from "next/font/google";
import Image from "next/image";
import Link from "next/link";
import { JsonLd } from "@/components/JsonLd";
import { InstallButton } from "@/components/InstallButton";
import { OfflineSupport } from "@/components/OfflineSupport";
import { TabBar, TopNav } from "@/components/SiteNav";
import { FRACTALS } from "@/config/fractals";
import { MAKER, SITE_DESCRIPTION, SITE_NAME, SITE_ORIGIN } from "@/config/site";
import { IMAGES } from "@/images";
import { siteSchema } from "@/lib/schema";
import "./globals.css";

const alegreyaSans = Alegreya_Sans({
  subsets: ["latin"],
  weight: ["400", "500", "700", "800"],
  style: ["normal", "italic"],
  variable: "--font-sans",
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE_ORIGIN),
  title: SITE_NAME,
  description: SITE_DESCRIPTION,
  applicationName: SITE_NAME,
  authors: [{ name: MAKER.name, url: MAKER.url }],
  creator: MAKER.name,
  publisher: MAKER.name,
  appleWebApp: { capable: true, title: "Fractals", statusBarStyle: "default" },
};

export const viewport: Viewport = { themeColor: "#f7fbfa", viewportFit: "cover" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={alegreyaSans.variable}>
      <body>
        <JsonLd data={siteSchema()} />
        <a className="skip" href="#main">Skip to content</a>
        <header className="site-header">
          <Link href="/" className="site-name">{SITE_NAME}</Link>
          <div>
            <TopNav />
            <InstallButton />
          </div>
        </header>
        <main id="main">{children}</main>
        <TabBar>
          <ul>
            {FRACTALS.map(({ slug, name }) => (
              <li key={slug}>
                <Link href={`/fractals/${slug}/`}><Image src={IMAGES[slug]} alt="" sizes="33vw" />{name}</Link>
              </li>
            ))}
          </ul>
        </TabBar>
        <OfflineSupport />
      </body>
    </html>
  );
}
