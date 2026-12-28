/**
 * Checks the finished export in out/: every internal link and file resolves under the
 * base path, every page has its own metadata, one main heading and valid structured data,
 * the sitemap and llms.txt match the pages, and no KaTeX JavaScript is shipped.
 */
import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";

const base = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
const files = readdirSync("out", { recursive: true }).map(String).filter((f) => statSync(join("out", f)).isFile());
const problems = [];
const seen = { title: new Map(), description: new Map(), image: new Map() };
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

const pages = files.filter((f) => f.endsWith("index.html") && !/^(404|_not-found)\//.test(f));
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
    else if (seen[name].has(value)) problems.push(`${page}: same ${name} as ${seen[name].get(value)}`);
    else seen[name].set(value, page);
  }
  if (html.match(/<h1[ >]/g)?.length !== 1) problems.push(`${page}: needs exactly one h1`);
  if (found.title?.length > 70) problems.push(`${page}: title is ${found.title.length} characters`);
  if (found.description?.length > 165) problems.push(`${page}: description is ${found.description.length} characters`);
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
const manifest = JSON.parse(readFileSync("out/manifest.webmanifest", "utf8"));
for (const path of [manifest.start_url, ...manifest.icons.map(({ src }) => src)])
  if (!resolves(path)) problems.push(`manifest.webmanifest: ${path} does not resolve`);
const offline = JSON.parse(readFileSync("out/sw.js", "utf8").match(/^const FILES = (\[.*\]);$/m)?.[1] ?? "[]");
for (const path of offline) if (!resolves(`${base}/${path}`)) problems.push(`sw.js: ${path} does not resolve`);
for (const page of pages) if (!offline.includes(page.replace("index.html", ""))) problems.push(`sw.js does not save ${page}`);
if (!offline.some((path) => path.endsWith(".js"))) problems.push("sw.js saves no scripts");

for (const file of files.filter((f) => f.endsWith(".js"))) {
  if (/ParseError|katex-display/.test(readFileSync(join("out", file), "utf8"))) problems.push(`${file}: contains KaTeX`);
}

console.log(`Checked ${pages.length} pages.`);
if (problems.length) {
  console.error(problems.join("\n"));
  process.exit(1);
}
