import { describe, expect, it } from "vitest";
import { graditar, graditarCss } from "graditar";
import { formatPins, LIBRARIES, roundPin, snippet } from "./snippet";

describe("formatPins", () => {
  it("is empty when nothing is pinned", () => {
    expect(formatPins({})).toBe("");
  });

  it("lists pins in trait order, at two decimals", () => {
    expect(formatPins({ tone: 0.8, hue: 0.123456 })).toBe("{ hue: 0.12, tone: 0.8 }");
  });

  it("keeps a pin of zero", () => {
    expect(formatPins({ highlight: 0 })).toBe("{ highlight: 0 }");
  });
});

describe("snippet", () => {
  it("calls the function with only the seed when nothing is pinned", () => {
    expect(snippet("ada", {}, "react")).toContain(`style={graditar("ada")}`);
  });

  it("escapes the seed as a string literal", () => {
    expect(snippet(`a"b\\c`, {}, "react")).toContain(`graditar("a\\"b\\\\c")`);
  });

  it("keeps a quote in the seed from closing the Vue attribute", () => {
    expect(snippet(`a"b'c`, {}, "vue")).toContain(`:style="graditar('a&quot;b\\'c')"`);
  });

  it("passes the pins in every code format", () => {
    expect(snippet("ada", { hue: 0.5 }, "react")).toContain(`graditar("ada", { hue: 0.5 })`);
    expect(snippet("ada", { hue: 0.5 }, "react-native")).toContain(`...graditar("ada", { hue: 0.5 })`);
    expect(snippet("ada", { hue: 0.5 }, "vue")).toContain(`graditar('ada', { hue: 0.5 })`);
    expect(snippet("ada", { hue: 0.5 }, "svelte")).toContain(`graditarCss("ada", { hue: 0.5 })`);
    expect(snippet("ada", { hue: 0.5 }, "img")).toContain(`graditarDataUri("ada", { hue: 0.5 })`);
    for (const format of ["solid", "astro"] as const) {
      expect(snippet("ada", { hue: 0.5 }, format)).toContain(`graditarCss("ada", { hue: 0.5 })`);
    }
  });

  it("passes the seed and pins for every React UI library", () => {
    for (const library of LIBRARIES) {
      const code = snippet("ada", { hue: 0.5 }, "react", library);
      expect(code).toContain(`graditar("ada", { hue: 0.5 })`);
      expect(code.startsWith(`import { graditar } from "graditar";`)).toBe(true);
    }
  });

  it("only names a UI library in the React format", () => {
    expect(snippet("ada", {}, "vue", "mui")).toBe(snippet("ada", {}, "vue"));
  });

  it("prints the literal background for the CSS format", () => {
    const pins = { hue: 0.5 };
    const code = snippet("ada", pins, "css");
    const value = /background: ([\s\S]*);\n\}$/.exec(code)?.[1] as string;
    expect(value.replace(/\n\s+/g, "")).toBe(graditarCss("ada", pins));
  });

  it("reproduces what the editor shows", () => {
    // The editor renders graditar(seed, pins). Evaluate the call the snippet
    // prints and check it gives the same picture.
    const pins = { hue: roundPin(0.6189), softness: roundPin(0.25), highlight: 0 };
    const code = snippet("grace", pins, "react");
    const call = /style=\{(graditar\(.*\))\}/.exec(code)?.[1] as string;
    const fromSnippet = new Function("graditar", `return ${call}`)(graditar);
    expect(fromSnippet).toEqual(graditar("grace", pins));
  });
});
