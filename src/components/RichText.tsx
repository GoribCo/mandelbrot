import Link from "next/link";
import { localPath, type Lang } from "@/i18n/languages";
import { Tex } from "./Tex";

/** Text in which [words](/path/) is a link and $…$ is TeX. */
export function RichText({ lang, children }: { lang: Lang; children: string }) {
  return children.split(/(\[[^\]]+\]\([^)]+\)|\$[^$]+\$)/).map((part, i) => {
    const link = part.match(/^\[(.+)\]\((.+)\)$/);
    if (link) return <Link key={i} href={localPath(lang, link[2])}>{link[1]}</Link>;
    return part.startsWith("$") ? <Tex key={i}>{part.slice(1, -1)}</Tex> : part;
  });
}
