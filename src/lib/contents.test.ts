import { spawnSync } from "node:child_process";
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

const PROJECT = fileURLToPath(new URL("../..", import.meta.url));
const NAME = "test-fractal";
let copy = "";

/** The script writes beside itself, so it runs on a copy of what it reads. */
beforeAll(() => {
  copy = mkdtempSync(join(tmpdir(), "contents-"));
  for (const path of ["contents", "scripts/contents.mjs", "src/lib/fractals/index.ts", "src/lib/fractals/ownFormula.ts", "package.json"]) {
    cpSync(join(PROJECT, path), join(copy, path), { recursive: true });
  }
  mkdirSync(join(copy, "src/lib"), { recursive: true });
  symlinkSync(join(PROJECT, "node_modules"), join(copy, "node_modules"));
  symlinkSync(join(PROJECT, "src/lib/images"), join(copy, "src/lib/images"));
  cpSync(join(copy, "contents/fractals/cell-colony"), join(copy, "contents/fractals", NAME), { recursive: true });
});
afterAll(() => rmSync(copy, { recursive: true, force: true }));

const PLAIN = `family: julia
formula: z^2 + c
home: { x: 0, y: 0, width: 3, height: 3 }
`;
const IDS = ["pinwheel", "strings", "sieve", "clouds", "lace", "sponge"];
const places = (more = "") => `places:\n${IDS.map((id) => `  ${id}: { x: 0, y: 0, zoom: 1${more} }`).join("\n")}\n`;

function check(lines: string, slug = NAME) {
  const file = join(copy, "contents/fractals", slug, "data.yaml");
  const before = readFileSync(file, "utf8");
  writeFileSync(file, lines);
  const { status, stdout, stderr } = spawnSync(process.execPath, ["scripts/contents.mjs"], { cwd: copy, encoding: "utf8" });
  writeFileSync(file, before);
  return { status, output: stdout + stderr };
}
const generated = (file: string) => {
  const text = readFileSync(join(copy, "src/lib/generated", file), "utf8");
  return JSON.parse(/= (\[[^]*?\])(?: as const)?;\n/.exec(text)![1]);
};

describe("a fractal with a rule in contents/", () => {
  it("needs nothing else, with c for the whole picture", () => {
    const { status, output } = check(`${PLAIN}rule: z^3 + c/z\nconstant: c\nparams: { juliaRe: 0.2, juliaIm: 0.1 }\n${places(", params: { juliaRe: 0.1 }")}`);
    expect(output).toContain(`pnpm images ${NAME}`);
    expect(status, output).toBe(0);
    expect(generated("rules.ts")).toContain(NAME);
    const made = generated("fractals.ts").find(({ slug }: { slug: string }) => slug === NAME);
    expect(made.params).toEqual({ juliaRe: 0.2, juliaIm: 0.1, rule: "z^3 + c/z", fixed: true });
    expect(made).not.toHaveProperty("rule");
  });
  it("takes the point for c without a constant", () => {
    const { status, output } = check(`${PLAIN}rule: '|z|^2 + c'\n${places()}`);
    expect(status, output).toBe(0);
    expect(generated("fractals.ts").find(({ slug }: { slug: string }) => slug === NAME).params).toEqual({ rule: "|z|^2 + c", fixed: false });
  });
  it.each([
    ["no rule at all", "", "needs rule:"],
    ["an unknown word", "rule: z^2 + foo\n", 'has "foo", which is not known'],
    ["an open bracket", "rule: (z^2 + c\n", "has a bracket without its partner"],
    ["no z", "rule: c^2\n", "has no z in it"],
    ["a function without brackets", "rule: sin z\n", "needs brackets after sin"],
    ["something missing", "rule: z^2 +\n", 'has nothing after "+"'],
    ["a number for a rule", "rule: 5\n", "rule: needs a formula"],
    ["a constant without a value", "rule: z^2 + c\nconstant: c\n", "params: needs a number for juliaRe"],
    ["a constant that does nothing", "rule: z^2 + 1\nconstant: c\nparams: { juliaRe: 1, juliaIm: 0 }\n", "constant: c changes nothing"],
    ["a value for c without a constant", "rule: z^2 + c\nparams: { juliaRe: 1, juliaIm: 0 }\n", "unless there is a constant:"],
    ["a slider that does nothing", "rule: z^2 + c\npower: { min: 2, max: 8 }\n", "power: does not work together with rule:"],
    ["a rule among the numbers", "params: { rule: z^2 + c }\n", "params: cannot have rule"],
  ])("refuses %s", (_, lines, message) => {
    const { status, output } = check(PLAIN + lines + places());
    expect(output).toContain(message);
    expect(status).toBe(1);
  });
  it("refuses a rule for a fractal that has code", () => {
    const { status, output } = check(`${PLAIN}rule: z^2 + c\n${places()}`, "cell-colony");
    expect(output).toContain("has a rule for cell-colony");
    expect(status).toBe(1);
  });
});
