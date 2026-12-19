import { describe, expect, it } from "vitest";
import { graditar, graditarCss } from "graditar";
import { formatPins, FRAMEWORK_LIBRARIES, LIBRARIES, roundPin, snippet } from "./snippet";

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

  it.each([
    ["react-native", "paper", "Avatar.Text"],
    ["react-native", "nativebase", "native-base"],
    ["vue", "shadcn-vue", "AvatarFallback"],
    ["vue", "nuxt", "UAvatar"],
    ["vue", "primevue", "primevue/avatar"],
    ["svelte", "shadcn-svelte", "Avatar.Root"],
    ["svelte", "skeleton", "@skeletonlabs/skeleton-svelte"],
    ["solid", "kobalte", "Image.Fallback"],
    ["solid", "hope", "@hope-ui/solid"],
    ["astro", "daisy", "avatar-placeholder"],
    ["astro", "flowbite", "overflow-hidden rounded-full"],
  ] as const)("generates %s code for %s with the current seed and pins", (framework, library, marker) => {
    expect(FRAMEWORK_LIBRARIES[framework]).toContain(library);
    const code = snippet("grace", { tone: 0.25 }, framework, library);
    expect(code).toContain(marker);
    expect(code).toContain("grace");
    expect(code).toContain("{ tone: 0.25 }");
    expect(snippet("grace", {}, framework, "none")).not.toContain(marker);
  });

  it("ignores libraries from another framework", () => {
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
