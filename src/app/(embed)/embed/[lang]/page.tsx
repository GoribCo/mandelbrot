import { Suspense } from "react";
import { BrowserOnly } from "@/components/BrowserOnly";
import { absoluteUrl } from "@/lib/config/site";
import { EmbeddedChart } from "@/components/chart/EmbeddedChart";
import { UI, fractalsIn } from "@/lib/i18n";
import { localPath, type Lang } from "@/lib/i18n/languages";

export default async function Page({ params }: { params: Promise<{ lang: string }> }) {
  const lang = (await params).lang as Lang;
  const { controls, embedded, explorer } = UI[lang];
  const { zoomIn, zoomOut, showAll, chartOf, failed } = controls;
  const names = { ...Object.fromEntries(fractalsIn(lang).map(({ slug, full }) => [slug, full])), own: controls.own.full };
  const waiting = <noscript><p>{explorer.noScript}</p></noscript>;
  return (
    <main>
      {/* The view comes from the address, so it can only be read in the browser. */}
      <Suspense fallback={waiting}>
        <BrowserOnly fallback={waiting}>
          <EmbeddedChart explorer={absoluteUrl(localPath(lang, "/explorer/"))} names={names}
            text={{ zoomIn, zoomOut, showAll, chartOf, failed, hint: embedded.hint, open: embedded.open }} />
        </BrowserOnly>
      </Suspense>
    </main>
  );
}
