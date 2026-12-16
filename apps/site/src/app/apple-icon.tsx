import { ImageResponse } from "next/og";
import { logoDataUri } from "@/lib/logo";

export const size = { width: 180, height: 180 };
export const contentType = "image/png";

/** The home screen icon. It fills the square: the phone rounds the corners itself and paints any gap black. */
export default function AppleIcon() {
  return new ImageResponse(<img src={logoDataUri()} width={size.width} height={size.height} alt="" />, size);
}
