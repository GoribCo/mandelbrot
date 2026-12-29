/**
 * Checks the finished export in out/: every internal link and file resolves under the
 * base path, every page has its own metadata, one main heading and valid structured data,
 * the sitemap and llms.txt match the pages, and no KaTeX JavaScript is shipped.
 */
import { LANGUAGES } from "../src/lib/generated/site.ts";
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";

const base = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
const files = readdirSync("out", { recursive: true }).map(String).filter((f) => statSync(join("out", f)).isFile());
const problems = [];
const LANGS = LANGUAGES.map(({ code }) => code);
/** The language of a page, from its folder. English has none. */
const langOf = (page) => LANGS.slice(1).find((lang) => page.startsWith(`${lang}/`)) ?? "en";
const seen = { title: new Map(), description: new Map(), image: new Map() };
/** Length as readers see it: a Bangla or Hindi letter with its marks counts once. */
const lengthOf = (text) => [...new Intl.Segmenter().segment(text)].length;
const resolves = (path) => {
  const clean = decodeURIComponent(path.split(/[?#]/)[0]);
  if (base && !clean.startsWith(`${base}/`)) return false;
  const target = join("out", clean.slice(base.length));
  return clean.endsWith("/") ? existsSync(join(target, "index.html")) : existsSync(target);
};

const own = `https://goribco.github.io${base}/`;
/** Every address of this site inside some structured data. */
function urlsIn(value) {
  if (typeof value === "string") return value.startsWith(own) && base ? [value] : [];
  return value && typeof value === "object" ? Object.values(value).flatMap(urlsIn) : [];
}

/** Charts for other websites to show. Search engines are told to leave them out. */
const isEmbed = (page) => page.startsWith("embed/");
for (const lang of LANGS) {
  const file = join("out", "embed", lang, "index.html");
  if (!existsSync(file)) problems.push(`embed/${lang} is missing`);
  else if (!/<meta name="robots" content="noindex/.test(readFileSync(file, "utf8"))) problems.push(`embed/${lang}: search engines may list it`);
}
const pages = files.filter((f) => f.endsWith("index.html") && !/^(404|_not-found)\//.test(f) && !isEmbed(f));
for (const page of [...pages, "404.html"]) {
  const html = readFileSync(join("out", page), "utf8").replaceAll("&amp;", "&");
  const attributes = html.matchAll(/<[^>]*?\s(?:href|src)="(\/[^"]*)"/g);
  for (const [, path] of attributes) if (!resolves(path)) problems.push(`${page}: ${path} does not resolve`);
  if (page === "404.html") continue;
  const meta = (pattern) => html.match(pattern)?.[1];
  const found = {
    title: meta(/<title>(.*?)<\/title>/),
    description: meta(/<meta name="description" content="(.*?)"/),
    image: meta(/<meta property="og:image" content="(.*?)"/),
  };
  for (const [name, value] of Object.entries(found)) {
    if (!value) problems.push(`${page}: no ${name}`);
    // Pages may share a picture with their translations, but no words.
    // Only within a language, as a text that is not translated yet is the same in two.
    const key = `${langOf(page)} ${value}`;
    if (seen[name].has(key)) problems.push(`${page}: same ${name} as ${seen[name].get(key)}`);
    seen[name].set(key, page);
  }
  if (html.match(/<h1[ >]/g)?.length !== 1) problems.push(`${page}: needs exactly one h1`);
  if (lengthOf(found.title ?? "") > 70) problems.push(`${page}: title is ${lengthOf(found.title)} characters`);
  if (lengthOf(found.description ?? "") > 165) problems.push(`${page}: description is ${lengthOf(found.description)} characters`);
  const lang = langOf(page);
  const english = lang === "en" ? page : page.slice(lang.length + 1);
  if (meta(/<html lang="(.*?)"/) !== lang) problems.push(`${page}: <html lang> is not ${lang}`);
  for (const other of LANGS) {
    const url = own + (other === "en" ? "" : `${other}/`) + english.replace("index.html", "");
    if (!new RegExp(`<link rel="alternate" hrefLang="${other}" href="${url}"`, "i").test(html)) problems.push(`${page}: no link to its ${other} version`);
    if (!html.includes(`href="${new URL(url).pathname}"`)) problems.push(`${page}: the menu does not offer ${other}`);
  }
  // Links should stay in the language, except in the language menu.
  const links = html.replace(/<div id="site-settings".*?<\/nav>/s, "").matchAll(/<a [^>]*href="(\/[^"]*)"/g);
  for (const [, path] of links) if (langOf(path.slice(base.length + 1)) !== lang) problems.push(`${page}: links to ${path}, in another language`);
  const blocks = [...html.matchAll(/<script type="application\/ld\+json">(.*?)<\/script>/gs)];
  if (blocks.length < 2) problems.push(`${page}: no structured data of its own`);
  for (const [, json] of blocks) {
    try {
      const data = JSON.parse(json);
      for (const url of urlsIn(data)) if (!resolves(new URL(url).pathname)) problems.push(`${page}: structured data links to ${url}`);
      const text = html.replace(/<script.*?<\/script>/gs, "").replace(/&#x27;/g, "'");
      for (const { name, acceptedAnswer } of data.mainEntity ?? [])
        if (!text.includes(name) || !text.includes(acceptedAnswer.text)) problems.push(`${page}: "${name}" is not on the page`);
    } catch (error) {
      problems.push(`${page}: structured data: ${error.message}`);
    }
  }
  for (const url of [found.image, meta(/<link rel="canonical" href="(.*?)"/), meta(/<meta property="og:url" content="(.*?)"/)]) {
    if (!url?.startsWith("https://") || !resolves(new URL(url).pathname)) problems.push(`${page}: bad address ${url}`);
  }
}
const sitemap = readFileSync("out/sitemap.xml", "utf8");
const listed = [...sitemap.matchAll(/<loc>(.*?)<\/loc>/g)].map(([, url]) => url);
if (listed.length !== pages.length) problems.push(`sitemap.xml lists ${listed.length} pages, not ${pages.length}`);
for (const [, url] of sitemap.matchAll(/<(?:image:)?loc>(.*?)<\//g))
  if (!resolves(new URL(url).pathname)) problems.push(`sitemap.xml: ${url} does not resolve`);
const guide = readFileSync("out/llms.txt", "utf8");
for (const [, url] of guide.matchAll(/\]\((https:[^)]+)\)/g))
  if (url !== "https://goribco.github.io/" && !resolves(new URL(url).pathname)) problems.push(`llms.txt: ${url} does not resolve`);
for (const lang of LANGS) {
  const file = `${lang === "en" ? "" : `${lang}/`}manifest.webmanifest`;
  const manifest = JSON.parse(readFileSync(join("out", file), "utf8"));
  for (const path of [manifest.start_url, ...manifest.icons.map(({ src }) => src)])
    if (!resolves(path)) problems.push(`${file}: ${path} does not resolve`);
}
const groups = JSON.parse(readFileSync("out/sw.js", "utf8").match(/^const FILES = (\{.*\});$/m)?.[1] ?? "{}");
const offline = Object.values(groups).flat();
for (const path of offline) if (!resolves(`${base}/${path}`)) problems.push(`sw.js: ${path} does not resolve`);
/** These are saved when seen. */
const isPlace = (page) => /(^|\/)fractals\/[^/]+\/(?!__)[^/]+\//.test(page);
for (const lang of LANGS) {
  const file = `${lang === "en" ? "" : `${lang}/`}search.json`;
  if (!groups[lang]?.includes(file)) problems.push(`sw.js does not save ${file}`);
  for (const { slug, id } of JSON.parse(readFileSync(join("out", file), "utf8")))
    if (!resolves(`${base}/${lang === "en" ? "" : `${lang}/`}fractals/${slug}/${id ? `${id}/` : ""}`)) problems.push(`${file}: ${slug} ${id} has no page`);
}
for (const page of pages) if (!isPlace(page) && !groups[langOf(page)]?.includes(page.replace("index.html", ""))) problems.push(`sw.js does not save ${page}`);
if (!offline.some((path) => path.endsWith(".js"))) problems.push("sw.js saves no scripts");

for (const file of files.filter((f) => f.endsWith(".js"))) {
  if (/ParseError|katex-display/.test(readFileSync(join("out", file), "utf8"))) problems.push(`${file}: contains KaTeX`);
}

console.log(`Checked ${pages.length} pages.`);
if (problems.length) {
  console.error(problems.join("\n"));
  process.exit(1);
}
