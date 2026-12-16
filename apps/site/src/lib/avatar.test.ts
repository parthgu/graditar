import { graditarSvg } from "graditar";
import { describe, expect, it } from "vitest";
import { GET } from "../app/api/v1/avatar.svg/route";
import { SEED_MAX_LENGTH, SIZE } from "./avatar";

/** Calls the route as a browser would, with each value percent-encoded. */
function get(...pairs: [name: string, value: string][]): Response {
  const query = pairs.map(([name, value]) => `${encodeURIComponent(name)}=${encodeURIComponent(value)}`).join("&");
  return GET(new Request(`http://localhost/api/v1/avatar.svg${query && "?"}${query}`));
}

// Seeds a careless or hostile caller might send. None may reach the response.
const HOSTILE = [
  `"><script>alert(1)</script>`,
  `</svg><svg onload=alert(1)>`,
  `' onload='alert(1)`,
  `javascript:alert(1)`,
  `&lt;script&gt;`,
  `]]><script>alert(1)</script>`,
  `\u0000\u0008￾`,
  `\r\nSet-Cookie: a=b`,
];

describe("a good request", () => {
  it("returns the library's svg for the seed, at the default size", async () => {
    const response = get(["seed", "ada"]);
    expect(response.status).toBe(200);
    expect(response.headers.get("Content-Type")).toBe("image/svg+xml; charset=utf-8");
    expect(await response.text()).toBe(graditarSvg("ada", { size: SIZE.default }));
  });

  it("writes the size that was asked for", async () => {
    for (const size of [SIZE.min, 96, SIZE.max]) {
      const response = get(["seed", "ada"], ["size", String(size)]);
      expect(response.status).toBe(200);
      expect(await response.text()).toBe(graditarSvg("ada", { size }));
    }
  });

  it("takes any seed the library takes, exactly as sent", async () => {
    const seeds = ["ada@example.com", "7f3c9a1e-22b4-4c0d-9a51-0e6f1c2d3b4a", "Ada Lovelace", " ada ", "a+b/c?d#e&f=g%h", "🦊", "42", ...HOSTILE];
    for (const seed of seeds) {
      const response = get(["seed", seed]);
      expect(response.status).toBe(200);
      expect(await response.text()).toBe(graditarSvg(seed, { size: SIZE.default }));
    }
  });

  it("reads a plus sign in the query as a space", async () => {
    const response = GET(new Request("http://localhost/api/v1/avatar.svg?seed=Ada+Lovelace"));
    expect(await response.text()).toBe(graditarSvg("Ada Lovelace", { size: SIZE.default }));
  });

  it("counts the seed limit in characters, not UTF-16 units", () => {
    expect(get(["seed", "🦊".repeat(SEED_MAX_LENGTH)]).status).toBe(200);
    expect(get(["seed", "🦊".repeat(SEED_MAX_LENGTH + 1)]).status).toBe(400);
  });

  it("never writes the seed into the image", async () => {
    for (const seed of HOSTILE) {
      const svg = await get(["seed", seed]).text();
      expect(svg).not.toContain(seed);
      // Only the markup the library draws: no script, handler, link or foreign content.
      expect(svg).toMatch(/^<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg" [^<]*>(<(defs|\/defs|radialGradient|\/radialGradient|stop|rect|ellipse) ?[^<]*>)+<\/svg>$/);
      expect(svg).not.toMatch(/script|href|\bon[a-z]+=|<!|<\?|&/i);
    }
  });

  it("can be cached for good, embedded anywhere and cannot run script", () => {
    const { headers } = get(["seed", "ada"]);
    expect(headers.get("Cache-Control")).toBe("public, max-age=31536000, s-maxage=31536000, immutable");
    expect(headers.get("Content-Security-Policy")).toBe("default-src 'none'; sandbox");
    expect(headers.get("X-Content-Type-Options")).toBe("nosniff");
    expect(headers.get("Access-Control-Allow-Origin")).toBe("*");
    expect(headers.get("Cross-Origin-Resource-Policy")).toBe("cross-origin");
    expect(headers.get("X-Robots-Tag")).toBe("noindex");
  });
});

describe("a bad request", () => {
  async function refused(response: Response, parameter?: string) {
    expect(response.status).toBe(400);
    expect(response.headers.get("Content-Type")).toBe("application/problem+json");
    expect(response.headers.get("Cache-Control")).toBe("public, max-age=3600");
    expect(response.headers.get("Content-Security-Policy")).toBe("default-src 'none'; sandbox");
    expect(response.headers.get("X-Content-Type-Options")).toBe("nosniff");
    const body = await response.json();
    expect(body).toEqual({ title: "Bad Request", status: 400, detail: expect.any(String), ...(parameter && { parameter }) });
    return body.detail as string;
  }

  it("needs a seed", async () => {
    await refused(get(), "seed");
    await refused(get(["size", "64"]), "seed");
    await refused(get(["seed", ""]), "seed");
  });

  it("refuses a seed that is too long", async () => {
    expect(get(["seed", "a".repeat(SEED_MAX_LENGTH)]).status).toBe(200);
    await refused(get(["seed", "a".repeat(SEED_MAX_LENGTH + 1)]), "seed");
    await refused(get(["seed", "a".repeat(100_000)]), "seed");
  });

  it("refuses a size that is out of range or not plain digits", async () => {
    const sizes = [
      String(SIZE.min - 1),
      String(SIZE.max + 1),
      "0",
      "-64",
      "+64",
      "64.0",
      "64.5",
      "6e1",
      "0x40",
      "064",
      " 64",
      "64 ",
      "64px",
      "",
      "abc",
      "NaN",
      "Infinity",
      "１２８",
      "99999999999999999999",
      `64" onload="alert(1)`,
    ];
    for (const size of sizes) await refused(get(["seed", "ada"], ["size", size]), "size");
  });

  it("refuses a parameter given twice", async () => {
    await refused(get(["seed", "ada"], ["seed", "grace"]), "seed");
    await refused(get(["seed", "ada"], ["size", "64"], ["size", "64"]), "size");
  });

  it("refuses a parameter it does not know", async () => {
    for (const name of ["title", "hue", "Seed", "seed[]", "utm_source", "<script>alert(1)</script>"]) {
      await refused(get(["seed", "ada"], [name, "1"]));
    }
  });

  it("never repeats the request in the answer", async () => {
    for (const text of HOSTILE) {
      for (const response of [get(["seed", "ada"], ["size", text]), get(["seed", "ada"], [text, "1"]), get(["seed", "ada"], ["title", text])]) {
        expect(await response.text()).not.toContain(text);
      }
    }
  });
});
