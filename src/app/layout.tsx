import type { Metadata, Viewport } from "next";
import { Alegreya_Sans } from "next/font/google";
import Link from "next/link";
import { JsonLd } from "@/components/JsonLd";
import { MAKER, SITE_DESCRIPTION, SITE_NAME, SITE_ORIGIN } from "@/config/site";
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
};

export const viewport: Viewport = { themeColor: "#f7fbfa" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={alegreyaSans.variable}>
      <body>
        <JsonLd data={siteSchema()} />
        <a className="skip" href="#main">Skip to content</a>
        <header className="site-header">
          <Link href="/" className="site-name">{SITE_NAME}</Link>
          <nav aria-label="Main">
            <Link href="/#fractals">Fractals</Link>
            <Link href="/explorer/">Explorer</Link>
            <Link href="/how-it-works/">How it works</Link>
          </nav>
        </header>
        <main id="main">{children}</main>
      </body>
    </html>
  );
}
