/** The code that puts a chart on another website. No React, no DOM. */
import { SITE_NAME, absoluteUrl } from "../config/site.ts";
import { localPath, type Lang } from "../i18n/languages.ts";
import type { ViewState } from "./view.ts";
import { serialiseView } from "./viewLink.ts";

const escape = (text: string) => text.replaceAll("&", "&amp;").replaceAll('"', "&quot;").replaceAll("<", "&lt;");

export function embedCode(view: ViewState, { lang, name, height }: { lang: Lang; name: string; height: number }): string {
  const query = serialiseView(view, true);
  const frame = escape(`${absoluteUrl(`/embed/${lang}/`)}?${query}`);
  const page = escape(`${absoluteUrl(localPath(lang, "/explorer/"))}?${query}`);
  return [
    `<iframe src="${frame}" title="${escape(name)}" width="100%" height="${height}" style="border:0" loading="lazy"></iframe>`,
    `<p>${escape(name)}, <a href="${page}">${SITE_NAME}</a></p>`,
  ].join("\n");
}
