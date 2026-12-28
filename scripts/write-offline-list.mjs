/**
 * Runs after `next build`. Tells out/sw.js which files to save on the first visit: every
 * page, script, style and font the site needs. Pictures are left out, as they are saved when seen.
 */
import { createHash } from "node:crypto";
import { readFileSync, readdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { gzipSync } from "node:zlib";

const all = readdirSync("out", { recursive: true }).map(String).map((file) => file.replaceAll("\\", "/"));
const pages = all.filter((file) => file.endsWith("index.html") && !/^(404|_not-found)\//.test(file));
const html = pages.map((file) => readFileSync(join("out", file), "utf8")).join("\n");
/** Fonts come in many alphabets. The pages preload the ones they use; KaTeX's are for the formulas. */
const isNeededFont = (file) => file.endsWith(".woff2") && (/KaTeX/.test(file) || html.includes(file));

const files = [
  ...pages,
  ...all.filter(
    (file) =>
      /^_next\/static\/.+\.(js|css)$/.test(file) || isNeededFont(file) ||
      /^(manifest\.webmanifest|icon\.svg)$/.test(file) ||
      // What the router loads instead of a whole page when a link is followed.
      (/(^|\/)(index|__next\..+)\.txt$/.test(file) && !/^(404|_not-found)\//.test(file)),
  ),
].sort();

const hash = createHash("sha256");
let size = 0;
for (const file of files) {
  const content = readFileSync(join("out", file));
  hash.update(file).update(content);
  size += file.endsWith(".woff2") ? content.length : gzipSync(content).length;
}
const fill = (text, line, value) => {
  if (!text.includes(line)) throw new Error(`out/sw.js has no line "${line}"`);
  return text.replace(line, () => value);
};
let worker = readFileSync("out/sw.js", "utf8");
worker = fill(worker, 'const VERSION = "";', `const VERSION = "${hash.digest("hex").slice(0, 12)}";`);
worker = fill(worker, "const FILES = [];", `const FILES = ${JSON.stringify(files.map((file) => file.replace(/index\.html$/, "")))};`);
writeFileSync("out/sw.js", worker);
console.log(`Offline list: ${files.length} files, about ${Math.round(size / 1024)} KB to download.`);
