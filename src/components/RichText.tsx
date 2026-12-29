import Link from "next/link";
import { localPath, type Lang } from "@/lib/i18n/languages";
import { Tex } from "./Tex";

/** Text in which [words](/path/) or [words](https://…) is a link and $…$ is TeX. */
export function RichText({ lang, children }: { lang: Lang; children: string }) {
  return children.split(/(\[[^\]]+\]\([^)]+\)|\$[^$]+\$)/).map((part, i) => {
    const link = part.match(/^\[(.+)\]\((.+)\)$/);
    if (link?.[2].startsWith("https:")) return <a key={i} href={link[2]}>{link[1]}</a>;
    if (link) return <Link key={i} href={localPath(lang, link[2])}>{link[1]}</Link>;
    return part.startsWith("$") ? <Tex key={i}>{part.slice(1, -1)}</Tex> : part;
  });
}
