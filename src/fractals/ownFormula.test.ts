import { describe, expect, it } from "vitest";
import { ruleOf, type FractalParams } from "./index.ts";
import { burningShip } from "./rules/burning-ship.ts";
import { mandelbrot, quadratic } from "./rules/mandelbrot.ts";
import { multibrot } from "./rules/multibrot.ts";
import { tricorn } from "./rules/tricorn.ts";
import { INSIDE } from "./tools/escape.ts";
import { LONGEST_RULE, isProblem, readRule, runRule } from "./ownFormula.ts";
import { homeView } from "../lib/view.ts";

/** What a formula makes of z and c. */
function at(rule: string, z: [number, number], c: [number, number] = [0, 0]): [number, number] {
  const program = readRule(rule);
  if (isProblem(program)) throw new Error(`${rule}: ${JSON.stringify(program)}`);
  [program.re[0], program.im[0]] = z;
  [program.re[1], program.im[1]] = c;
  runRule(program);
  return [program.re[program.result], program.im[program.result]];
}
function same(rule: string, other: string) {
  const [z, c]: [number, number][] = [[0.7, -0.4], [-0.3, 1.1]];
  const [x, y] = at(rule, z, c);
  const [u, v] = at(other, z, c);
  expect(x, rule).toBeCloseTo(u, 12);
  expect(y, rule).toBeCloseTo(v, 12);
}
const problem = (rule: string) => {
  const result = readRule(rule);
  return isProblem(result) ? result : null;
};

describe("reading a formula", () => {
  it("knows what comes first", () => {
    expect(at("-z^2", [3, 0])[0]).toBe(-9);
    expect(at("2 + 3z", [4, 0])[0]).toBe(14);
    expect(at("z - 1 - 2", [10, 0])[0]).toBe(7);
    expect(at("z / 2 / 5", [10, 0])[0]).toBe(1);
    expect(at("2^3^z", [2, 0])[0]).toBeCloseTo(512, 9);
    expect(at("z^-2", [2, 0])[0]).toBe(0.25);
    expect(at("2^-z", [2, 0])[0]).toBeCloseTo(0.25, 12);
  });

  it("allows other ways to write the same", () => {
    same("cz(1-z)", "c * z * (1 - z)");
    same("z² + c", "z*z + c");
    same("z → z^2 + c", "z^2 + c");
    same("Z**3 − C", "z^3 - c");
    same("c sin(z)", "sin(z)*c");
    same("csin(z)", "c*sin(z)");
    same("e^z + c", "exp(z) + c");
    same("2|z|z", "2*abs(z)*z");
    same("|z - |c||", "abs(z - abs(c))");
    same("|(|z|) + c|", "abs(abs(z) + c)");
    same("2iπz", "2*i*pi*z");
    same("0,5z + ২c + ३", "0.5*z + 2*c + 3");
  });

  it("works out functions of complex numbers", () => {
    same("sin(z)^2 + cos(z)^2 + z", "1 + z");
    same("tan(z)", "sin(z)/cos(z)");
    same("sinh(z)", "(e^z - e^(-z))/2");
    same("cosh(z)", "(e^z + e^(-z))/2");
    same("tanh(z)", "sinh(z)/cosh(z)");
    same("exp(ln(z))", "z");
    same("sqrt(z)^2", "z");
    same("z^2.5", "z^2 * sqrt(z)");
    same("re(z) + i im(z)", "z");
    same("conj(z)", "re(z) - i*im(z)");
    expect(at("tan(z)", [1, 500])).toEqual([0, 1]);
  });

  it("says what is wrong", () => {
    expect(problem("  ")).toEqual({ type: "empty", part: "" });
    expect(problem("z^2 + k")).toEqual({ type: "unknown", part: "k" });
    expect(problem("z^2 + ")).toEqual({ type: "missing", part: "+" });
    expect(problem("sin z")).toEqual({ type: "call", part: "sin" });
    for (const rule of ["(z + c", "z + c)", "|z + c", "sin(z", "()z"]) expect(problem(rule), rule).not.toBeNull();
    expect(problem("(z + c")?.type).toBe("bracket");
    expect(problem("c^2 + 1")?.type).toBe("noZ");
    expect(problem("z + 1/0")?.type).toBe("noValue");
    expect(problem("z+".repeat(LONGEST_RULE))?.type).toBe("long");
    for (const rule of ["alert(1)", "z; c", "constructor", "z => c", "z.x", "`z`", "z[0]c'"]) expect(problem(rule), rule).not.toBeNull();
  });

  it("knows how fast it grows", () => {
    const degree = (rule: string) => (readRule(rule) as { degree: number }).degree;
    expect(degree("z^2 + c")).toBe(2);
    expect(degree("z^3 + c/z")).toBe(3);
    expect(degree("z - (z^3 - 1)/(3z^2)")).toBe(1);
    expect(degree("z^2.5 + c")).toBe(2.5);
    expect(degree("c sin(z)")).toBe(Infinity);
    expect(degree("(|re(z)| + i|im(z)|)^2 + c")).toBe(2);
  });
});

describe("drawing a formula", () => {
  const own = (rule: string, x: number, y: number, more: Partial<FractalParams> = {}) =>
    ruleOf("own").value(x, y, 200, { ...homeView("own").params, rule, ...more });
  const points = Array.from({ length: 200 }, (_, i) => [((i * 0.618) % 1) * 4 - 2.2, ((i * 0.377) % 1) * 3 - 1.5]);

  // From z = c instead of 0, each of these is one step ahead.
  it.each([
    ["z^2 + c", (x: number, y: number) => mandelbrot(x, y, 201)],
    ["z^4 + c", (x: number, y: number) => multibrot(x, y, 4, 201)],
    ["conj(z)^2 + c", (x: number, y: number) => tricorn(x, y, 201)],
    ["(|re(z)| + i|im(z)|)^2 + conj(c)", (x: number, y: number) => burningShip(x, y, 201)],
  ])("draws %s like the fractal that has it", (rule, known) => {
    for (const [x, y] of points) {
      const right = known(x, y);
      // The other one may start from conj(c), which is as far from 0.
      if (rule.includes("conj(c)") && right !== INSIDE) continue;
      expect(own(rule, x, y), `${x} ${y}`).toBeCloseTo(right === INSIDE ? INSIDE : Math.max(0, right - 1), 5);
    }
  });

  it("draws Julia sets, with the same c everywhere", () => {
    for (const [x, y] of points) {
      const value = own("z^2 + c", x, y, { fixed: true, juliaRe: -0.8, juliaIm: 0.156 });
      expect(value).toBeCloseTo(quadratic(x, y, -0.8, 0.156, 200), 5);
    }
  });

  it("colours points that settle where hardly any run away", () => {
    const values = points.map(([x, y]) => own("z - (z^3 - 1)/(3z^2)", x, y, { fixed: true }));
    expect(values.filter((value) => value === INSIDE).length).toBeLessThan(5);
    expect(new Set(values.map(Math.round)).size).toBeGreaterThan(5);
  });

  it("gives a usable value for any formula", () => {
    for (const rule of ["z^3 + c/z", "c e^z", "c/z", "z^z + c", "ln(z) + c", "1/(z - z)", "tan(z) c", "z", "sqrt(z)/c"])
      for (const [x, y] of [...points, [0, 0]]) {
        const value = own(rule, x, y);
        expect(value === INSIDE || (value >= 0 && value <= 201), `${rule} ${x} ${y}: ${value}`).toBe(true);
      }
  });
});
