/**
 * Checks the finished export in out/: every internal link and file resolves under the
 * base path, every page has its own metadata, and no KaTeX JavaScript is shipped.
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
  for (const url of [found.image, meta(/<link rel="canonical" href="(.*?)"/), meta(/<meta property="og:url" content="(.*?)"/)]) {
    if (!url?.startsWith("https://") || !resolves(new URL(url).pathname)) problems.push(`${page}: bad address ${url}`);
  }
}
for (const file of files.filter((f) => f.endsWith(".js"))) {
  if (/ParseError|katex-display/.test(readFileSync(join("out", file), "utf8"))) problems.push(`${file}: contains KaTeX`);
}

console.log(`Checked ${pages.length} pages.`);
if (problems.length) {
  console.error(problems.join("\n"));
  process.exit(1);
}
