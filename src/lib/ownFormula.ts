/**
 * Reads a formula that somebody typed, such as z^3 + c/z, and works it out. Nothing typed is ever run as
 * code: it becomes a list of steps from the few kinds below, and anything else is refused.
 * No React, no DOM.
 */

export const LONGEST_RULE = 120;
const MOST_STEPS = 80;
/** Whole powers up to this are multiplied out, which is quicker and more exact. */
const MOST_FACTORS = 32;

const TWO_PLACES = ["add", "sub", "mul", "div", "pow"] as const;
const ONE_PLACE = ["neg", "sin", "cos", "tan", "exp", "log", "sqrt", "abs", "conj", "re", "im"] as const;
export type Op = (typeof TWO_PLACES)[number] | (typeof ONE_PLACE)[number];
const OPS: readonly Op[] = [...TWO_PLACES, ...ONE_PLACE];
const [ADD, SUB, MUL, DIV, POW, NEG, SIN, COS, TAN, EXP, LOG, SQRT, ABS, CONJ, RE, IM] = OPS.keys();

/** What people can write, besides z, c, i, e, pi and numbers. */
export const FUNCTIONS = ["sin", "cos", "tan", "sinh", "cosh", "tanh", "exp", "log", "ln", "sqrt", "abs", "conj", "re", "im"] as const;
type FunctionName = (typeof FUNCTIONS)[number];
/** Longer names first, so that "sinh" is not read as "sin" and a stray h. */
const NAMES: readonly string[] = [...FUNCTIONS, "pi", "z", "c", "i", "e"].sort((a, b) => b.length - a.length);

export interface RuleProgram {
  /** Every step fills the next slot from one or two earlier ones. Slot 0 is z, slot 1 is c, then come the numbers. */
  steps: readonly { op: Op; a: number; b: number }[];
  constants: readonly (readonly [number, number])[];
  /** The slot with the result. */
  result: number;
  /** About how fast the result grows with a large z: 2 for z², Infinity for e^z. */
  degree: number;
  code: Uint8Array;
  a: Uint16Array;
  b: Uint16Array;
  re: Float64Array;
  im: Float64Array;
}

export type RuleProblem =
  | { type: "empty" | "long" | "bracket" | "noZ" | "noValue" }
  /** `part` is not known, needs brackets after it, or has nothing where something must follow. */
  | { type: "unknown" | "call" | "missing"; part: string };

class Refused extends Error {
  readonly problem: RuleProblem;
  constructor(problem: RuleProblem) {
    super(problem.type);
    this.problem = problem;
  }
}
const refuse = (type: RuleProblem["type"], part = ""): never => {
  throw new Refused({ type, part } as RuleProblem);
};

/** One step. Puts its result in slot `to`. */
function work(code: number, a: number, b: number, to: number, re: Float64Array, im: Float64Array): void {
  const x = re[a];
  const y = im[a];
  switch (code) {
    case ADD: re[to] = x + re[b]; im[to] = y + im[b]; return;
    case SUB: re[to] = x - re[b]; im[to] = y - im[b]; return;
    case MUL: {
      const u = re[b];
      const v = im[b];
      re[to] = x * u - y * v;
      im[to] = x * v + y * u;
      return;
    }
    case DIV: {
      const u = re[b];
      const v = im[b];
      const m = u * u + v * v;
      re[to] = (x * u + y * v) / m;
      im[to] = (y * u - x * v) / m;
      return;
    }
    case POW: {
      const u = re[b];
      const v = im[b];
      if (x === 0 && y === 0) {
        re[to] = u > 0 ? 0 : u === 0 && v === 0 ? 1 : Infinity;
        im[to] = 0;
        return;
      }
      const size = Math.log(Math.hypot(x, y));
      const turn = Math.atan2(y, x);
      const grown = Math.exp(u * size - v * turn);
      const turned = u * turn + v * size;
      re[to] = grown * Math.cos(turned);
      im[to] = grown * Math.sin(turned);
      return;
    }
    case NEG: re[to] = -x; im[to] = -y; return;
    case SIN: re[to] = Math.sin(x) * Math.cosh(y); im[to] = Math.cos(x) * Math.sinh(y); return;
    case COS: re[to] = Math.cos(x) * Math.cosh(y); im[to] = -Math.sin(x) * Math.sinh(y); return;
    case TAN: {
      // Far from the real axis both parts of the fraction overflow, but it is all but i or -i.
      if (Math.abs(y) > 20) { re[to] = 0; im[to] = Math.sign(y); return; }
      const m = Math.cos(2 * x) + Math.cosh(2 * y);
      re[to] = Math.sin(2 * x) / m;
      im[to] = Math.sinh(2 * y) / m;
      return;
    }
    case EXP: {
      const size = Math.exp(x);
      re[to] = size * Math.cos(y);
      im[to] = size * Math.sin(y);
      return;
    }
    case LOG: re[to] = Math.log(Math.hypot(x, y)); im[to] = Math.atan2(y, x); return;
    case SQRT: {
      const size = Math.hypot(x, y);
      re[to] = Math.sqrt(Math.max(0, (size + x) / 2));
      im[to] = (y < 0 ? -1 : 1) * Math.sqrt(Math.max(0, (size - x) / 2));
      return;
    }
    case ABS: re[to] = Math.hypot(x, y); im[to] = 0; return;
    case CONJ: re[to] = x; im[to] = -y; return;
    case RE: re[to] = x; im[to] = 0; return;
    case IM: re[to] = y; im[to] = 0; return;
  }
}

/** Growth of a step's result from that of what it takes. */
function grows(op: Op, a: number, b: number, exponent: readonly [number, number] | null): number {
  switch (op) {
    case "add": case "sub": return Math.max(a, b);
    case "mul": return a === Infinity || b === Infinity ? Infinity : a + b;
    case "div": return a === Infinity || b === Infinity ? Infinity : a - b;
    case "pow": return exponent && exponent[1] === 0 && a !== Infinity ? a * exponent[0] : a > 0 || b > 0 ? Infinity : 0;
    case "exp": case "sin": case "cos": return a > 0 ? Infinity : 0;
    case "tan": case "log": return 0;
    case "sqrt": return a / 2;
    default: return a;
  }
}

type Value = { slot: number } | { number: readonly [number, number] };
/** Before the numbers are counted, slots of steps are written as FIRST + their place in the list. */
const FIRST = 1000;

class Reader {
  private readonly tokens: string[];
  private at = 0;
  /** Bars of |z| that are open, as the same sign opens and closes. */
  private bars = 0;
  private readonly steps: { op: Op; a: number; b: number }[] = [];
  private readonly constants: (readonly [number, number])[] = [];
  private readonly growth = new Map<number, number>([[0, 1], [1, 0]]);
  private usesZ = false;

  constructor(text: string) {
    this.tokens = tokensOf(text);
  }

  read(): RuleProgram {
    if (!this.tokens.length) refuse("empty");
    const value = this.sum();
    if (this.at < this.tokens.length) refuse("bracket");
    if (!this.usesZ) refuse("noZ");
    const result = this.slotOf(value);
    const base = 2 + this.constants.length;
    const move = (slot: number) => (slot >= FIRST ? slot - FIRST + base : slot);
    const steps = this.steps.map(({ op, a, b }) => ({ op, a: move(a), b: move(b) }));
    const size = base + steps.length;
    const program: RuleProgram = {
      steps, constants: this.constants, result: move(result), degree: this.growth.get(result) ?? 0,
      code: Uint8Array.from(steps, ({ op }) => OPS.indexOf(op)),
      a: Uint16Array.from(steps, ({ a }) => a),
      b: Uint16Array.from(steps, ({ b }) => b),
      re: new Float64Array(size), im: new Float64Array(size),
    };
    this.constants.forEach(([x, y], i) => {
      program.re[2 + i] = x;
      program.im[2 + i] = y;
    });
    return program;
  }

  private sum(): Value {
    let left = this.product();
    for (let sign = this.tokens[this.at]; sign === "+" || sign === "-"; sign = this.tokens[this.at]) {
      this.at++;
      left = this.step(sign === "+" ? "add" : "sub", left, this.product());
    }
    return left;
  }

  private product(): Value {
    let left = this.signed();
    for (;;) {
      const sign = this.tokens[this.at];
      if (sign === "*" || sign === "/") {
        this.at++;
        left = this.step(sign === "*" ? "mul" : "div", left, this.signed());
      } else if (sign !== undefined && !"+-^)".includes(sign) && !(sign === "|" && this.bars)) {
        // 2z and c(1 - z) leave the sign out.
        left = this.step("mul", left, this.power());
      } else return left;
    }
  }

  private signed(): Value {
    if (this.tokens[this.at] === "+") {
      this.at++;
      return this.signed();
    }
    if (this.tokens[this.at] !== "-") return this.power();
    this.at++;
    return this.step("neg", this.signed());
  }

  /** -z^2 is -(z^2), and 2^3^z is 2^(3^z). */
  private power(): Value {
    const base = this.atom();
    if (this.tokens[this.at] !== "^") return base;
    this.at++;
    const exponent = this.signed();
    if ("number" in base && base.number[0] === Math.E && base.number[1] === 0) return this.step("exp", exponent);
    if ("number" in exponent && exponent.number[1] === 0) {
      const n = exponent.number[0];
      if (Number.isInteger(n) && Math.abs(n) <= MOST_FACTORS) {
        if (n === 0) return { number: [1, 0] };
        const whole = this.multiplied(base, Math.abs(n));
        return n > 0 ? whole : this.step("div", { number: [1, 0] }, whole);
      }
    }
    return this.step("pow", base, exponent);
  }

  private multiplied(base: Value, n: number): Value {
    if (n === 1) return base;
    const half = this.multiplied(base, n >> 1);
    const even = this.step("mul", half, half);
    return n % 2 ? this.step("mul", even, base) : even;
  }

  private atom(): Value {
    const token = this.tokens[this.at];
    if (token === undefined || "+-*/^)".includes(token)) {
      if (!this.at) return refuse(token === ")" ? "bracket" : "missing", token);
      return refuse("missing", this.tokens[this.at - 1]);
    }
    this.at++;
    if (/^[\d.]/.test(token)) {
      const number = Number(token);
      return Number.isFinite(number) ? { number: [number, 0] } : refuse("unknown", token);
    }
    if (token === "(") return this.inside(")");
    if (token === "|") {
      this.bars++;
      const value = this.inside("|");
      return this.step("abs", value);
    }
    switch (token) {
      case "z": this.usesZ = true; return { slot: 0 };
      case "c": return { slot: 1 };
      case "i": return { number: [0, 1] };
      case "e": return { number: [Math.E, 0] };
      case "pi": return { number: [Math.PI, 0] };
    }
    if (this.tokens[this.at] !== "(") return refuse("call", token);
    this.at++;
    return this.call(token as FunctionName, this.inside(")"));
  }

  /** What stands between brackets. Bars inside of brackets are pairs of their own. */
  private inside(end: string): Value {
    const outer = this.bars;
    if (end === ")") this.bars = 0;
    const value = this.sum();
    if (this.tokens[this.at] !== end) refuse("bracket");
    this.at++;
    this.bars = end === ")" ? outer : outer - 1;
    return value;
  }

  private call(name: FunctionName, value: Value): Value {
    const i = { number: [0, 1] } as const;
    const back = { number: [0, -1] } as const;
    switch (name) {
      case "ln": return this.step("log", value);
      // The same waves, turned by a quarter.
      case "sinh": return this.step("mul", back, this.step("sin", this.step("mul", i, value)));
      case "cosh": return this.step("cos", this.step("mul", i, value));
      case "tanh": return this.step("mul", back, this.step("tan", this.step("mul", i, value)));
      default: return this.step(name, value);
    }
  }

  private slotOf(value: Value): number {
    if ("slot" in value) return value.slot;
    const known = this.constants.findIndex(([x, y]) => Object.is(x, value.number[0]) && Object.is(y, value.number[1]));
    return 2 + (known >= 0 ? known : this.constants.push(value.number) - 1);
  }

  /** Adds a step, unless it is only about numbers or has been done before. */
  private step(op: Op, first: Value, second: Value = first): Value {
    if ("number" in first && "number" in second) {
      const re = Float64Array.of(first.number[0], second.number[0], 0);
      const im = Float64Array.of(first.number[1], second.number[1], 0);
      work(OPS.indexOf(op), 0, 1, 2, re, im);
      return Number.isFinite(re[2]) && Number.isFinite(im[2]) ? { number: [re[2], im[2]] } : refuse("noValue");
    }
    const a = this.slotOf(first);
    const b = this.slotOf(second);
    const known = this.steps.findIndex((step) => step.op === op && step.a === a && step.b === b);
    if (known >= 0) return { slot: FIRST + known };
    if (this.steps.length >= MOST_STEPS) refuse("long");
    const slot = FIRST + this.steps.push({ op, a, b }) - 1;
    this.growth.set(slot, grows(op, this.growth.get(a) ?? 0, this.growth.get(b) ?? 0, "number" in second ? second.number : null));
    return { slot };
  }
}

const SUPERSCRIPTS = "⁰¹²³⁴⁵⁶⁷⁸⁹";

function tokensOf(text: string): string[] {
  if (text.length > LONGEST_RULE) refuse("long");
  let rest = text.toLowerCase()
    .replace(/[০-৯]/g, (digit) => String(digit.charCodeAt(0) - 0x9e6)).replace(/[०-९]/g, (digit) => String(digit.charCodeAt(0) - 0x966))
    .replace(/(\d),(?=\d)/g, "$1.")
    .replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹]+/g, (digits) => `^${Array.from(digits, (digit) => SUPERSCRIPTS.indexOf(digit)).join("")} `)
    .replace(/\*\*/g, "^").replace(/[−–]/g, "-").replace(/[×·⋅]/g, "*").replace(/[÷:]/g, "/").replace(/π/g, "pi").replace(/[[{]/g, "(").replace(/[\]}]/g, ")")
    .replace(/^\s*(z\s*(→|->)|z?\s*=)/, "")
    .trimStart();
  const tokens: string[] = [];
  while (rest) {
    const token = /^(\d+\.?\d*|\.\d+)/.exec(rest)?.[0] ?? NAMES.find((name) => rest.startsWith(name)) ?? (/^[-+*/^()|]/.test(rest) ? rest[0] : null);
    if (!token) refuse("unknown", /^\p{L}+|^./u.exec(rest)?.[0]);
    tokens.push(token!);
    rest = rest.slice(token!.length).trimStart();
  }
  return tokens;
}

/** The steps of a formula, or what is wrong with it. */
export function readRule(text: string): RuleProgram | RuleProblem {
  try {
    return new Reader(text).read();
  } catch (error) {
    if (error instanceof Refused) return error.problem;
    throw error;
  }
}
export const isProblem = (result: RuleProgram | RuleProblem): result is RuleProblem => "type" in result;

let last: { rule: string; program: RuleProgram } | null = null;

/** The steps of a formula that is known to be right. Kept, as every point of a picture asks for them. */
export function programOf(rule: string): RuleProgram {
  if (last?.rule === rule) return last.program;
  const program = readRule(rule);
  if (isProblem(program)) throw new Error(`This formula cannot be used: ${rule}`);
  last = { rule, program };
  return program;
}

/** Works out the next z from the z and c in slots 0 and 1, and leaves it in slot `result`. */
export function runRule({ code, a, b, re, im, constants }: RuleProgram): void {
  const base = 2 + constants.length;
  for (let i = 0; i < code.length; i++) work(code[i], a[i], b[i], base + i, re, im);
}
