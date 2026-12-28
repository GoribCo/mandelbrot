import type { Metadata } from "next";
import { Alegreya_Sans } from "next/font/google";
import Link from "next/link";
import { SITE_NAME, SITE_ORIGIN } from "@/config/site";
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
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={alegreyaSans.variable}>
      <body>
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
