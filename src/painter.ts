import { SEA } from './sea';

type Edges = { top: number; bottom: number };
export type Picture = {
  time: number;
  dark: boolean;
  vivid: boolean;
  // Heights from the top of the drawing: the site, its first photo, the others
  // that fill the screen, and the words of the host.
  top: number;
  cover: Edges | undefined;
  photos: Edges[];
  words: Edges | undefined;
  // The words are the last thing before the end of the page.
  ending: boolean;
};

const MOST_PHOTOS = 5;
const FAR = 99999;
const NAMES = ['size', 'time', 'scroll', 'ratio', 'photos', 'bank', 'origin', 'rate', 'look'] as const;
const CORNERS = 'attribute vec2 a; void main() { gl_Position = vec4(a, 0., 1.); }';

// Draws the scenery with the graphics chip, point by point: no picture is loaded.
export class Painter {
  #canvas: HTMLCanvasElement;
  #gl: WebGLRenderingContext;
  #places: Partial<Record<(typeof NAMES)[number], WebGLUniformLocation | null>> = {};
  // Points drawn for each one on the screen. The water is soft: fewer are enough.
  #detail = innerWidth < 760 ? 0.75 : 1;
  #pace = 0;
  #last = 0;

  private constructor(canvas: HTMLCanvasElement, gl: WebGLRenderingContext) {
    this.#canvas = canvas;
    this.#gl = gl;
  }

  // Nothing when the device cannot draw it.
  static on(canvas: HTMLCanvasElement): Painter | undefined {
    const gl = canvas.getContext('webgl', { antialias: false, powerPreference: 'low-power' });
    if (!gl) return undefined;
    const painter = new Painter(canvas, gl);
    return painter.prepare() ? painter : undefined;
  }

  prepare(): boolean {
    const gl = this.#gl;
    const program = gl.createProgram();
    for (const [type, code] of [[gl.VERTEX_SHADER, CORNERS], [gl.FRAGMENT_SHADER, SEA]] as const) {
      const shader = gl.createShader(type);
      if (!program || !shader) return false;
      gl.shaderSource(shader, code);
      gl.compileShader(shader);
      gl.attachShader(program, shader);
    }
    gl.bindAttribLocation(program, 0, 'a');
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return false;
    gl.useProgram(program);
    // One triangle, larger than the drawing.
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    for (const name of NAMES) this.#places[name] = gl.getUniformLocation(program, name);
    return true;
  }

  paint({ time, dark, vivid, top, cover, photos, words, ending }: Picture): void {
    const gl = this.#gl;
    const { clientWidth: width, clientHeight: height } = this.#canvas;
    if (!width || !height || gl.isContextLost()) return;
    const ratio = this.#detail * Math.min(1, 1100 / width);
    const [w, h] = [Math.round(width * ratio), Math.round(height * ratio)];
    if (this.#canvas.width !== w || this.#canvas.height !== h) Object.assign(this.#canvas, { width: w, height: h });
    gl.viewport(0, 0, w, h);

    const holes = new Float32Array(MOST_PHOTOS * 3);
    [cover, ...photos].slice(0, MOST_PHOTOS).forEach((edges, i) => {
      if (edges && edges.bottom > -400 && edges.top < height + 400) holes.set([edges.top, edges.bottom, 1], i * 3);
    });
    const at = this.#places;
    gl.uniform2f(at.size ?? null, width, height);
    gl.uniform1f(at.time ?? null, time);
    gl.uniform1f(at.scroll ?? null, -top);
    gl.uniform1f(at.ratio ?? null, w / width);
    gl.uniform3fv(at.photos ?? null, holes);
    gl.uniform2f(at.bank ?? null, words?.top ?? FAR, words?.bottom ?? FAR);
    // Without a first photo, the page opens on deep water.
    gl.uniform1f(at.origin ?? null, cover?.bottom ?? top - height);
    gl.uniform1f(at.rate ?? null, ending ? 5 : 1.25);
    gl.uniform2f(at.look ?? null, dark ? 1 : 0, vivid ? 1 : 0);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  // A device that struggles gets a softer drawing, never a slow page.
  keepUp(now: number): void {
    const wait = now - this.#last;
    this.#last = now;
    if (wait > 100) return;
    this.#pace = this.#pace * 0.95 + wait * 0.05;
    if (this.#pace > 21 && this.#detail > 0.4) {
      this.#detail -= 0.125;
      this.#pace = 14;
    }
  }
}
