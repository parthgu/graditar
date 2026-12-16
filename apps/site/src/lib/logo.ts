import { graditarDataUri, graditarSvg } from "graditar";

/** The seed of the dot beside the site's name. The site's icons are that same avatar. */
export const LOGO_SEED = "graditar";

/** The logo as an image source, for the icons that are drawn as PNG. */
export const logoDataUri = (): string => graditarDataUri(LOGO_SEED);

/** The logo as a standalone SVG, cut to a circle like the dot in the site bar. */
export function logoSvg(): string {
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">` +
    `<clipPath id="dot"><circle cx="50" cy="50" r="50"/></clipPath>` +
    `<g clip-path="url(#dot)">${graditarSvg(LOGO_SEED)}</g>` +
    `</svg>`
  );
}
