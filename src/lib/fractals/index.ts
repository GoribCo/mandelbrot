/**
 * Every fractal that can be drawn. The names are those of the folders in contents/fractals/, which have their
 * texts and numbers. One with a `rule:` there needs nothing here. For any other: a file in rules/, two lines here, and
 * a folder there.
 */
import type { RULE_SLUGS } from "../generated/rules.ts";
import { gasketRule } from "./rules/apollonian-gasket.ts";
import { fernRule } from "./rules/barnsley-fern.ts";
import { biomorphRule } from "./rules/biomorph.ts";
import { buffaloRule } from "./rules/buffalo.ts";
import { burningShipRule } from "./rules/burning-ship.ts";
import { cellColonyRule } from "./rules/cell-colony.ts";
import { celticRule } from "./rules/celtic.ts";
import { chebyshevFlowersRule } from "./rules/chebyshev-flowers.ts";
import { collatzRule } from "./rules/collatz.ts";
import { coralReefRule } from "./rules/coral-reef.ts";
import { cosineMandelbrotRule } from "./rules/cosine-mandelbrot.ts";
import { doublePendulumRule } from "./rules/double-pendulum.ts";
import { dragonRule } from "./rules/dragon-curve.ts";
import { exponentialJuliaRule } from "./rules/exponential-julia.ts";
import { exponentialPetalsRule } from "./rules/exponential-petals.ts";
import { featherRule } from "./rules/feather.ts";
import { glynnRule } from "./rules/glynn.ts";
import { hermanRingsRule } from "./rules/herman-rings.ts";
import { flakeRule } from "./rules/hexaflake.ts";
import { juliaRule } from "./rules/julia.ts";
import { kaliRule } from "./rules/kali.ts";
import { kleinianSpiralsRule } from "./rules/kleinian-spirals.ts";
import { kochRule } from "./rules/koch-snowflake.ts";
import { lambdaRule } from "./rules/lambda.ts";
import { lyapunovRule } from "./rules/lyapunov.ts";
import { magnet2Rule } from "./rules/magnet-2.ts";
import { magnetJuliaRule } from "./rules/magnet-julia.ts";
import { magnetRule } from "./rules/magnet.ts";
import { mandelbrotRule } from "./rules/mandelbrot.ts";
import { manowarRule } from "./rules/manowar.ts";
import { mcmullenRule } from "./rules/mcmullen.ts";
import { multibrotRule } from "./rules/multibrot.ts";
import { newtonArchesRule } from "./rules/newton-arches.ts";
import { newtonBlossomsRule } from "./rules/newton-blossoms.ts";
import { newtonRule } from "./rules/newton.ts";
import { novaJuliaRule } from "./rules/nova-julia.ts";
import { novaRule } from "./rules/nova.ts";
import { ownRule } from "./rules/own.ts";
import { perpendicularShipRule } from "./rules/perpendicular-ship.ts";
import { phoenixRule } from "./rules/phoenix.ts";
import { pickoverStalksRule } from "./rules/pickover-stalks.ts";
import { powerTowerRule } from "./rules/power-tower.ts";
import { ringPlumesRule } from "./rules/ring-plumes.ts";
import { carpetRule } from "./rules/sierpinski-carpet.ts";
import { triangleRule } from "./rules/sierpinski-triangle.ts";
import { silkMandelbrotRule } from "./rules/silk-mandelbrot.ts";
import { sineJuliaRule } from "./rules/sine-julia.ts";
import { sineSquareRule } from "./rules/sine-square.ts";
import { spiderRule } from "./rules/spider.ts";
import { teardropRule } from "./rules/teardrop.ts";
import { tricornRule } from "./rules/tricorn.ts";
import type { FractalRule } from "./types.ts";

export const RULES = {
  mandelbrot: mandelbrotRule,
  julia: juliaRule,
  "burning-ship": burningShipRule,
  celtic: celticRule,
  buffalo: buffaloRule,
  tricorn: tricornRule,
  multibrot: multibrotRule,
  phoenix: phoenixRule,
  newton: newtonRule,
  nova: novaRule,
  magnet: magnetRule,
  lyapunov: lyapunovRule,
  spider: spiderRule,
  lambda: lambdaRule,
  "perpendicular-ship": perpendicularShipRule,
  "magnet-2": magnet2Rule,
  "sine-julia": sineJuliaRule,
  collatz: collatzRule,
  "power-tower": powerTowerRule,
  biomorph: biomorphRule,
  mcmullen: mcmullenRule,
  teardrop: teardropRule,
  "cosine-mandelbrot": cosineMandelbrotRule,
  "exponential-julia": exponentialJuliaRule,
  glynn: glynnRule,
  feather: featherRule,
  "herman-rings": hermanRingsRule,
  kali: kaliRule,
  manowar: manowarRule,
  "kleinian-spirals": kleinianSpiralsRule,
  "pickover-stalks": pickoverStalksRule,
  "silk-mandelbrot": silkMandelbrotRule,
  "newton-blossoms": newtonBlossomsRule,
  "magnet-julia": magnetJuliaRule,
  "double-pendulum": doublePendulumRule,
  "sine-square": sineSquareRule,
  "exponential-petals": exponentialPetalsRule,
  "cell-colony": cellColonyRule,
  "chebyshev-flowers": chebyshevFlowersRule,
  "nova-julia": novaJuliaRule,
  "ring-plumes": ringPlumesRule,
  "newton-arches": newtonArchesRule,
  "coral-reef": coralReefRule,
  "apollonian-gasket": gasketRule,
  "sierpinski-triangle": triangleRule,
  "sierpinski-carpet": carpetRule,
  hexaflake: flakeRule,
  "dragon-curve": dragonRule,
  "barnsley-fern": fernRule,
  "koch-snowflake": kochRule,
  /** What people type themselves. It is not one of the fractals of the site, and has no folder. */
  own: ownRule,
} satisfies Record<string, FractalRule>;

/** Also those whose formula is the `rule:` in their data.yaml. */
export type FractalKind = keyof typeof RULES | (typeof RULE_SLUGS)[number];
export type { FractalParams, FractalRule, PointRule } from "./types.ts";

/** scripts/contents.mjs makes sure that a fractal without a line above has a `rule:`. */
export const ruleOf = (kind: FractalKind): FractalRule => (RULES as Partial<Record<FractalKind, FractalRule>>)[kind] ?? ownRule;
/** Whether it repeats `params.rule`, which somebody typed here or in contents/. */
export const isTyped = (kind: FractalKind) => ruleOf(kind) === ownRule;
/** Whether each point gets the colour of the root it ends on, as in Newton's method. */
export const hasRoots = (kind: FractalKind) => ruleOf(kind).valueAndRoot !== undefined;
