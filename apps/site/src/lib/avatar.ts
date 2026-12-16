import { graditarSvg } from "graditar";

/**
 * The avatar endpoint: the library's SVG for a seed, over HTTP, for places
 * where the library cannot run.
 *
 * It keeps no state. Every input is checked against the limits below before
 * anything is drawn, and nothing from the request is ever written into a
 * response: the seed is only hashed, and the size is a checked whole number.
 */

/** Longest seed, in characters. Long enough for an email address or a UUID. */
export const SEED_MAX_LENGTH = 256;

/** The width and height written on the image, in pixels. */
export const SIZE = { min: 16, max: 1024, default: 64 } as const;

/** Every query parameter the endpoint takes. Anything else is refused. */
export const AVATAR_PARAMETERS = ["seed", "size"] as const;

type AvatarParameter = (typeof AVATAR_PARAMETERS)[number];

const isParameter = (name: string): name is AvatarParameter => (AVATAR_PARAMETERS as readonly string[]).includes(name);

/** Sent with every response, good or bad. */
const HEADERS = {
  // The image is served from the site's own origin and holds no script. If one
  // ever got in, this stops it: nothing may load or run, and a browser that
  // opens the image as a page gives it an origin of its own.
  "Content-Security-Policy": "default-src 'none'; sandbox",
  "X-Content-Type-Options": "nosniff",
  // Any site may embed or fetch an avatar. No cookie or credential is involved.
  "Access-Control-Allow-Origin": "*",
  "Cross-Origin-Resource-Policy": "cross-origin",
  // A seed can be an email or a user id, so avatar URLs stay out of search results.
  "X-Robots-Tag": "noindex",
};

/**
 * A URL names its picture for good: the path carries the algorithm version,
 * and the library's golden test locks the output within that version. So a
 * browser or a CDN may keep a response for a year without asking again.
 * s-maxage repeats max-age for CDNs that only cache when it is present.
 */
export const CACHE_FOREVER = "public, max-age=31536000, s-maxage=31536000, immutable";

/** Bad requests are cached briefly, so a parameter added later is not refused for long. */
const CACHE_BRIEFLY = "public, max-age=3600";

/** A 400 in the RFC 9457 format. The text is fixed: it never repeats the request. */
function refuse(detail: string, parameter?: AvatarParameter): Response {
  const body = { title: "Bad Request", status: 400, detail, ...(parameter && { parameter }) };
  return new Response(JSON.stringify(body), {
    status: 400,
    headers: { ...HEADERS, "Content-Type": "application/problem+json", "Cache-Control": CACHE_BRIEFLY },
  });
}

export const PROBLEMS = {
  unknown: `Unknown query parameter. This endpoint takes ${AVATAR_PARAMETERS.join(" and ")}.`,
  repeated: (name: AvatarParameter) => `${name} must be given only once.`,
  seedMissing: `seed is required, and must be 1 to ${SEED_MAX_LENGTH} characters.`,
  seedTooLong: `seed must be at most ${SEED_MAX_LENGTH} characters.`,
  size: `size must be a whole number from ${SIZE.min} to ${SIZE.max}, in plain digits.`,
} as const;

/** Answers a request for an avatar, given its query string. */
export function avatarResponse(query: URLSearchParams): Response {
  const seen = new Set<string>();
  for (const name of query.keys()) {
    // Unknown names are refused, not ignored: a typo should not pass silently,
    // and a URL that works today must not change meaning if the name is used later.
    if (!isParameter(name)) return refuse(PROBLEMS.unknown);
    if (seen.has(name)) return refuse(PROBLEMS.repeated(name), name);
    seen.add(name);
  }

  const seed = query.get("seed");
  if (!seed) return refuse(PROBLEMS.seedMissing, "seed");
  // Counted in characters, as the OpenAPI document states the limit, not in UTF-16 units.
  if ([...seed].length > SEED_MAX_LENGTH) return refuse(PROBLEMS.seedTooLong, "seed");

  let size: number = SIZE.default;
  const sizeText = query.get("size");
  if (sizeText !== null) {
    // Digits only: no sign, decimal point, exponent, space or leading zero, so
    // each size has one spelling and nothing but a number reaches the markup.
    if (!/^[1-9][0-9]{0,5}$/.test(sizeText)) return refuse(PROBLEMS.size, "size");
    size = Number(sizeText);
    if (size < SIZE.min || size > SIZE.max) return refuse(PROBLEMS.size, "size");
  }

  return new Response(graditarSvg(seed, { size }), {
    headers: { ...HEADERS, "Content-Type": "image/svg+xml; charset=utf-8", "Cache-Control": CACHE_FOREVER },
  });
}
