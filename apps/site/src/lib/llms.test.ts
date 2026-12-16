import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import * as graditarPackage from "graditar";
import { describe, expect, it } from "vitest";

// public/llms.txt repeats what the package and the docs page say, by hand.
// These tests fail when it stops matching the built package.

const { resolve } = createRequire(import.meta.url);
const SITE = fileURLToPath(new URL("../..", import.meta.url));
const PACKAGE_JSON = resolve("graditar/package.json");
const manifest = JSON.parse(readFileSync(PACKAGE_JSON, "utf8")) as {
  types: string;
  homepage: string;
  repository: { url: string };
};

const text = readFileSync(join(SITE, "public/llms.txt"), "utf8");

/** Fenced code blocks, in order. */
const blocks = [...text.matchAll(/^```(\w*)\n([\s\S]*?)^```$/gm)].map((m) => ({ lang: m[1] as string, code: m[2] as string }));
/** The file with its code blocks removed, so a "#" inside code is not read as a heading. */
const prose = text.replace(/^```\w*\n[\s\S]*?^```$/gm, "");
/** The one block that declares the API. */
const api = blocks.find((block) => block.code.includes("export declare function"))?.code ?? "";

const stripComments = (code: string): string => code.replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");

/** Top-level declarations with comments, the `export` keyword and all whitespace removed. */
function declarations(code: string): string[] {
  const out: string[] = [];
  let depth = 0;
  let current = "";
  for (const ch of stripComments(code)) {
    current += ch;
    if (ch === "{" || ch === "(") depth++;
    if (ch === "}" || ch === ")") depth--;
    const done = depth === 0 && (ch === ";" || (ch === "}" && /^\s*export\s+interface\b/.test(current)));
    if (done) {
      out.push(current.replace(/\s+/g, "").replace(/^export/, ""));
      current = "";
    }
  }
  expect(current.trim()).toBe("");
  return out.sort();
}

/** The doc comment written directly above an exported constant in the API block. */
const commentAbove = (name: string): string =>
  new RegExp(`/\\*\\*((?:(?!\\*/)[\\s\\S])*)\\*/\\s*export declare const ${name}\\b`).exec(api)?.[1] ?? "";

const literal = (value: unknown): string => JSON.stringify(value).replace(/,/g, ", ");

describe("llms.txt format", () => {
  it("starts with one H1 and a blockquote summary", () => {
    const lines = text.split("\n");
    expect(lines[0]).toBe("# Graditar");
    expect(lines[1]).toBe("");
    expect(lines[2]).toMatch(/^> \S/);
    expect(prose.match(/^# /gm)).toHaveLength(1);
  });

  it("keeps only link lists under the H2 headings", () => {
    const sections = prose.split(/^## .*$/m).slice(1);
    expect(sections.length).toBeGreaterThan(0);
    for (const section of sections) {
      const lines = section.split("\n").filter((line) => line.trim() !== "");
      expect(lines.length).toBeGreaterThan(0);
      for (const line of lines) expect(line).toMatch(/^- \[[^\]]+\]\(https:\/\/[^)\s]+\)(: \S.*)?$/);
    }
  });

  it("links only to the repository and to pages the site has", () => {
    const repository = manifest.repository.url.replace(/\.git$/, "");
    const urls = [...text.matchAll(/https?:\/\/[^\s)"'`>]+/g)].map((m) => m[0]);
    expect(urls.length).toBeGreaterThan(0);
    for (const url of urls) {
      if (url === repository) continue;
      expect(url.startsWith(`${manifest.homepage}/`), url).toBe(true);
      const page = join(SITE, "src/app", new URL(url).pathname, "page.tsx");
      expect(existsSync(page), `${url} has no page`).toBe(true);
    }
    // No relative links: a reader may have this file without its URL.
    for (const [, target] of prose.matchAll(/\]\(([^)]*)\)/g)) expect(target).toMatch(/^https:\/\//);
  });
});

describe("llms.txt and the package", () => {
  it("declares every export exactly as the built package does", () => {
    const built = readFileSync(join(dirname(PACKAGE_JSON), manifest.types), "utf8");
    expect(declarations(api)).toEqual(declarations(built));
  });

  it("declares every runtime export", () => {
    for (const name of Object.keys(graditarPackage)) {
      expect(api, name).toMatch(new RegExp(`export declare (function|const) ${name}\\b`));
    }
  });

  it("states the value of each constant", () => {
    for (const name of ["ALGORITHM_VERSION", "TRAITS", "HARMONY_COUNT", "SPOT_RANGE"] as const) {
      expect(commentAbove(name), name).toContain(`The value is ${literal(graditarPackage[name])}.`);
    }
  });

  it("describes every trait, in order", () => {
    const section = /^### Traits$([\s\S]*?)^###? /m.exec(prose)?.[1] ?? "";
    const described = [...section.matchAll(/^- `(\w+)`: \S/gm)].map((m) => m[1]);
    expect(described).toEqual([...graditarPackage.TRAITS]);
  });

  it("gives the blob count the package gives", () => {
    const [min, max] = graditarPackage.SPOT_RANGE;
    expect(text).toContain(`from ${min} to ${max}`);
    expect(text).toContain(`\`${min} + Math.round(spots * ${max - min})\``);
    for (let n = min; n <= max; n++) {
      expect(graditarPackage.graditarSpec("ada", { spots: (n - min) / (max - min) }).spots).toHaveLength(n);
    }
  });

  it("gives the install commands the site gives", () => {
    const source = readFileSync(join(SITE, "src/components/InstallCommand.tsx"), "utf8");
    const commands = [...source.matchAll(/"((?:npm|pnpm|yarn|bun) [^"]+)"/g)].map((m) => m[1] as string);
    expect(commands.length).toBeGreaterThan(0);
    for (const command of commands) expect(text).toContain(command);
  });

  it("has examples that type-check against the built package", () => {
    const examples = blocks.filter((block) => block.lang === "ts" || block.lang === "tsx");
    expect(examples.length).toBeGreaterThan(1);
    // Inside the site, so "graditar" and the React types resolve as they do for the site's own code.
    const dir = join(SITE, "node_modules/.cache/llms-txt");
    rmSync(dir, { recursive: true, force: true });
    mkdirSync(dir, { recursive: true });
    const files = examples.map((block, i) => {
      const file = `example-${i + 1}.${block.lang}`;
      writeFileSync(join(dir, file), block.code);
      return file;
    });
    writeFileSync(
      join(dir, "tsconfig.json"),
      JSON.stringify({ extends: "../../../tsconfig.json", compilerOptions: { incremental: false }, files, include: [] }),
    );
    const tsc = join(dirname(resolve("typescript/package.json")), "bin/tsc");
    const result = spawnSync(process.execPath, [tsc, "--noEmit", "-p", dir], { encoding: "utf8" });
    expect(`${result.stdout}${result.stderr}`).toBe("");
    expect(result.status).toBe(0);
  });
});
