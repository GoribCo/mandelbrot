/**
 * Runs after `next build`. Tells out/sw.js which files to save on the first visit: every
 * page, script, style and font the site needs. They are grouped by language, so that visitors
 * save only the ones they read. Pictures and the pages of places are left out, as they are saved when seen.
 */
import { createHash } from "node:crypto";
import { readFileSync, readdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { gzipSync } from "node:zlib";

const all = readdirSync("out", { recursive: true }).map(String).map((file) => file.replaceAll("\\", "/"));
const pages = all.filter((file) => file.endsWith("index.html") && !/^(404|_not-found|embed)\//.test(file));
/** The folder of each language but English. */
const others = [...new Set(pages.map((file) => file.split("/")[0]))].filter((folder) => /^[a-z]{2}$/.test(folder));
const html = pages.map((file) => readFileSync(join("out", file), "utf8")).join("\n");
/** Letters that only some languages need, by a character from their part of Unicode. */
const SCRIPTS = { bn: 0x0995, hi: 0x0915 };
/** Fonts for those letters. Unlike the others they are not preloaded, so find them in the styles. */
const scriptFonts = new Map();
for (const file of all.filter((name) => name.endsWith(".css"))) {
  for (const [face] of readFileSync(join("out", file), "utf8").matchAll(/@font-face\s*\{[^}]+\}/g)) {
    const font = face.match(/([^/"'()]+\.woff2)/)?.[1];
    const ranges = [...(face.match(/unicode-range:([^;}]+)/i)?.[1] ?? "").matchAll(/U\+([\da-f]+)(?:-([\da-f]+))?/gi)];
    for (const [lang, letter] of Object.entries(SCRIPTS)) {
      if (font && ranges.some(([, from, to = from]) => parseInt(from, 16) <= letter && letter <= parseInt(to, 16))) scriptFonts.set(font, lang);
    }
  }
}
for (const lang of Object.keys(SCRIPTS)) {
  if (![...scriptFonts.values()].includes(lang)) throw new Error(`No font found for ${lang}`);
}
const fontName = (file) => file.split("/").pop();
/** Fonts come in many alphabets. The pages preload the ones they use; KaTeX's are for the formulas. */
const isNeededFont = (file) => file.endsWith(".woff2") && (/KaTeX/.test(file) || html.includes(file) || scriptFonts.has(fontName(file)));

function groupOf(file) {
  const folder = file.split("/")[0];
  if (others.includes(folder)) return folder;
  if (scriptFonts.has(fontName(file))) return scriptFonts.get(fontName(file));
  return /^(_next\/|icon\.svg$|favicon\.ico$)/.test(file) ? "shared" : "en";
}

/** Files of a place's own page. There are hundreds. */
const isPlace = (file) => /(^|\/)fractals\/[^/]+\/(?!__)[^/]+\//.test(file);

const files = [
  ...pages,
  ...all.filter(
    (file) =>
      /^_next\/static\/.+\.(js|css)$/.test(file) || isNeededFont(file) ||
      /^(([a-z]{2}\/)?manifest\.webmanifest|icon\.svg)$/.test(file) ||
      // What the router loads instead of a whole page when a link is followed.
      (/(^|\/)(index|__next\..+)\.txt$/.test(file) && !/^(404|_not-found|embed)\//.test(file)),
  ),
].filter((file) => !isPlace(file)).sort();

const hash = createHash("sha256");
const groups = Object.fromEntries(["shared", "en", ...others].map((group) => [group, { files: [], size: 0 }]));
for (const file of files) {
  const content = readFileSync(join("out", file));
  hash.update(file).update(content);
  const group = groups[groupOf(file)];
  group.files.push(file.replace(/index\.html$/, ""));
  group.size += file.endsWith(".woff2") ? content.length : gzipSync(content).length;
}
const fill = (text, line, value) => {
  if (!text.includes(line)) throw new Error(`out/sw.js has no line "${line}"`);
  return text.replace(line, () => value);
};
let worker = readFileSync("out/sw.js", "utf8");
worker = fill(worker, 'const VERSION = "";', `const VERSION = "${hash.digest("hex").slice(0, 12)}";`);
worker = fill(worker, "const FILES = {};", `const FILES = ${JSON.stringify(Object.fromEntries(Object.entries(groups).map(([name, group]) => [name, group.files])))};`);
writeFileSync("out/sw.js", worker);
console.log(`Offline list: ${Object.entries(groups).map(([name, group]) => `${name} ${group.files.length} files, ${Math.round(group.size / 1024)} KB`).join("; ")}.`);
