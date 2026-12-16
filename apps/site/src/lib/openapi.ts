import { CACHE_FOREVER, PROBLEMS, SEED_MAX_LENGTH, SIZE } from "./avatar";

/**
 * The OpenAPI description of the avatar endpoint, served at /openapi.json.
 *
 * The limits come from the handler's own constants, and a test sends requests
 * built from this document to the handler, so the two cannot drift apart.
 */
export const openapiDocument = {
  openapi: "3.2.1",
  info: {
    title: "Graditar avatar API",
    summary: "A gradient avatar for a seed, as an SVG image.",
    description: [
      "Graditar turns a seed, such as a user id or a name, into a gradient avatar. The library draws it with no network request, and that is the best way to use it. This API serves the same picture as an SVG image for the places where the library cannot run: a Markdown file, a server written in another language, a no-code tool.",
      "The image for a URL does not change. The `v1` in the path is the library's algorithm version, and a new algorithm would be served from a new path. Responses can be cached for a year.",
      "The seed is part of the URL, so it is seen by every server and cache the request passes through. Prefer an opaque id, or a hash of an email address, to the address itself.",
      "No key is needed. A query parameter that is not described here is refused with a 400.",
    ].join("\n\n"),
    version: "1.0.0",
  },
  // No host is named. A relative URL is resolved against the place this
  // document was fetched from, so it is right on any host that serves the site.
  servers: [{ url: "/", description: "The site that served this document." }],
  paths: {
    "/api/v1/avatar.svg": {
      get: {
        operationId: "getAvatar",
        summary: "The avatar for a seed",
        description:
          "Returns the SVG that the library's `graditarSvg(seed, { size })` returns. The image is square and scales to any size without loss. It works as the `src` of an `img` element.",
        parameters: [
          {
            name: "seed",
            in: "query",
            required: true,
            description:
              "What the avatar is drawn from. The same seed always gives the same avatar. It is case-sensitive and is not trimmed or normalised. Percent-encode it as a query value.",
            schema: { type: "string", minLength: 1, maxLength: SEED_MAX_LENGTH },
            example: "ada",
          },
          {
            name: "size",
            in: "query",
            required: false,
            description:
              "The width and height written on the image, in pixels. It sets the size the image takes where nothing else does, such as in Markdown. CSS can still size the image freely. Write it in plain digits with no leading zero.",
            schema: { type: "integer", minimum: SIZE.min, maximum: SIZE.max, default: SIZE.default },
            example: 96,
          },
        ],
        responses: {
          "200": {
            description: "The avatar.",
            headers: {
              "Cache-Control": {
                description: "The image for a URL never changes, so it can be kept for a year without checking again.",
                schema: { type: "string", const: CACHE_FOREVER },
              },
            },
            content: {
              "image/svg+xml": { schema: { type: "string", description: "A standalone SVG document." } },
            },
          },
          "400": {
            description:
              "A parameter is missing, out of range, given twice or not one this endpoint takes. No image is drawn.",
            content: {
              "application/problem+json": {
                schema: { $ref: "#/components/schemas/Problem" },
                example: { title: "Bad Request", status: 400, detail: PROBLEMS.size, parameter: "size" },
              },
            },
          },
        },
      },
    },
  },
  components: {
    schemas: {
      Problem: {
        type: "object",
        description: "Problem details, in the format of RFC 9457.",
        required: ["title", "status", "detail"],
        properties: {
          title: { type: "string", const: "Bad Request" },
          status: { type: "integer", const: 400 },
          detail: { type: "string", description: "What to fix, in one sentence. It never repeats the request." },
          parameter: {
            type: "string",
            enum: ["seed", "size"],
            description: "The parameter at fault. Left out when the fault is an unknown parameter.",
          },
        },
      },
    },
  },
} as const;
