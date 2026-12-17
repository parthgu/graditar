/**
 * The sheet over the home page finale's gradient: the page colour, with holes that show the gradient behind it.
 *
 * Everything starts from a mask, a number from 0 to 1 at each point of the window: 1 shows the gradient, 0 is page.
 * A bell-shaped edge that rises from the bottom opens it, and the wordmark closes it. Around every edge of the
 * mask there is a halo, a faint ring of gradient reaching out into the page, and a rim, a little white laid just
 * inside the edge.
 *
 * It is drawn by the graphics card. Drawn with page filters instead, every frame is blurred on the processor at
 * the screen's full resolution, which a phone cannot do in time. Here the blurs are worked out on drawings a
 * fraction of the window's size, where they cost little, and only the last step runs at full size.
 */

/** The most pixels the sheet is drawn at. A larger window is drawn at a lower pixel ratio. */
const MAX_PIXELS = 8e6;

/** What the mask shows in one frame. Lengths are CSS px unless they say otherwise. */
export type SheetScene =
  /** The whole window is gradient. */
  | { kind: "clear" }
  /** Page above an edge with a bell-shaped dip in it. All three are shares of the window: of its height, except the bell's width. */
  | { kind: "open"; level: number; height: number; width: number }
  /**
   * The word, stretched upwards from the bottom edge and blurred, pushed through a brightness cut-off: `gain`
   * scales the blur so the cut-off lands on mid grey, and `contrast` pulls the two sides apart.
   */
  | { kind: "close"; stretch: number; blur: number; gain: number; contrast: number }
  /** A cross-fade from the whole gradient (0) to the finished word (1). */
  | { kind: "fade"; amount: number };

export type SheetFrame = {
  /** The window's height. The word is cropped by its bottom edge and stretches up from it. */
  windowHeight: number;
  /** The page colour, each part from 0 to 1. */
  page: readonly [number, number, number];
  /** How much of the gradient's brightness the halo carries, and how much white the rim adds. */
  halo: number;
  rim: number;
  scene: SheetScene;
};

/** A drawing of the word at rest, white on black, and the part of the window it covers. */
export type WordImage = {
  source: HTMLCanvasElement;
  /** The drawing's left edge and width. */
  left: number;
  width: number;
  /** How far the drawing reaches above the window's bottom edge, and its whole height. */
  above: number;
  height: number;
};

export type FinaleSheet = {
  /** Drawn pixels per CSS px. Set by `resize`. */
  readonly ratio: number;
  /** The widest and tallest a word drawing may be, in pixels. */
  readonly limit: number;
  /**
   * Sizes the sheet for a window. `reach` is how far the halo spreads, and `finest` the most drawn pixels to a
   * CSS px. Returns whether anything changed.
   */
  resize(width: number, height: number, reach: number, finest: number): boolean;
  setWord(word: WordImage): void;
  draw(frame: SheetFrame): void;
  dispose(): void;
};

const VERTEX = "attribute vec2 p; void main() { gl_Position = vec4(p, 0., 1.); }";

/** Each drawing covers part of the page. `here` is the point of the page a fragment stands for. */
const HEAD = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
// x of the left edge, y of the bottom edge, CSS px per fragment
uniform vec3 uView;
vec2 here() { return vec2(uView.x + gl_FragCoord.x * uView.z, uView.y - gl_FragCoord.y * uView.z); }
`;

/**
 * The blurred word is stored across two colour channels. The cut-off can sit far out in the blur's tail, at about
 * a hundredth of full brightness, where one channel has three steps to offer and the edge would come out in terraces.
 */
const PACK = `
vec4 pack(float v) { float x = clamp(v, 0., 1.) * 255.; float whole = floor(x); return vec4(whole / 255., x - whole, 0., 1.); }
float unpack(vec4 c) { return (floor(c.r * 255. + .5) + c.g) / 255.; }
`;

/** The word, stretched upwards from the crop line. */
const WORD = `
uniform sampler2D uWord;
// left edge, height above the crop line, 1 / width, 1 / height
uniform vec4 uWordBox;
// y of the crop line, the stretch, half the distance between the two samples
uniform vec3 uCrop;
float wordAt(vec2 at) {
  float up = (uCrop.x - at.y) / uCrop.y;
  vec2 uv = vec2((at.x - uWordBox.x) * uWordBox.z, (uWordBox.y - up) * uWordBox.w);
  // The drawing has several rows to each row of the screen, so the word keeps a sharp top when it is stretched.
  // At rest those rows are averaged, or the top would be jagged instead.
  return .5 * (texture2D(uWord, uv - vec2(0., uCrop.z)).r + texture2D(uWord, uv + vec2(0., uCrop.z)).r);
}
`;

const MASK = `
// 0 opening, 1 closing, 2 cross-fade
uniform float uMode;
uniform vec2 uWindow;
// level, height and width of the bell as shares of the window, and the softness of its edge in CSS px
uniform vec4 uBell;
uniform sampler2D uSmear;
// the part of the smear in use, in fragments, and 1 / its full size
uniform vec4 uSmearArea;
uniform vec3 uSmearView;
// gain, contrast, share of the smear in the word, cross-fade amount
uniform vec4 uGoo;

float erf(float x) {
  float t = 1. / (1. + .3275911 * abs(x));
  float y = 1. - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - .284496736) * t + .254829592) * t * exp(-x * x);
  return sign(x) * y;
}

float smearAt(vec2 at) {
  vec2 t = vec2(at.x - uSmearView.x, uSmearView.y - at.y) / uSmearView.z - .5;
  vec2 f = fract(t);
  vec2 last = uSmearArea.xy - .5;
  vec2 a = clamp(floor(t) + .5, vec2(.5), last) * uSmearArea.zw;
  vec2 b = clamp(floor(t) + 1.5, vec2(.5), last) * uSmearArea.zw;
  return mix(
    mix(unpack(texture2D(uSmear, a)), unpack(texture2D(uSmear, vec2(b.x, a.y))), f.x),
    mix(unpack(texture2D(uSmear, vec2(a.x, b.y))), unpack(texture2D(uSmear, b)), f.x),
    f.y);
}

float maskAt(vec2 at) {
  if (uMode < .5) {
    // How far this point is below the edge, measured across the edge, through a soft step.
    float x = at.x / uWindow.x - .5;
    float bell = uBell.y * exp(-x * x / (2. * uBell.z * uBell.z));
    float edge = (uBell.x - bell) * uWindow.y;
    float slope = bell * x / (uBell.z * uBell.z) * uWindow.y / uWindow.x;
    return .5 + .5 * erf((at.y - edge) / sqrt(1. + slope * slope) / (uBell.w * 1.41421356));
  }
  float word = wordAt(at);
  if (uMode > 1.5) return mix(1., word, uGoo.w);
  if (uGoo.z > 0.) word = mix(word, smearAt(at), uGoo.z);
  return clamp((clamp(word * uGoo.x, 0., 1.) - .5) * uGoo.y + .5, 0., 1.);
}
`;

/** The word blurred sideways. Samples a blur's width apart land on the word itself, so no detail is skipped. */
const SMEAR_ACROSS = `${HEAD}${PACK}${WORD}
uniform float uSigma;
void main() {
  vec2 at = here();
  float sum = 0., total = 0.;
  for (int i = -6; i <= 6; i++) {
    float f = float(i);
    // A narrow blur needs only the samples next to it.
    if (abs(f) > 3. * uSigma + 1.) continue;
    float w = exp(-f * f / (2. * uSigma * uSigma));
    sum += w * wordAt(at + vec2(f * uView.z, 0.));
    total += w;
  }
  gl_FragColor = pack(sum / total);
}
`;

const SMEAR_DOWN = `${HEAD}${PACK}
uniform sampler2D uSource;
uniform vec4 uArea;
uniform float uSigma;
void main() {
  float sum = 0., total = 0.;
  for (int i = -6; i <= 6; i++) {
    float f = float(i);
    if (abs(f) > 3. * uSigma + 1.) continue;
    float w = exp(-f * f / (2. * uSigma * uSigma));
    vec2 t = vec2(gl_FragCoord.x, clamp(gl_FragCoord.y + f, .5, uArea.y - .5));
    sum += w * unpack(texture2D(uSource, t * uArea.zw));
    total += w;
  }
  gl_FragColor = pack(sum / total);
}
`;

const MASK_SMALL = `${HEAD}${PACK}${WORD}${MASK}
void main() { gl_FragColor = vec4(vec3(maskAt(here())), 1.); }
`;

const GLOW_BLUR = `${HEAD}
uniform sampler2D uSource;
// one fragment along the blur, and 1 / size
uniform vec4 uStep;
uniform float uSigma;
void main() {
  vec2 uv = gl_FragCoord.xy * uStep.zw;
  float sum = 0., total = 0.;
  for (int i = -10; i <= 10; i++) {
    float f = float(i);
    float w = exp(-f * f / (2. * uSigma * uSigma));
    sum += w * texture2D(uSource, uv + f * uStep.xy).r;
    total += w;
  }
  gl_FragColor = vec4(vec3(sum / total), 1.);
}
`;

/**
 * The sheet itself. The halo is a dimmed, widely blurred copy of the mask, kept wherever it is brighter than the
 * mask, so a faint ring of gradient reaches past every edge. The sheet is the page colour wherever the result is
 * dark. The rim is white, laid where the mask is bright but a tighter blur of it is not yet.
 */
const SHEET = `${HEAD}${PACK}${WORD}${MASK}
uniform sampler2D uSpread;
uniform sampler2D uNear;
// left edge, bottom edge, 1 / width, 1 / height of the two blurs
uniform vec4 uGlowBox;
uniform vec2 uGlow;
uniform vec3 uPage;
void main() {
  vec2 at = here();
  float mask = maskAt(at);
  float shown = mask;
  float rim = 0.;
  if (uGlow.x + uGlow.y > 0.) {
    vec2 uv = vec2(at.x - uGlowBox.x, uGlowBox.y - at.y) * uGlowBox.zw;
    shown = max(mask, uGlow.x * texture2D(uSpread, uv).r);
    rim = clamp(uGlow.y * (1. - texture2D(uNear, uv).r), 0., 1.) * mask;
  }
  float cover = 1. - shown;
  gl_FragColor = vec4(min(uPage * cover + rim, 1.), min(cover + rim, 1.));
}
`;

type Program = { handle: WebGLProgram; at: (name: string) => WebGLUniformLocation | null };
type Target = { texture: WebGLTexture; frame: WebGLFramebuffer; width: number; height: number };

const smooth = (from: number, to: number, v: number): number => {
  const t = Math.min(1, Math.max(0, (v - from) / (to - from)));
  return t * t * (3 - 2 * t);
};

/** Sets up the sheet on a canvas. Returns null where the browser has no WebGL, or it fails to start. */
export function createFinaleSheet(canvas: HTMLCanvasElement): FinaleSheet | null {
  const gl = canvas.getContext("webgl", { antialias: false, depth: false, stencil: false });
  if (!gl || gl.isContextLost()) return null;

  const owned: { programs: WebGLProgram[]; textures: WebGLTexture[]; frames: WebGLFramebuffer[] } = {
    programs: [],
    textures: [],
    frames: [],
  };

  const shader = (type: number, source: string): WebGLShader => {
    const made = gl.createShader(type);
    if (!made) throw new Error("no shader");
    gl.shaderSource(made, source);
    gl.compileShader(made);
    return made;
  };

  const vertex = shader(gl.VERTEX_SHADER, VERTEX);
  const program = (fragment: string, samplers: Record<string, number>): Program => {
    const handle = gl.createProgram();
    if (!handle) throw new Error("no program");
    owned.programs.push(handle);
    const made = shader(gl.FRAGMENT_SHADER, fragment);
    gl.attachShader(handle, vertex);
    gl.attachShader(handle, made);
    gl.bindAttribLocation(handle, 0, "p");
    gl.linkProgram(handle);
    if (!gl.getProgramParameter(handle, gl.LINK_STATUS)) {
      throw new Error(gl.getShaderInfoLog(made) || gl.getProgramInfoLog(handle) || "link failed");
    }
    gl.deleteShader(made);
    const places = new Map<string, WebGLUniformLocation | null>();
    const at = (name: string) => {
      if (!places.has(name)) places.set(name, gl.getUniformLocation(handle, name));
      return places.get(name) ?? null;
    };
    gl.useProgram(handle);
    for (const [name, unit] of Object.entries(samplers)) gl.uniform1i(at(name), unit);
    return { handle, at };
  };

  const texture = (filter: number): WebGLTexture => {
    const made = gl.createTexture();
    if (!made) throw new Error("no texture");
    owned.textures.push(made);
    gl.bindTexture(gl.TEXTURE_2D, made);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, filter);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, filter);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    return made;
  };

  const target = (filter: number): Target => {
    const made = texture(filter);
    const frame = gl.createFramebuffer();
    if (!frame) throw new Error("no framebuffer");
    owned.frames.push(frame);
    return { texture: made, frame, width: 0, height: 0 };
  };

  const size = (it: Target, width: number, height: number) => {
    it.width = width;
    it.height = height;
    gl.activeTexture(gl.TEXTURE4);
    gl.bindTexture(gl.TEXTURE_2D, it.texture);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, width, height, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    gl.bindFramebuffer(gl.FRAMEBUFFER, it.frame);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, it.texture, 0);
  };

  let smearAcross: Program;
  let smearDown: Program;
  let maskSmall: Program;
  let glowBlur: Program;
  let sheet: Program;
  let word: WebGLTexture;
  // The blurred word, sideways only and then both ways.
  let smearHalf: Target;
  let smear: Target;
  // The mask drawn small, a spare, and its two blurs.
  let small: Target;
  let spare: Target;
  let near: Target;
  let spread: Target;
  try {
    smearAcross = program(SMEAR_ACROSS, { uWord: 0 });
    smearDown = program(SMEAR_DOWN, { uSource: 4 });
    maskSmall = program(MASK_SMALL, { uWord: 0, uSmear: 1 });
    glowBlur = program(GLOW_BLUR, { uSource: 4 });
    sheet = program(SHEET, { uWord: 0, uSmear: 1, uSpread: 2, uNear: 3 });
    word = texture(gl.LINEAR);
    smearHalf = target(gl.NEAREST);
    smear = target(gl.NEAREST);
    small = target(gl.LINEAR);
    spare = target(gl.LINEAR);
    near = target(gl.LINEAR);
    spread = target(gl.LINEAR);
  } catch (error) {
    console.warn("The finale falls back to a plain fade:", error);
    return null;
  }

  const corners = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, corners);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);
  gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
  gl.disable(gl.BLEND);
  gl.clearColor(0, 0, 0, 0);

  // An empty word until the real one is drawn.
  gl.activeTexture(gl.TEXTURE0);
  gl.bindTexture(gl.TEXTURE_2D, word);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.LUMINANCE, 1, 1, 0, gl.LUMINANCE, gl.UNSIGNED_BYTE, new Uint8Array(1));

  let ratio = 1;
  let wide = 0;
  let tall = 0;
  let reach = 0;
  // How far the working drawings reach past the window on each side, so their blurs have no false edge there.
  let margin = 0;
  // Drawn pixels to one fragment of the small mask.
  let glowStep = 1;
  let wordBox: [number, number, number, number] = [0, 0, 0, 0];
  // Rows of the word drawing to one drawn pixel, and the height of one row in the drawing.
  let wordRows = 1;
  let wordRow = 0;

  const paint = (to: Target | null, width: number, height: number, using: Program) => {
    gl.bindFramebuffer(gl.FRAMEBUFFER, to ? to.frame : null);
    gl.viewport(0, 0, width, height);
    gl.useProgram(using.handle);
  };
  const source = (it: Target) => {
    gl.activeTexture(gl.TEXTURE4);
    gl.bindTexture(gl.TEXTURE_2D, it.texture);
  };
  const run = () => gl.drawArrays(gl.TRIANGLES, 0, 3);

  return {
    get ratio() {
      return ratio;
    },
    limit: Math.min(4096, gl.getParameter(gl.MAX_TEXTURE_SIZE) as number),

    resize(width, height, halo, finest) {
      // One drawn pixel to each pixel of the screen where that is affordable: a canvas the browser has to scale
      // shows the word with softer edges.
      const next = Math.min(window.devicePixelRatio || 1, finest, Math.max(0.75, Math.sqrt(MAX_PIXELS / (width * height))));
      if (width === wide && height === tall && halo === reach && next === ratio) return false;
      wide = width;
      tall = height;
      reach = halo;
      ratio = next;
      // The halo's blur takes in nothing from further away than this.
      margin = Math.ceil(3 * reach) + 4;
      canvas.width = Math.round(width * ratio);
      canvas.height = Math.round(height * ratio);

      const across = (width + 2 * margin) * ratio;
      const down = (height + 2 * margin) * ratio;
      // The smear is never drawn finer than half size: a blur too small for that is close to no blur.
      size(smearHalf, Math.ceil(across / 2), Math.ceil(down / 2));
      size(smear, Math.ceil(across / 2), Math.ceil(down / 2));
      // The small mask has a fragment to every two thirds of the rim's blur, which is as coarse as it can be
      // and still carry that blur.
      glowStep = Math.max(1, (0.4 * reach * ratio) / 1.5);
      for (const it of [small, spare, near, spread]) size(it, Math.ceil(across / glowStep), Math.ceil(down / glowStep));

      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, smear.texture);
      gl.activeTexture(gl.TEXTURE2);
      gl.bindTexture(gl.TEXTURE_2D, spread.texture);
      gl.activeTexture(gl.TEXTURE3);
      gl.bindTexture(gl.TEXTURE_2D, near.texture);
      return true;
    },

    setWord(image) {
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, word);
      gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.LUMINANCE, gl.LUMINANCE, gl.UNSIGNED_BYTE, image.source);
      wordBox = [image.left, image.above, 1 / image.width, 1 / image.height];
      wordRows = image.source.height / (image.height * ratio);
      wordRow = 1 / image.source.height;
    },

    draw({ windowHeight, page, halo, rim, scene }) {
      if (scene.kind === "clear") {
        gl.bindFramebuffer(gl.FRAMEBUFFER, null);
        gl.viewport(0, 0, canvas.width, canvas.height);
        gl.clear(gl.COLOR_BUFFER_BIT);
        return;
      }

      let mode = 2;
      let bell: [number, number, number, number] = [0, 0, 1, 1];
      let stretch = 1;
      let goo: [number, number, number, number] = [1, 1, 0, 0];
      let smearArea: [number, number, number, number] = [1, 1, 1, 1];
      let smearView: [number, number, number] = [0, 0, 1];
      if (scene.kind === "open") {
        mode = 0;
        // The edge is soft over about half a hundredth of the window's longer side.
        bell = [scene.level, scene.height, scene.width, 0.0056 * Math.max(wide, windowHeight)];
      } else if (scene.kind === "close") {
        mode = 1;
        stretch = scene.stretch;
        // The blur, in drawn pixels. Under two of them the sharp word takes over from the smear.
        const sigma = scene.blur * ratio;
        goo = [scene.gain, scene.contrast, smooth(0.6, 2, sigma), 0];
      } else {
        goo = [1, 1, 0, scene.amount];
      }
      const crop: [number, number, number] = [windowHeight, stretch, Math.min(1, Math.max(0, (wordRows / stretch - 1) / 3)) * wordRow];

      const wordTo = (it: Program) => {
        gl.uniform4f(it.at("uWordBox"), ...wordBox);
        gl.uniform3f(it.at("uCrop"), ...crop);
      };
      const maskTo = (it: Program) => {
        wordTo(it);
        gl.uniform1f(it.at("uMode"), mode);
        gl.uniform2f(it.at("uWindow"), wide, windowHeight);
        gl.uniform4f(it.at("uBell"), ...bell);
        gl.uniform4f(it.at("uSmearArea"), ...smearArea);
        gl.uniform3f(it.at("uSmearView"), ...smearView);
        gl.uniform4f(it.at("uGoo"), ...goo);
      };

      if (scene.kind === "close" && goo[2] > 0) {
        // Drawn so the blur is two fragments wide. That is as coarse as a blur can be drawn and come back smooth.
        const sigma = scene.blur * ratio;
        const step = Math.max(2, sigma / 2);
        const width = Math.min(smear.width, Math.ceil(((wide + 2 * margin) * ratio) / step));
        const height = Math.min(smear.height, Math.ceil(((tall + 2 * margin) * ratio) / step));
        smearView = [-margin, tall + margin, step / ratio];
        smearArea = [width, height, 1 / smear.width, 1 / smear.height];

        paint(smearHalf, width, height, smearAcross);
        gl.uniform3f(smearAcross.at("uView"), ...smearView);
        gl.uniform1f(smearAcross.at("uSigma"), Math.max(0.05, sigma / step));
        wordTo(smearAcross);
        run();

        paint(smear, width, height, smearDown);
        source(smearHalf);
        gl.uniform4f(smearDown.at("uArea"), ...smearArea);
        gl.uniform1f(smearDown.at("uSigma"), Math.max(0.05, sigma / step));
        run();
      }

      const glowing = halo > 0 || rim > 0;
      if (glowing) {
        const { width, height } = small;
        paint(small, width, height, maskSmall);
        gl.uniform3f(maskSmall.at("uView"), -margin, tall + margin, glowStep / ratio);
        maskTo(maskSmall);
        run();

        // The rim's blur first, then the rest of the halo's blur on top of it: two blurs in a row are one wider blur.
        const tight = (0.4 * reach * ratio) / glowStep;
        const rest = (Math.sqrt(1 - 0.4 * 0.4) * reach * ratio) / glowStep;
        const blur = (from: Target, to: Target, x: number, y: number, sigma: number) => {
          paint(to, width, height, glowBlur);
          source(from);
          gl.uniform4f(glowBlur.at("uStep"), x / width, y / height, 1 / width, 1 / height);
          gl.uniform1f(glowBlur.at("uSigma"), sigma);
          run();
        };
        blur(small, spare, 1, 0, tight);
        blur(spare, near, 0, 1, tight);
        blur(near, spare, 1, 0, rest);
        blur(spare, spread, 0, 1, rest);
      }

      paint(null, canvas.width, canvas.height, sheet);
      gl.uniform3f(sheet.at("uView"), 0, tall, 1 / ratio);
      maskTo(sheet);
      gl.uniform4f(
        sheet.at("uGlowBox"),
        -margin,
        tall + margin,
        ratio / (small.width * glowStep),
        ratio / (small.height * glowStep),
      );
      gl.uniform2f(sheet.at("uGlow"), glowing ? halo : 0, glowing ? rim : 0);
      gl.uniform3f(sheet.at("uPage"), ...page);
      run();
    },

    dispose() {
      for (const it of owned.programs) gl.deleteProgram(it);
      for (const it of owned.textures) gl.deleteTexture(it);
      for (const it of owned.frames) gl.deleteFramebuffer(it);
      gl.deleteBuffer(corners);
      gl.deleteShader(vertex);
    },
  };
}
