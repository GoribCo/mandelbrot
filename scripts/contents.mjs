/**
 * Checks contents/ and turns it into the TypeScript in src/lib/generated/, which the pages and the explorer import.
 *
 *   node scripts/contents.mjs                    check, then write
 *   node scripts/contents.mjs --watch next dev   the same, run a command, and do it again after every change
 *
 * Every part of contents/ is a folder: data.yaml has what is the same in all languages, and en.yaml, bn.yaml …
 * have the texts. A text that is missing in a translation shows in English and gives a warning. Anything the
 * site cannot be built with is an error.
 */
import { spawn } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, watch, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { parse } from "yaml";
import { isProblem, readRule } from "../src/lib/fractals/ownFormula.ts";

const ROOT = fileURLToPath(new URL("..", import.meta.url));
const CONTENTS = join(ROOT, "contents");
const GENERATED = join(ROOT, "src/lib/generated");
/** Where the fractals with code of their own are listed. */
const RULES = join(ROOT, "src/lib/fractals/index.ts");
const FIRST = "en";
/** The pages whose texts are in contents/pages/, one folder each. */
const PAGES = ["home", "fractals", "gallery", "place", "fractal", "explorer", "make", "learn", "how", "classroom", "makers", "history", "help", "faq", "contact", "privacy", "terms", "not-found"];
/** What contents/site/data.yaml may say about a language. */
const LANGUAGE_KEYS = ["name", "short", "og", "script", "numbers", "decimal", "hyphens"];
const FRACTAL_KEYS = ["family", "formula", "rule", "home", "params", "power", "constant", "constantReach", "sliders", "steps", "levels", "reach", "sequences", "realAxes", "places"];
const SLIDERS = ["phoenixC", "phoenixP"];
const SLIDER_KEYS = ["label", "name", "min", "max", "step"];
/** Lines that a formula in `rule:` has no use for. */
const NOT_WITH_RULE = ["power", "sliders", "sequences", "levels", "realAxes"];
/** The numbers of c in `params:`, for a `rule:` with a `constant:`. */
const CONSTANT_PARAMS = ["juliaRe", "juliaIm"];
const RULE_PROBLEMS = {
  empty: () => "is empty",
  long: () => "is too long",
  bracket: () => "has a bracket without its partner",
  noZ: () => "has no z in it, so there is nothing to repeat",
  noValue: () => "has a part without a value, such as 1/0",
  unknown: (part) => `has "${part}", which is not known`,
  call: (part) => `needs brackets after ${part}, as in ${part}(z)`,
  missing: (part) => `has nothing after "${part}"`,
};
const PLACE_KEYS = ["x", "y", "zoom", "params", "colours"];

const isObject = (value) => typeof value === "object" && value !== null && !Array.isArray(value);
const folders = (name) => readdirSync(join(CONTENTS, name), { withFileTypes: true }).filter((entry) => entry.isDirectory()).map((entry) => entry.name);
/** One line of TeX, or a list of lines, as one formula. `\Re` and `\Im` become the words instead of old-style letters. */
const formulaOf = (formula) => {
  const lines = [formula].flat();
  const tex = lines.length > 1 ? String.raw`\begin{aligned} ${lines.map((line) => `&${line}`).join(String.raw` \\[0.4em] `)} \end{aligned}` : String(lines[0]);
  return tex.replace(/\\(Re|Im)(?![a-zA-Z])/g, String.raw`\operatorname{$1}`);
};
/** {gaps}, links and formulas have to be the same in every language. Only the number of fractals may be left out or added. */
const marks = (text) => (text.replace(/\{fractals(-\d+)?\}/g, "").match(/\{[\w-]+\}|\]\([^)]+\)|\$[^$]+\$/g) ?? []).sort().join(" ");

function build() {
  const errors = [];
  const warnings = [];

  function read(file) {
    const path = join(CONTENTS, file);
    if (!existsSync(path)) return undefined;
    try {
      return parse(readFileSync(path, "utf8")) ?? {};
    } catch (error) {
      errors.push(`contents/${file}: ${error.message}`);
      return undefined;
    }
  }
  function need(file) {
    const value = read(file);
    if (value === undefined && !errors.some((error) => error.startsWith(`contents/${file}:`))) errors.push(`contents/${file} is missing`);
    return value ?? {};
  }
  const unknown = (file, value, known) => {
    for (const key of Object.keys(value ?? {})) if (!known.includes(key)) errors.push(`contents/${file}: unknown line "${key}:" (known: ${known.join(", ")})`);
  };

  const needNumbers = (where, value, keys) => {
    for (const key of keys) if (typeof value?.[key] !== "number") errors.push(`${where} needs a number for ${key}`);
  };

  const site = need("site/data.yaml");
  const languages = Object.entries(site.languages ?? {}).map(([code, info]) => ({ code, ...info }));
  const codes = languages.map(({ code }) => code);
  for (const key of ["url", "github", "contact"]) if (!/^https:\/\//.test(site.maker?.[key] ?? "")) errors.push(`contents/site/data.yaml: maker: needs ${key}: with an address that starts with https://`);
  if (codes[0] !== FIRST) errors.push(`contents/site/data.yaml: "${FIRST}" must be the first of the languages`);
  for (const { code, ...info } of languages) {
    unknown("site/data.yaml", info, LANGUAGE_KEYS);
    if (!/^[a-z]{2}$/.test(code)) errors.push(`contents/site/data.yaml: "${code}" is not a language code of two small letters`);
    for (const key of ["name", "short", "og", "script"]) if (!info[key]) errors.push(`contents/site/data.yaml: ${code} needs ${key}:`);
  }

  const fractalCount = folders("fractals").length;
  /** {fractals} is how many there are, and {fractals-2} two fewer, in the digits of the language the text is in. */
  function counted(value, code) {
    if (Array.isArray(value)) return value.map((inner) => counted(inner, code));
    if (isObject(value)) return Object.fromEntries(Object.entries(value).map(([key, inner]) => [key, counted(inner, code)]));
    return String(value ?? "").replace(/\{fractals(?:-(\d+))?\}/g, (_, less = 0) => new Intl.NumberFormat(code).format(fractalCount - less));
  }

  /** Texts that show in English for now, by file. */
  const missing = new Map();

  /** The texts of a folder in every language, with English in the gaps. */
  function texts(name) {
    for (const file of readdirSync(join(CONTENTS, name))) {
      const code = file.replace(/\.yaml$/, "");
      if (file.endsWith(".yml")) errors.push(`contents/${name}/${file}: name it .yaml`);
      else if (file.endsWith(".yaml") && code !== "data" && !codes.includes(code)) {
        errors.push(`contents/${name}/${file}: "${code}" is not in languages: in contents/site/data.yaml`);
      }
    }
    const { version, ...english } = need(`${name}/${FIRST}.yaml`);
    if (!Number.isInteger(version) || version < 1) errors.push(`contents/${name}/${FIRST}.yaml: the first line must be "version: 1", or a higher whole number`);
    const all = { [FIRST]: complete(english, english, FIRST, `${name}/${FIRST}.yaml`) };
    for (const code of codes.slice(1)) {
      const file = `${name}/${code}.yaml`;
      const own = read(file);
      if (!own) {
        missing.set(file, ["everything"]);
        all[code] = all[FIRST];
        continue;
      }
      const { version: follows, ...translation } = own;
      if (!Number.isInteger(follows)) errors.push(`contents/${file}: the first line must be "version: ${version}", the version of ${FIRST}.yaml it was translated from`);
      else if (follows > version) errors.push(`contents/${file}: version ${follows} is higher than in ${FIRST}.yaml (${version})`);
      else if (follows < version) warnings.push(`contents/${file} follows version ${follows} of ${FIRST}.yaml, which is now ${version}`);
      all[code] = complete(translation, english, code, file);
    }
    return all;
  }

  function complete(own, english, code, file, path = "") {
    const at = path || "the file";
    const kind = (value) => (Array.isArray(value) ? "a list" : isObject(value) ? "a group of lines" : "a text");
    if (own === undefined || own === null || own === "") {
      if (english === undefined || english === null || english === "") errors.push(`contents/${file}: ${at} is empty`);
      else missing.set(file, [...(missing.get(file) ?? []), at]);
      return counted(english, FIRST);
    }
    if (kind(own) !== kind(english)) {
      errors.push(`contents/${file}: ${at} must be ${kind(english)}, as in ${FIRST}.yaml`);
      return english;
    }
    if (Array.isArray(english)) {
      if (own.length > english.length) errors.push(`contents/${file}: ${at} has ${own.length} entries, but ${english.length} in ${FIRST}.yaml`);
      return english.map((value, i) => complete(own[i], value, code, file, `${path} ${i + 1}`.trim()));
    }
    if (isObject(english)) {
      for (const key of Object.keys(own)) if (!(key in english)) errors.push(`contents/${file}: ${path ? `${path}: ` : ""}${key} is not in ${FIRST}.yaml`);
      return Object.fromEntries(Object.entries(english).map(([key, value]) => [key, complete(own[key], value, code, file, path ? `${path}: ${key}` : key)]));
    }
    if (marks(String(own)) !== marks(String(english))) errors.push(`contents/${file}: ${at} must have the same {gaps}, links and formulas as in ${FIRST}.yaml`);
    return counted(own, code);
  }

  /** Every folder in a part of contents/, in the order of contents/order.yaml. New ones come last. */
  const order = need("order.yaml");
  function sorted(part) {
    const names = folders(part);
    const wanted = order[part] ?? [];
    for (const name of wanted) if (!names.includes(name)) errors.push(`contents/order.yaml: there is no folder contents/${part}/${name}/`);
    for (const name of names) if (!/^[a-z0-9-]+$/.test(name)) errors.push(`contents/${part}/${name}/: only a-z, 0-9 and "-" may be in the name, because it is in addresses`);
    return [...wanted.filter((name) => names.includes(name)), ...names.filter((name) => !wanted.includes(name)).sort()];
  }
  const sameKeys = (where, own, wanted) => {
    for (const key of wanted) if (!(key in (own ?? {}))) errors.push(`${where} has no ${key}`);
    for (const key of Object.keys(own ?? {})) if (!wanted.includes(key)) errors.push(`${where} has ${key}, which is not in data.yaml`);
  };

  /** The fractals that have a line in RULES. Read as text, as a new one must count while `pnpm dev` runs. */
  const coded = Array.from(readFileSync(RULES, "utf8").split("export const RULES = {")[1]?.split("\n}")[0].matchAll(/^ {2}"?([a-z0-9-]+)"?: \w+,$/gm) ?? [], ([, slug]) => slug);

  /** What `rule:` adds to `params:`. With a `constant:`, c is the same for the whole picture, otherwise it is the point. */
  function readFormula(file, slug, { rule, constant, params, places, ...data }) {
    const wrong = (text) => errors.push(`contents/${file}: ${text}`);
    if (rule === undefined) {
      if (!coded.includes(slug) || slug === "own") wrong("needs rule: with a formula such as z^2 + c, or a rule in src/lib/fractals/ (see README, \"Add a fractal\")");
      for (const [where, own] of [["params:", params], ...Object.entries(places ?? {}).map(([id, place]) => [id, place?.params])]) {
        for (const key of ["rule", "fixed"]) if (key in (own ?? {})) wrong(`${where} cannot have ${key}. Use rule: in a line of its own`);
      }
      return undefined;
    }
    if (coded.includes(slug)) wrong(`rule: is of no use, as src/lib/fractals/index.ts has a rule for ${slug}. Remove one of them, or rename the folder`);
    for (const key of NOT_WITH_RULE) if (key in data) wrong(`${key}: does not work together with rule:`);
    const allowed = constant ? CONSTANT_PARAMS : [];
    for (const [where, own] of [["params:", params], ...Object.entries(places ?? {}).map(([id, place]) => [id, place?.params])]) {
      for (const [key, value] of Object.entries(own ?? {})) {
        if (!allowed.includes(key)) wrong(`${where} ${key} does not work together with rule:${CONSTANT_PARAMS.includes(key) ? " unless there is a constant: with the letter of c" : ""}`);
        else if (typeof value !== "number") wrong(`${where} needs a number for ${key}`);
      }
    }
    if (constant) needNumbers(`contents/${file}: params:`, params, CONSTANT_PARAMS);
    if (typeof rule !== "string") {
      wrong("rule: needs a formula such as z^2 + c. One that starts with | or [ needs 'quotes' around it");
      return undefined;
    }
    const program = readRule(rule);
    if (isProblem(program)) wrong(`rule: ${rule} ${RULE_PROBLEMS[program.type](program.part)}`);
    // c is in slot 1.
    else if (constant && program.result !== 1 && !program.steps.some(({ a, b }) => a === 1 || b === 1)) wrong(`constant: ${constant} changes nothing, as there is no c in rule: ${rule}`);
    return { ...params, rule, fixed: Boolean(constant) };
  }

  const families = sorted("families");
  /** The numbers of a fractal, checked. A new line in a data.yaml needs its name in FRACTAL_KEYS, and its check here. */
  function readFractal(slug) {
    const file = `fractals/${slug}/data.yaml`;
    const data = need(file);
    unknown(file, data, FRACTAL_KEYS);
    if (!families.includes(data.family)) errors.push(`contents/${file}: family: must be one of ${families.join(", ")}`);
    const lines = [data.formula].flat();
    if (!lines.length || !lines.every((line) => typeof line === "string" && line.trim())) {
      errors.push(`contents/${file}: formula: needs a line of TeX, or a list of lines. One that starts with | or has a colon and a space needs 'quotes' around it`);
    }
    needNumbers(`contents/${file}: home:`, data.home, ["x", "y", "width", "height"]);
    unknown(file, data.sliders, SLIDERS);
    for (const [name, slider] of Object.entries(data.sliders ?? {})) {
      unknown(file, slider, SLIDER_KEYS);
      needNumbers(`contents/${file}: sliders: ${name}`, slider, ["min", "max", "step"]);
      if (!["constant", "memory"].includes(slider.label) || !slider.name) errors.push(`contents/${file}: sliders: ${name} needs label: constant or memory, and name: with its letter in the formula`);
    }
    unknown(file, data.steps, ["start", "perDoubling"]);
    needNumbers(`contents/${file}: steps:`, data.steps, Object.keys(data.steps ?? {}));
    const places = Object.entries(data.places ?? {}).map(([id, place]) => {
      unknown(file, place, PLACE_KEYS);
      needNumbers(`contents/${file}: ${id}`, place, ["x", "y", "zoom"]);
      const { colours, ...rest } = place;
      return { id, ...rest, ...(colours && { paletteId: colours }) };
    });
    if (!places.length) errors.push(`contents/${file}: needs places:`);
    const rest = { ...data };
    delete rest.rule;
    const params = readFormula(file, slug, data);
    return { slug, ...rest, ...(params && { params }), formula: formulaOf(data.formula), places };
  }
  const fractals = sorted("fractals").map(readFractal);
  const byLanguage = (names, part) => {
    const all = names.map((name) => [name, texts(`${part}/${name}`)]);
    return Object.fromEntries(codes.map((code) => [code, Object.fromEntries(all.map(([name, own]) => [name, own[code]]))]));
  };
  for (const id of families) if (!fractals.some(({ family }) => family === id)) errors.push(`contents/families/${id}/: no fractal is in this family`);
  const familyTexts = byLanguage(families, "families");
  const fractalTexts = byLanguage(fractals.map(({ slug }) => slug), "fractals");
  for (const { slug, places, power } of fractals) {
    const english = fractalTexts[FIRST]?.[slug] ?? {};
    const where = `contents/fractals/${slug}/${FIRST}.yaml:`;
    for (const key of ["name", "summary", "body", "note", "questions"]) if (!english[key]) errors.push(`${where} needs ${key}:`);
    sameKeys(`${where} places:`, english.places, places.map(({ id }) => id));
    if (Boolean(power) !== Boolean(english.power)) errors.push(`${where} power: must be there if data.yaml has it, and only then`);
  }
  for (const { slug } of fractals) if (!existsSync(join(ROOT, `src/lib/images/generated/${slug}.webp`))) warnings.push(`contents/fractals/${slug}/ has no picture yet. Draw it with: pnpm images ${slug}`);
  const pictures = new Set(fractals.flatMap(({ slug, places }) => [slug, ...places.map(({ id }) => `${slug}-${id}`)]));
  const needPicture = (file, picture) => {
    if (picture && !pictures.has(picture)) errors.push(`contents/${file}: there is no picture "${picture}". Use a fractal, or fractal-place`);
  };

  const tours = sorted("tours").map((id) => {
    const file = `tours/${id}/data.yaml`;
    const { stops = [] } = need(file);
    for (const { fractal, place } of stops) needPicture(file, place ? `${fractal}-${place}` : fractal);
    return [id, stops];
  });
  const tourTexts = byLanguage(tours.map(([id]) => id), "tours");
  for (const [id, stops] of tours) {
    const count = tourTexts[FIRST]?.[id]?.stops?.length;
    if (count !== stops.length) errors.push(`contents/tours/${id}/: ${stops.length} stops in data.yaml, but ${count ?? 0} in ${FIRST}.yaml`);
  }

  const worksheets = sorted("worksheets").map((id) => ({ id, ...need(`worksheets/${id}/data.yaml`) }));
  const worksheetTexts = byLanguage(worksheets.map(({ id }) => id), "worksheets");
  for (const { id, tasks = [], picture } of worksheets) {
    needPicture(`worksheets/${id}/data.yaml`, picture);
    const count = worksheetTexts[FIRST]?.[id]?.tasks?.length;
    if (count !== tasks.length) errors.push(`contents/worksheets/${id}/: ${tasks.length} tasks in data.yaml, but ${count ?? 0} in ${FIRST}.yaml`);
  }

  const { moments = {}, sources = [] } = need("history/data.yaml");
  const historyTexts = texts("history");
  sameKeys(`contents/history/${FIRST}.yaml: moments:`, historyTexts[FIRST]?.moments, Object.keys(moments));
  for (const { picture } of Object.values(moments)) needPicture("history/data.yaml", picture);
  for (const { name, url } of sources) if (!name || !/^https:\/\//.test(url ?? "")) errors.push("contents/history/data.yaml: every source needs name: and a url: that starts with https://");

  const siteTexts = texts("site");
  const ui = texts("ui");
  const questions = texts("questions");
  const pages = PAGES.map((name) => [name.replace(/-(\w)/g, (_, letter) => letter.toUpperCase()), texts(`pages/${name}`)]);
  for (const name of folders("pages")) if (!PAGES.includes(name)) errors.push(`contents/pages/${name}/: no page uses this folder`);

  for (const [file, lines] of missing) {
    warnings.push(`contents/${file}: ${lines.length > 3 ? `${lines.slice(0, 3).join("; ")} and ${lines.length - 3} more` : lines.join("; ")} not translated yet, shown in English`);
  }
  if (errors.length) return { errors, warnings };

  const note = "// Written by scripts/contents.mjs from contents/. Changes here are lost.\n";
  const json = (value) => JSON.stringify(value, null, 1);
  const files = {
    "site.ts": `${note}export const SITE = ${json({ name: site.name, origin: site.origin, maker: site.maker })};\nexport const LANGUAGES = ${json(languages)} as const;\n`,
    "fractals.ts": `${note}export const FRACTALS = ${json(fractals)};\nexport const SLUGS = ${json(fractals.map(({ slug }) => slug))} as const;\nexport const FAMILIES = ${json(families)} as const;\n`,
    "rules.ts": `${note}/** The fractals whose formula is the \`rule:\` in their data.yaml. */\nexport const RULE_SLUGS = ${json(fractals.filter(({ params }) => params?.rule).map(({ slug }) => slug))} as const;\n`,
    "tours.ts": `${note}export const TOURS = ${json(Object.fromEntries(tours))} as const;\n`,
    "worksheets.ts": `${note}export const WORKSHEETS = ${json(worksheets)} as const;\n`,
    "history.ts": `${note}export const MOMENTS = ${json(Object.entries(moments).map(([id, moment]) => ({ id, ...moment })))} as const;\nexport const SOURCES = ${json(sources)};\n`,
    "texts.ts": `${note}${codes.map((code) => `import { texts as texts_${code} } from "./texts-${code}.ts";\n`).join("")}\nexport const TEXTS = { ${codes.map((code) => `${code}: texts_${code}`).join(", ")} };\n`,
  };
  for (const code of codes) {
    const own = {
      ui: { ...siteTexts[code], ...ui[code], ...Object.fromEntries(pages.map(([key, all]) => [key, all[code]])), tours: tourTexts[code], questions: questions[code].questions },
      families: familyTexts[code],
      fractals: fractalTexts[code],
      worksheets: worksheetTexts[code],
      moments: historyTexts[code].moments,
    };
    files[`texts-${code}.ts`] = `${note}export const texts = ${json(own)};\n`;
  }
  write(files);
  return { errors, warnings, summary: `contents/: ${fractals.length} fractals, ${pictures.size - fractals.length} places, ${languages.length} languages` };
}

/** Puts the files in src/lib/generated/, and takes away what is not among them. */
function write(files) {
  mkdirSync(GENERATED, { recursive: true });
  for (const name of readdirSync(GENERATED)) if (!(name in files)) rmSync(join(GENERATED, name));
  for (const [name, content] of Object.entries(files)) {
    const path = join(GENERATED, name);
    // Untouched files do not make the dev server work.
    if (!existsSync(path) || readFileSync(path, "utf8") !== content) writeFileSync(path, content);
  }
}

function run() {
  let result;
  try {
    result = build();
  } catch (error) {
    result = { errors: [`contents/ could not be read: ${error.message}`], warnings: [] };
  }
  const { errors, warnings, summary } = result;
  // A new language starts with hundreds of these.
  for (const warning of warnings.slice(0, 20)) console.warn(`Warning: ${warning}`);
  if (warnings.length > 20) console.warn(`Warning: and ${warnings.length - 20} more like these.`);
  for (const error of errors) console.error(`Error: ${error}`);
  console.log(errors.length ? `contents/ has ${errors.length} error${errors.length > 1 ? "s" : ""}, so the site keeps the last good version.` : `${summary}. All good${warnings.length ? ", apart from the warnings" : ""}.`);
  return errors.length === 0;
}

const good = run();
const at = process.argv.indexOf("--watch");
if (at < 0) {
  process.exitCode = good ? 0 : 1;
} else if (!good && !existsSync(join(GENERATED, "texts.ts"))) {
  process.exitCode = 1;
} else {
  let timer;
  watch(CONTENTS, { recursive: true }, () => {
    clearTimeout(timer);
    timer = setTimeout(run, 150);
  });
  const [command, ...rest] = process.argv.slice(at + 1);
  const child = spawn(command, rest, { stdio: "inherit" });
  // Ctrl+C reaches the command too, which then ends by itself.
  process.on("SIGINT", () => {});
  process.on("SIGTERM", () => child.kill("SIGTERM"));
  child.on("exit", (code) => process.exit(code ?? 0));
  child.on("error", (error) => {
    console.error(error.message);
    process.exit(1);
  });
}
