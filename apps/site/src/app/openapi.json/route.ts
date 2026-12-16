import { openapiDocument } from "../../lib/openapi";

// The document is the same for every request, so it is written once at build time.
export const dynamic = "force-static";

export function GET(): Response {
  return new Response(JSON.stringify(openapiDocument, null, 2) + "\n", {
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "X-Content-Type-Options": "nosniff",
      // API tools on other origins read this file from the browser.
      "Access-Control-Allow-Origin": "*",
    },
  });
}
