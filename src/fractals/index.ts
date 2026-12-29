/**
 * Every fractal that can be drawn. The names are those of the folders in contents/fractals/, which have their
 * texts and numbers. To add one: a file in rules/, two lines here, and a folder there.
 */
import { gasketRule } from "./rules/apollonian-gasket.ts";
import { fernRule } from "./rules/barnsley-fern.ts";
import { biomorphRule } from "./rules/biomorph.ts";
import { buffaloRule } from "./rules/buffalo.ts";
import { burningShipRule } from "./rules/burning-ship.ts";
import { celticRule } from "./rules/celtic.ts";
import { collatzRule } from "./rules/collatz.ts";
import { cosineMandelbrotRule } from "./rules/cosine-mandelbrot.ts";
import { dragonRule } from "./rules/dragon-curve.ts";
import { exponentialJuliaRule } from "./rules/exponential-julia.ts";
import { glynnRule } from "./rules/glynn.ts";
import { flakeRule } from "./rules/hexaflake.ts";
import { juliaRule } from "./rules/julia.ts";
import { kochRule } from "./rules/koch-snowflake.ts";
import { lambdaRule } from "./rules/lambda.ts";
import { lyapunovRule } from "./rules/lyapunov.ts";
import { magnetRule } from "./rules/magnet.ts";
import { magnet2Rule } from "./rules/magnet-2.ts";
import { mandelbrotRule } from "./rules/mandelbrot.ts";
import { mcmullenRule } from "./rules/mcmullen.ts";
import { multibrotRule } from "./rules/multibrot.ts";
import { newtonRule } from "./rules/newton.ts";
import { novaRule } from "./rules/nova.ts";
import { ownRule } from "./rules/own.ts";
import { perpendicularShipRule } from "./rules/perpendicular-ship.ts";
import { phoenixRule } from "./rules/phoenix.ts";
import { powerTowerRule } from "./rules/power-tower.ts";
import { carpetRule } from "./rules/sierpinski-carpet.ts";
import { triangleRule } from "./rules/sierpinski-triangle.ts";
import { sineJuliaRule } from "./rules/sine-julia.ts";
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

export type FractalKind = keyof typeof RULES;
export type { FractalParams, FractalRule, PointRule } from "./types.ts";

export const ruleOf = (kind: FractalKind): FractalRule => RULES[kind];
/** Whether each point gets the colour of the root it ends on, as in Newton's method. */
export const hasRoots = (kind: FractalKind) => ruleOf(kind).valueAndRoot !== undefined;
