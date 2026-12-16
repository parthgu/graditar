/**
 * Graditar: deterministic gradient avatars as plain CSS or SVG.
 *
 * The same seed always gives the same gradient. Nothing is stored, fetched or
 * drawn on a canvas, so the output works in server-rendered HTML.
 *
 * Every visual decision is a "trait": a number from 0 to 1 derived from the
 * seed. A caller can pin any trait; the rest still come from the seed.
 */

/** Bumped whenever the same seed would produce a different picture. */
export const ALGORITHM_VERSION = 1;

export type Seed = string | number;

/** A pinned value (0 to 1), or a list of values the seed picks one from. */
export type TraitPin = number | readonly number[];

export interface Traits {
  /** Base colour, as a position around the colour wheel. */
  hue: number;
  /** How far the other colours sit from the base: 0 neighbours, 1 opposites. */
  harmony: number;
  /** 0 is pale and soft, 1 is deep and vivid. */
  tone: number;
  /**
   * How many blobs of colour, from one (0) to nine (1). The first blob takes
   * the background's colour, so one blob is a single flat colour, two blobs
   * show two colours, and so on. Left to the seed, this stays at three or more.
   */
  spots: number;
  /** How far the blobs sit from the centre. */
  spread: number;
  /** 0 gives defined blobs, 1 gives a smooth wash. */
  softness: number;
  /** Strength of the glossy highlight in the upper left. 0 turns it off. */
  highlight: number;
  /** Rearranges the blobs without changing the colours. */
  layout: number;
}

export type GraditarOptions = { readonly [K in keyof Traits]?: TraitPin };

export interface Spot {
  /** Centre and radii, as percentages of the frame. */
  x: number;
  y: number;
  rx: number;
  ry: number;
  /** Hex colour, "#rrggbb". */
  color: string;
}

export interface GraditarSpec {
  /** The resolved traits, after pins are applied. */
  traits: Traits;
  /** The palette, as hex colours. */
  colors: string[];
  /** Fill behind everything. */
  base: string;
  /** Blobs in paint order, bottom first. */
  spots: Spot[];
  /** Opacity of each blob at evenly spaced steps from its centre to its rim. */
  falloff: number[];
  /** White glow, or null when the highlight trait is 0. */
  highlight: (Omit<Spot, "color"> & { opacity: number }) | null;
}

export interface GraditarStyle {
  backgroundColor: string;
  backgroundImage: string;
}

export interface SvgOptions extends GraditarOptions {
  /** Sets width and height attributes. Leave out to size with CSS. */
  size?: number;
  /** Accessible name. Leave out for a decorative image. */
  title?: string;
}

// ---------------------------------------------------------------------------
// Seeded numbers
// ---------------------------------------------------------------------------

function mix(h: number): number {
  h ^= h >>> 16;
  h = Math.imul(h, 0x21f0aaad);
  h ^= h >>> 15;
  h = Math.imul(h, 0x735a2d97);
  h ^= h >>> 15;
  return h >>> 0;
}

function hashString(input: string): number {
  let h = 0x9e3779b9;
  for (let i = 0; i < input.length; i++) {
    h = Math.imul(h ^ input.charCodeAt(i), 0x5bd1e995);
    h = (h << 13) | (h >>> 19);
  }
  return mix(h ^ input.length);
}

/**
 * The n-th number (0 to 1) of a seed's stream. It is addressed by index, not
 * drawn in sequence, so changing one trait never shifts the others.
 */
function unit(h: number, n: number): number {
  return mix(h + Math.imul(n + 1, 0x9e3779b9)) / 4294967296;
}

const clamp01 = (v: number): number => (v < 0 ? 0 : v > 1 ? 1 : v);

function pick(pin: TraitPin | undefined, u: number): number {
  if (pin === undefined) return u;
  if (typeof pin === "number") return clamp01(pin);
  return pin.length ? clamp01(pin[Math.floor(u * pin.length)] as number) : u;
}

// ---------------------------------------------------------------------------
// Colour: OKLCH in, hex out
// ---------------------------------------------------------------------------

function oklchToLinear(l: number, c: number, hDeg: number): [number, number, number] {
  const h = (hDeg * Math.PI) / 180;
  const a = c * Math.cos(h);
  const b = c * Math.sin(h);
  const l_ = (l + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m_ = (l - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s_ = (l - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return [
    4.0767416621 * l_ - 3.3077115913 * m_ + 0.2309699292 * s_,
    -1.2684380046 * l_ + 2.6097574011 * m_ - 0.3413193965 * s_,
    -0.0041960863 * l_ - 0.7034186147 * m_ + 1.707614701 * s_,
  ];
}

const inGamut = (rgb: number[]): boolean => rgb.every((v) => v >= -0.0005 && v <= 1.0005);

/** OKLCH to "#rrggbb". Chroma is reduced until the colour fits sRGB. */
function oklch(l: number, c: number, h: number): string {
  let rgb = oklchToLinear(l, c, h);
  if (!inGamut(rgb)) {
    let lo = 0;
    let hi = c;
    for (let i = 0; i < 12; i++) {
      const mid = (lo + hi) / 2;
      if (inGamut(oklchToLinear(l, mid, h))) lo = mid;
      else hi = mid;
    }
    rgb = oklchToLinear(l, lo, h);
  }
  return (
    "#" +
    rgb
      .map((v) => {
        const x = clamp01(v);
        const s = x <= 0.0031308 ? 12.92 * x : 1.055 * x ** (1 / 2.4) - 0.055;
        return Math.round(s * 255)
          .toString(16)
          .padStart(2, "0");
      })
      .join("")
  );
}

/** Hue offsets in degrees, ordered from neighbouring colours to opposites. */
const HARMONIES: readonly (readonly number[])[] = [
  [0, 24, 48, -20],
  [0, 35, 70, -35],
  [0, -45, 45, 90],
  [0, 60, 120, -40],
  [0, 150, 210, 30],
  [0, 120, 240],
  [0, 180, 28, 208],
];

// ---------------------------------------------------------------------------
// The model
// ---------------------------------------------------------------------------

/** Every trait name, in a stable order. */
export const TRAITS: readonly (keyof Traits)[] = [
  "hue",
  "harmony",
  "tone",
  "spots",
  "spread",
  "softness",
  "highlight",
  "layout",
];

/** How many colour harmonies the harmony trait is divided into. */
export const HARMONY_COUNT: number = 7;
/** Fewest and most blobs the spots trait can produce. */
export const SPOT_RANGE: readonly [number, number] = [1, 9];
/** The fewest blobs a seed chooses on its own. Fewer are only reachable by pinning. */
const SEED_MIN_SPOTS = 3;

const round = (v: number): number => Math.round(v * 10) / 10;

const FALLOFF_STEPS = 8;

/** Resolves a seed (plus any pinned traits) into colours and blob positions. */
export function graditarSpec(seed: Seed, options: GraditarOptions = {}): GraditarSpec {
  const h = hashString(String(seed));
  const traits = {} as Traits;
  TRAITS.forEach((key, i) => {
    traits[key] = pick(options[key], unit(h, i));
  });
  if (options.spots === undefined) {
    // Keep unpinned avatars in the upper part of the range, where they read as a mesh.
    const floor = (SEED_MIN_SPOTS - SPOT_RANGE[0]) / (SPOT_RANGE[1] - SPOT_RANGE[0]);
    traits.spots = floor + (1 - floor) * traits.spots;
  }

  // Colours.
  const baseHue = traits.hue * 360;
  const offsets = HARMONIES[Math.min(HARMONIES.length - 1, Math.floor(traits.harmony * HARMONIES.length))] as readonly number[];
  const lightness = 0.8 - 0.14 * traits.tone;
  const chroma = 0.15 + 0.12 * traits.tone;
  const colors = offsets.map((offset, i) => {
    const hue = (((baseHue + offset) % 360) + 360) % 360;
    // Yellows and greens only look clean when light; blues and purples carry
    // more colour when darker. Lean each hue toward where it is strongest.
    const toward = Math.cos(((hue - 105) * Math.PI) / 180);
    const lean = toward * (toward > 0 ? 0.18 : 0.08);
    const jitter = (unit(h, 16 + i) - 0.5) * 0.08;
    return oklch(Math.min(0.9, lightness + lean + jitter), chroma * (0.85 + 0.3 * unit(h, 24 + i)), hue);
  });

  // Blobs. The layout trait picks an independent stream of positions.
  const g = mix(h ^ Math.imul(Math.floor(traits.layout * 65535) + 1, 0x85ebca6b));
  const count = SPOT_RANGE[0] + Math.round(traits.spots * (SPOT_RANGE[1] - SPOT_RANGE[0]));
  const reach = 24 + 26 * traits.spread;
  const grow = 0.95 + 0.25 * traits.softness;
  const spots: Spot[] = [];
  for (let i = 0; i < count; i++) {
    const n = 8 * i;
    const angle = unit(g, n) * Math.PI * 2;
    const dist = (0.35 + 0.65 * Math.sqrt(unit(g, n + 1))) * reach;
    const r = (34 + 34 * unit(g, n + 2)) * grow;
    const squash = 0.82 + 0.36 * unit(g, n + 3);
    spots.push({
      x: round(50 + Math.cos(angle) * dist + (unit(g, n + 4) - 0.5) * 20),
      y: round(50 + Math.sin(angle) * dist + (unit(g, n + 5) - 0.5) * 20),
      rx: round(r * squash),
      ry: round(r / squash),
      color: colors[i % colors.length] as string,
    });
  }
  spots.sort((a, b) => b.rx * b.ry - a.rx * a.ry);

  // Opacity curve: a raised cosine, flat at the centre and flat at the rim, so
  // a blob has no visible peak and no visible edge. Softness thins or fattens
  // the middle. It is sampled finely because a browser joins the samples with
  // straight lines, and a coarse curve shows up as faint rings.
  const p = 0.65 + 0.75 * traits.softness;
  const falloff = Array.from({ length: FALLOFF_STEPS + 1 }, (_, i) =>
    Math.round((0.5 + 0.5 * Math.cos((Math.PI * i) / FALLOFF_STEPS)) ** p * 100) / 100,
  );

  const highlight =
    traits.highlight > 0
      ? {
          x: round(26 + 18 * unit(g, 900)),
          y: round(22 + 18 * unit(g, 901)),
          rx: 34,
          ry: 34,
          opacity: Math.round(traits.highlight * 40) / 100,
        }
      : null;

  return { traits, colors, base: colors[0] as string, spots, falloff, highlight };
}

// ---------------------------------------------------------------------------
// CSS output
// ---------------------------------------------------------------------------

const alphaHex = (a: number): string =>
  Math.round(clamp01(a) * 255)
    .toString(16)
    .padStart(2, "0");

function layer(s: Omit<Spot, "color">, color: string, alphas: readonly number[]): string {
  const stops = alphas.map((a, i) => {
    const hex = a >= 1 ? color : color + alphaHex(a);
    return i === 0 || i === alphas.length - 1 ? hex : `${hex} ${round((i * 100) / (alphas.length - 1))}%`;
  });
  return `radial-gradient(${s.rx}% ${s.ry}% at ${s.x}% ${s.y}%,${stops.join(",")})`;
}

function layers(m: GraditarSpec): string {
  const out: string[] = [];
  if (m.highlight) {
    const o = m.highlight.opacity;
    out.push(layer(m.highlight, "#ffffff", [o, o * 0.55, 0]));
  }
  // CSS paints the first layer on top, so the list runs top to bottom.
  for (let i = m.spots.length - 1; i >= 0; i--) {
    const s = m.spots[i] as Spot;
    out.push(layer(s, s.color, m.falloff));
  }
  return out.join(",");
}

/**
 * A style object for any element, typically an avatar's fallback slot:
 * `<AvatarFallback style={graditar(user.id)} />`
 */
export function graditar(seed: Seed, options?: GraditarOptions): GraditarStyle {
  const m = graditarSpec(seed, options);
  return { backgroundColor: m.base, backgroundImage: layers(m) };
}

/** The same gradient as one CSS `background` value. */
export function graditarCss(seed: Seed, options?: GraditarOptions): string {
  const m = graditarSpec(seed, options);
  return `${layers(m)},${m.base}`;
}

// ---------------------------------------------------------------------------
// SVG output
// ---------------------------------------------------------------------------

const escapeXml = (s: string): string =>
  s.replace(/[&<>"]/g, (ch) => (ch === "&" ? "&amp;" : ch === "<" ? "&lt;" : ch === ">" ? "&gt;" : "&quot;"));

/** A standalone SVG document for the gradient. */
export function graditarSvg(seed: Seed, options: SvgOptions = {}): string {
  const m = graditarSpec(seed, options);
  const defs: string[] = [];
  const ids = new Map<string, string>();
  // One gradient definition per colour, shared by every blob of that colour.
  // The id is derived from the content, so inlining many SVGs on one page is
  // safe: equal ids always mean equal gradients.
  const paint = (color: string, alphas: readonly number[]): string => {
    const stops = alphas
      .map((a, i) => {
        const offset = i === 0 ? "" : ` offset="${Math.round((i * 1000) / (alphas.length - 1)) / 1000}"`;
        const opacity = a >= 1 ? "" : ` stop-opacity="${Math.round(a * 100) / 100}"`;
        return `<stop${offset} stop-color="${color}"${opacity}/>`;
      })
      .join("");
    let id = ids.get(stops);
    if (!id) {
      id = "g" + hashString(stops).toString(36);
      ids.set(stops, id);
      defs.push(`<radialGradient id="${id}">${stops}</radialGradient>`);
    }
    return id;
  };
  const ellipse = (s: Omit<Spot, "color">, id: string): string =>
    `<ellipse cx="${s.x}" cy="${s.y}" rx="${s.rx}" ry="${s.ry}" fill="url(#${id})"/>`;

  const shapes = m.spots.map((s) => ellipse(s, paint(s.color, m.falloff)));
  if (m.highlight) {
    const o = m.highlight.opacity;
    shapes.push(ellipse(m.highlight, paint("#ffffff", [o, o * 0.55, 0])));
  }
  const size = options.size ? ` width="${options.size}" height="${options.size}"` : "";
  const label = options.title
    ? ` role="img" aria-label="${escapeXml(options.title)}"`
    : ` aria-hidden="true"`;
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" preserveAspectRatio="none"${size}${label}>` +
    `<defs>${defs.join("")}</defs>` +
    `<rect width="100" height="100" fill="${m.base}"/>` +
    shapes.join("") +
    `</svg>`
  );
}

/** The SVG as a data URI, for `<img src>`. Email clients and social cards need a PNG made from the SVG. */
export function graditarDataUri(seed: Seed, options?: SvgOptions): string {
  return (
    "data:image/svg+xml," +
    graditarSvg(seed, options).replace(/[#%<>"]/g, (ch) => "%" + ch.charCodeAt(0).toString(16).toUpperCase())
  );
}
