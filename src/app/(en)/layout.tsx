import { SiteLayout, siteMetadata, siteViewport } from "@/components/views/SiteLayout";

export const metadata = siteMetadata("en");
export const viewport = siteViewport;

export default function EnglishLayout({ children }: { children: React.ReactNode }) {
  return <SiteLayout lang="en">{children}</SiteLayout>;
}
