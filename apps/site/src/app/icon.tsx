import { ImageResponse } from "next/og";
import { logoDataUri, logoSvg } from "@/lib/logo";

const PNG_SIZE = 96;

/** The browser tab icon: the logo's dot. An SVG for browsers that take one, and a PNG for those that do not. */
export function generateImageMetadata() {
  return [
    { id: "svg", contentType: "image/svg+xml" },
    { id: "png", contentType: "image/png", size: { width: PNG_SIZE, height: PNG_SIZE } },
  ];
}

export default async function Icon({ id }: { id: Promise<string | number> }) {
  if ((await id) === "svg") {
    return new Response(logoSvg(), { headers: { "Content-Type": "image/svg+xml" } });
  }
  return new ImageResponse(
    <img src={logoDataUri()} width={PNG_SIZE} height={PNG_SIZE} style={{ borderRadius: "50%" }} alt="" />,
    { width: PNG_SIZE, height: PNG_SIZE },
  );
}
