import type { FractalKind, FractalParams } from "../fractals";
import { renderRows, type RenderRequest } from "../fractals/render";
import { agreement, gpuProgram, sequenceBits, suitsGpu } from "../fractals/gpu";

export type Picture = Omit<RenderRequest, "rowStart" | "rowEnd">;

/** Rows to draw at once, at most. */
export const MOST_ROWS = 256;
/** Points in the test picture, across and down. */
const TEST = { width: 24, height: 16 };
const GOOD_ENOUGH = 0.95;

const CORNERS = `#version 300 es
void main() { gl_Position = vec4(vec2(gl_VertexID == 1 ? 3 : -1, gl_VertexID == 2 ? 3 : -1), 0, 1); }`;

const UNIFORMS = ["uCentre", "uSize", "uPixel", "uRowStart", "uLimit", "uZoom", "uConstant", "uPhoenix", "uPower", "uSequence", "uLetters"] as const;
interface Program {
  program: WebGLProgram;
  at: Record<(typeof UNIFORMS)[number], WebGLUniformLocation | null>;
}

/** Works out the values of a picture on the graphics chip. Throws where there is none to use. */
export class Gpu {
  private readonly gl: WebGL2RenderingContext;
  private readonly programs = new Map<FractalKind, Program>();
  /** Which formula the program for "own" is for. */
  private ownKey = "";
  private readonly target: WebGLRenderbuffer | null;
  private width = 0;

  constructor() {
    // Without a real chip the browser would imitate one, which is slower than the usual way.
    const gl = new OffscreenCanvas(1, 1).getContext("webgl2", { failIfMajorPerformanceCaveat: true, antialias: false, depth: false });
    if (!gl) throw new Error("There is no graphics chip to draw with.");
    this.gl = gl;
    gl.disable(gl.DITHER);
    this.target = gl.createRenderbuffer();
    gl.bindRenderbuffer(gl.RENDERBUFFER, this.target);
    gl.bindFramebuffer(gl.FRAMEBUFFER, gl.createFramebuffer());
  }

  /** Whether it draws this picture as it should be. Compares a small copy with the usual way. */
  suits(picture: Picture): boolean {
    if (!suitsGpu(picture) || picture.width > this.gl.getParameter(this.gl.MAX_RENDERBUFFER_SIZE)) return false;
    const { width, height } = TEST;
    const pixelSize = Math.max((picture.width * picture.pixelSize) / width, (picture.height * picture.pixelSize) / height);
    const small = { ...picture, width, height, pixelSize, rowStart: 0, rowEnd: height };
    const half = picture.pixelSize / 2;
    const nearby = { ...small, centerX: small.centerX + half, centerY: small.centerY + half };
    return agreement(this.rows(small), renderRows(small).values, renderRows(nearby).values) >= GOOD_ENOUGH;
  }

  /** At most MOST_ROWS rows. */
  rows({ kind, params, maxIterations, zoom, centerX, centerY, pixelSize, width, height, rowStart, rowEnd }: RenderRequest): Float32Array<ArrayBuffer> {
    const { gl } = this;
    const { program, at } = this.program(kind, params);
    if (width > this.width) {
      gl.renderbufferStorage(gl.RENDERBUFFER, gl.RGBA8, width, MOST_ROWS);
      gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, this.target);
      this.width = width;
    }
    gl.useProgram(program);
    gl.uniform2f(at.uCentre, centerX, centerY);
    gl.uniform2f(at.uSize, width, height);
    gl.uniform1f(at.uPixel, pixelSize);
    gl.uniform1f(at.uRowStart, rowStart);
    gl.uniform1i(at.uLimit, maxIterations);
    gl.uniform1f(at.uZoom, zoom);
    gl.uniform2f(at.uConstant, params.juliaRe, params.juliaIm);
    gl.uniform2f(at.uPhoenix, params.phoenixC, params.phoenixP);
    gl.uniform1i(at.uPower, params.power);
    gl.uniform1i(at.uSequence, sequenceBits(params.sequence));
    gl.uniform1i(at.uLetters, params.sequence.length);
    gl.viewport(0, 0, width, rowEnd - rowStart);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    // Each pixel holds the four bytes of a number.
    const values = new Float32Array(width * (rowEnd - rowStart));
    gl.readPixels(0, 0, width, rowEnd - rowStart, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(values.buffer));
    if (gl.isContextLost() || gl.getError() !== gl.NO_ERROR) throw new Error("The graphics chip stopped.");
    return values;
  }

  private program(kind: FractalKind, params: FractalParams): Program {
    if (kind === "own" && this.ownKey !== `${params.fixed} ${params.rule}`) {
      this.ownKey = `${params.fixed} ${params.rule}`;
      const old = this.programs.get(kind);
      if (old) this.gl.deleteProgram(old.program);
      this.programs.delete(kind);
    }
    const known = this.programs.get(kind);
    if (known) return known;
    const { gl } = this;
    const program = gl.createProgram();
    for (const [type, source] of [[gl.VERTEX_SHADER, CORNERS], [gl.FRAGMENT_SHADER, gpuProgram(kind, params)]] as const) {
      const shader = gl.createShader(type);
      if (!shader || !source) throw new Error(`There is no program for ${kind}.`);
      gl.shaderSource(shader, source);
      gl.compileShader(shader);
      gl.attachShader(program, shader);
      // Goes with its program.
      gl.deleteShader(shader);
      if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw new Error(`${kind}: ${gl.getShaderInfoLog(shader)}`);
    }
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(`${kind}: ${gl.getProgramInfoLog(program)}`);
    const at = Object.fromEntries(UNIFORMS.map((name) => [name, gl.getUniformLocation(program, name)])) as Program["at"];
    this.programs.set(kind, { program, at });
    return { program, at };
  }
}
