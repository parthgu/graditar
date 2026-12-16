import { describe, expect, it } from "vitest";
import { ALGORITHM_VERSION, graditar, graditarCss, graditarDataUri, graditarSpec, graditarSvg } from "../src/index";

const SEEDS = ["ada@example.com", "grace.hopper", "linus", "user_1042", "7f3c9a1e-22b4-4c0d-9a51-0e6f1c2d3b4a", "", "42", 42, "🦊"];

describe("golden output", () => {
  // If this fails, the same seed now draws a different avatar for every user
  // of the library. Only accept the new snapshot together with a bump of
  // ALGORITHM_VERSION and a major release.
  it(`is unchanged for algorithm version ${ALGORITHM_VERSION}`, () => {
    expect(SEEDS.map((seed) => ({ seed, css: graditarCss(seed), svg: graditarSvg(seed) }))).toMatchSnapshot();
  });
});

describe("determinism", () => {
  it("gives the same output for the same seed", () => {
    expect(graditarCss("ada")).toBe(graditarCss("ada"));
    expect(graditarSvg("ada")).toBe(graditarSvg("ada"));
  });

  it("treats a number and its string form as the same seed", () => {
    expect(graditarCss(42)).toBe(graditarCss("42"));
  });

  it("gives different output for different seeds", () => {
    const seen = new Set(Array.from({ length: 2000 }, (_, i) => graditarCss(`user-${i}`)));
    expect(seen.size).toBe(2000);
  });
});

describe("output shape", () => {
  it("only emits finite numbers and hex colours", () => {
    for (let i = 0; i < 2000; i++) {
      const m = graditarSpec(`seed-${i}`);
      for (const c of [...m.colors, m.base]) expect(c).toMatch(/^#[0-9a-f]{6}$/);
      for (const s of m.spots) for (const v of [s.x, s.y, s.rx, s.ry]) expect(Number.isFinite(v)).toBe(true);
      expect(graditarCss(`seed-${i}`)).not.toMatch(/NaN|undefined|Infinity/);
    }
  });

  it("returns a style object that matches the css string", () => {
    const style = graditar("ada");
    expect(`${style.backgroundImage},${style.backgroundColor}`).toBe(graditarCss("ada"));
  });

  it("draws the same blobs in css and svg", () => {
    const m = graditarSpec("ada");
    const out = graditarSvg("ada");
    const style = graditarCss("ada");
    for (const s of m.spots) {
      expect(out).toContain(`cx="${s.x}" cy="${s.y}" rx="${s.rx}" ry="${s.ry}"`);
      expect(style).toContain(`${s.rx}% ${s.ry}% at ${s.x}% ${s.y}%`);
    }
  });

  it("produces a data uri with no raw reserved characters", () => {
    const uri = graditarDataUri("ada");
    expect(uri.startsWith("data:image/svg+xml,")).toBe(true);
    expect(uri.slice(19)).not.toMatch(/[#<>"]/);
    expect(decodeURIComponent(uri.slice(19))).toBe(graditarSvg("ada"));
  });

  it("escapes the svg title", () => {
    expect(graditarSvg("ada", { title: `A "<b>" & co` })).toContain(`aria-label="A &quot;&lt;b&gt;&quot; &amp; co"`);
  });
});

describe("pinned traits", () => {
  it("leaves every other trait alone", () => {
    const free = graditarSpec("ada");
    const pinned = graditarSpec("ada", { hue: 0.9 });
    expect(pinned.traits).toEqual({ ...free.traits, hue: 0.9 });
    const place = (m: typeof free) => m.spots.map(({ x, y, rx, ry }) => [x, y, rx, ry]);
    expect(place(pinned)).toEqual(place(free));
    expect(pinned.colors).not.toEqual(free.colors);
  });

  it("clamps pins to the 0 to 1 range", () => {
    expect(graditarSpec("ada", { tone: 7 }).traits.tone).toBe(1);
    expect(graditarSpec("ada", { tone: -1 }).traits.tone).toBe(0);
  });

  it("lets the seed pick from a list", () => {
    const picks = new Set(Array.from({ length: 200 }, (_, i) => graditarSpec(`u${i}`, { hue: [0.1, 0.6] }).traits.hue));
    expect([...picks].sort()).toEqual([0.1, 0.6]);
  });

  it("turns the highlight off at 0", () => {
    expect(graditarSpec("ada", { highlight: 0 }).highlight).toBeNull();
    expect(graditarCss("ada", { highlight: 0 })).not.toContain("#ffffff");
  });
});

describe("blob count", () => {
  const hexes = (css: string) => new Set(css.match(/#[0-9a-f]{6}/g));

  it("stays between 3 and 9 when left to the seed", () => {
    const counts = new Set(Array.from({ length: 500 }, (_, i) => graditarSpec(`u${i}`).spots.length));
    expect([...counts].sort()).toEqual([3, 4, 5, 6, 7, 8, 9]);
  });

  it("covers 1 to 9 when pinned", () => {
    expect(graditarSpec("ada", { spots: 0 }).spots).toHaveLength(1);
    expect(graditarSpec("ada", { spots: 0.5 }).spots).toHaveLength(5);
    expect(graditarSpec("ada", { spots: 1 }).spots).toHaveLength(9);
  });

  it("draws one blob as a single flat colour", () => {
    expect(hexes(graditarCss("ada", { spots: 0, highlight: 0 })).size).toBe(1);
  });

  it("shows one more colour with each blob, up to the palette", () => {
    expect(hexes(graditarCss("ada", { spots: 0.125, highlight: 0 })).size).toBe(2);
    expect(hexes(graditarCss("ada", { spots: 0.25, highlight: 0 })).size).toBe(3);
  });
});
