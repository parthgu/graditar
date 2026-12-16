import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { ALGORITHM_VERSION } from "graditar";
import { describe, expect, it } from "vitest";
import { GET as getAvatar } from "../app/api/v1/avatar.svg/route";
import { GET as getDocument } from "../app/openapi.json/route";
import { AVATAR_PARAMETERS } from "./avatar";
import { openapiDocument } from "./openapi";

const PATH = "/api/v1/avatar.svg";
const operation = openapiDocument.paths[PATH].get;

type Query = Record<string, string>;

function get(query: Query): Response {
  return getAvatar(new Request(`http://localhost${PATH}?${new URLSearchParams(query)}`));
}

/** Values just inside and just outside what a parameter's schema allows. */
function edges(schema: (typeof operation.parameters)[number]["schema"]): { inside: string[]; outside: string[] } {
  if (schema.type === "string") {
    return {
      inside: ["a".repeat(schema.minLength), "a".repeat(schema.maxLength)],
      outside: ["a".repeat(schema.minLength - 1), "a".repeat(schema.maxLength + 1)],
    };
  }
  return {
    inside: [schema.minimum, schema.default, schema.maximum].map(String),
    outside: [schema.minimum - 1, schema.maximum + 1].map(String),
  };
}

describe("the document", () => {
  it("is served as written", async () => {
    const response = getDocument();
    expect(response.status).toBe(200);
    expect(response.headers.get("Content-Type")).toBe("application/json; charset=utf-8");
    expect(await response.json()).toEqual(openapiDocument);
  });

  // If this fails because ALGORITHM_VERSION went up, the library now draws a
  // different picture for every seed. Do not move the route: add a new one for
  // the new version and keep the old one drawing the old pictures, because
  // other sites have its URLs in their pages and caches hold them for a year.
  it("describes routes that exist, under the library's algorithm version", () => {
    for (const path of Object.keys(openapiDocument.paths)) {
      expect(path.startsWith(`/api/v${ALGORITHM_VERSION}/`)).toBe(true);
      expect(existsSync(fileURLToPath(new URL(`../app${path}/route.ts`, import.meta.url)))).toBe(true);
    }
  });

  it("names no host and no contact", () => {
    expect(openapiDocument.servers.map((server) => server.url)).toEqual(["/"]);
    expect(openapiDocument.info).not.toHaveProperty("contact");
    expect(JSON.stringify(openapiDocument)).not.toMatch(/@|https?:\/\//);
  });
});

describe("the document and the handler", () => {
  // Every request here is built from the document and sent to the real
  // handler. A parameter, a limit or a default changed on one side only fails.
  it("agree about the parameters", async () => {
    const parameters = operation.parameters;
    expect(parameters.map((parameter) => parameter.name).sort()).toEqual([...AVATAR_PARAMETERS].sort());

    // The smallest request the document allows: each required parameter, at its example.
    const base: Query = {};
    for (const parameter of parameters) {
      expect(parameter.in).toBe("query");
      if (parameter.required) base[parameter.name] = String(parameter.example);
    }
    expect(get(base).status).toBe(200);

    for (const parameter of parameters) {
      const { inside, outside } = edges(parameter.schema);
      for (const value of inside) expect(get({ ...base, [parameter.name]: value }).status).toBe(200);
      for (const value of outside) {
        const response = get({ ...base, [parameter.name]: value });
        expect(response.status).toBe(400);
        expect((await response.json()).parameter).toBe(parameter.name);
      }

      const { [parameter.name]: _, ...without } = base;
      if (parameter.required) {
        expect(get(without).status).toBe(400);
      } else {
        // Leaving an optional parameter out is the same as sending its default.
        const byDefault = await get(without).text();
        expect(byDefault).toBe(await get({ ...without, [parameter.name]: String(parameter.schema.default) }).text());
      }
    }

    // The document lists every parameter, so the handler must refuse any other.
    expect(get({ ...base, other: "1" }).status).toBe(400);
  });

  it("agree about the responses", async () => {
    const good = get({ seed: "ada" });
    const documentedGood = operation.responses[200];
    expect(Object.keys(documentedGood.content)).toEqual([good.headers.get("Content-Type")?.split(";")[0]]);
    expect(good.headers.get("Cache-Control")).toBe(documentedGood.headers["Cache-Control"].schema.const);

    const bad = get({ seed: "ada", size: "0" });
    const documentedBad = operation.responses[400];
    expect(Object.keys(documentedBad.content)).toEqual([bad.headers.get("Content-Type")]);
    expect(await bad.json()).toEqual(documentedBad.content["application/problem+json"].example);
    expect(Object.keys(operation.responses)).toEqual([String(good.status), String(bad.status)]);
  });
});
