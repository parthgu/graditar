"use client";

import { graditar } from "graditar";
import Link from "next/link";
import { useEffect, useRef } from "react";

/** The logo's seed. The full-screen gradient is that same avatar, drawn as large as the window. */
const SEED = "graditar";

/** Share of a viewport height, at the very end of the page, over which the gradient closes into the word. */
const CLOSE_SPAN = 0.22;
/** Part of the close after which the letters are sharp and the word is only settling to its height. */
const SHARP_AT = 0.75;
/** Part of the close by which the cut-off has risen to its resting value. */
const CUT_BY = 0.4;

/**
 * When the gradient rises, as shares of a viewport height scrolled since the finale reached the bottom edge. It
 * holds back at first so the chat above has the window to itself a little longer, then takes OPEN_SPAN to fill it.
 */
const OPEN_FROM = 0.16;
const OPEN_SPAN = 0.6;
/** Points along the edge of the rising shape. Enough that the curve shows no corners. */
const EDGE_STEPS = 56;
/** Pixels across the canvas the rising shape is drawn on. */
const CURTAIN_WIDTH = 512;
/** How far the mask reaches past the window on each side, in px. The stylesheet uses the same figure. */
const MARGIN = 96;

/** How much of the gradient's brightness the halo carries at an edge, and how much white the rim adds there. */
const HALO = 0.75;
const RIM = 0.34;

/** The footer's page links. The second group's pages are not written yet. */
const SITE_LINKS = [
  { href: "/editor", label: "Editor" },
  { href: "/docs", label: "Docs" },
];
const ABOUT_LINKS = [
  { href: "/about", label: "About" },
  { href: "/contact", label: "Contact" },
  { href: "/privacy", label: "Privacy" },
];
const DEVELOPER_LINKS = [
  { href: "https://github.com/parthgu/graditar", label: "GitHub" },
  { href: "https://www.npmjs.com/package/graditar", label: "npm" },
  { href: "/llms.txt", label: "llms.txt" },
  { href: "/openapi.json", label: "OpenAPI" },
];
/** Footer links take the finale's ink colour and only change in strength, so they follow it through the scroll. */
const FOOTER_LINK = "opacity-70 transition-opacity hover:opacity-100";

const clamp01 = (v: number): number => Math.min(1, Math.max(0, v));

/**
 * The end of the home page. A gradient rises from the bottom edge and fills the window, then closes into the
 * wordmark as the footer arrives.
 *
 * The gradient never moves. Over it lies a sheet in the page colour, and a black and white mask decides where the
 * sheet has holes: white shows the gradient, black is page. A black shape with a bell cut out of its lower edge
 * opens it, and the white word closes it. An SVG filter turns the mask into the sheet, and adds the glow along
 * every edge.
 *
 * The close is a change of shape, not a fade. The word starts far taller than the window and badly out of focus,
 * and that blur is pushed through a brightness cut-off: anything above it shows the gradient, anything below it
 * is page. With a low cut-off the smear covers the window. As the blur clears and the cut-off rises, the page
 * colour opens in the widest gaps first and spreads until only the letters are left.
 */
export function HomeFinale() {
  const sectionRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const gooRef = useRef<HTMLDivElement>(null);
  const floodRef = useRef<HTMLDivElement>(null);
  const curtainRef = useRef<HTMLCanvasElement>(null);
  const smearRef = useRef<HTMLDivElement>(null);
  const wordRef = useRef<HTMLDivElement>(null);
  const spreadRef = useRef<SVGFEGaussianBlurElement>(null);
  const nearRef = useRef<SVGFEGaussianBlurElement>(null);
  const haloRef = useRef<SVGFEColorMatrixElement>(null);
  const rimRef = useRef<SVGFEColorMatrixElement>(null);

  useEffect(() => {
    const section = sectionRef.current;
    const stage = stageRef.current;
    const goo = gooRef.current;
    const flood = floodRef.current;
    const curtain = curtainRef.current;
    const smear = smearRef.current;
    const word = wordRef.current;
    const spread = spreadRef.current;
    const nearBlur = nearRef.current;
    const halo = haloRef.current;
    const rim = rimRef.current;
    if (!section || !stage || !goo || !flood || !curtain || !smear || !word || !spread || !nearBlur || !halo || !rim) return;
    const pen = curtain.getContext("2d");
    if (!pen) return;

    const still = window.matchMedia("(prefers-reduced-motion: reduce)");
    let frame = 0;
    let wordSize = 0;
    let lastVeil = -1;
    let lastBar = "";
    let lastGlow = -1;
    const root = document.documentElement;

    /**
     * Sizes and places the word so its ink, not its text box, spans the window with an equal gap on each side.
     * The box is wider than the ink on the left (the G's side bearing) and narrower on the right (the tracking
     * pulls the box in past the last letter), so centring the box leaves the word visibly off to the right.
     */
    const fit = () => {
      const width = root.clientWidth;
      const gutter = Math.min(24, Math.max(12, width * 0.015));
      const style = getComputedStyle(word);
      const current = parseFloat(style.fontSize);
      const label = word.firstElementChild as HTMLElement;
      const text = label.textContent ?? "";

      // Everything below is in ems. Bearings come from a canvas, the only place a page can read them.
      const box = label.getBoundingClientRect().width / current;
      const tracking = (parseFloat(style.letterSpacing) || 0) / current;
      let leftBearing = 0;
      let rightBearing = 0;
      const ruler = document.createElement("canvas").getContext("2d");
      if (ruler && text) {
        ruler.font = `${style.fontWeight} 100px ${style.fontFamily}`;
        const first = ruler.measureText(text[0] as string);
        const last = ruler.measureText(text[text.length - 1] as string);
        leftBearing = -first.actualBoundingBoxLeft / 100;
        rightBearing = (last.width - last.actualBoundingBoxRight) / 100;
      }
      const inkLeft = leftBearing;
      const inkRight = box - tracking - rightBearing;

      wordSize = (width - 2 * gutter) / (inkRight - inkLeft);
      section.style.setProperty("--finale-word", `${wordSize}px`);
      label.style.transform = `translateX(${(box / 2 - (inkLeft + inkRight) / 2).toFixed(4)}em)`;

      // How far the halo reaches. Capped so it stays inside the margin the sheet keeps beyond the window. The
      // rim is a much narrower band.
      // The opening shape is drawn small and stretched over the sheet. Its edge is soft either way, and a
      // drawing this size costs nothing to redo every frame.
      curtain.width = CURTAIN_WIDTH;
      curtain.height = Math.round((CURTAIN_WIDTH * (window.innerHeight + 2 * MARGIN)) / (width + 2 * MARGIN));

      const reach = Math.min(28, Math.max(10, width * 0.014));
      spread.setAttribute("stdDeviation", reach.toFixed(1));
      nearBlur.setAttribute("stdDeviation", (reach * 0.4).toFixed(1));
    };

    const update = () => {
      frame = 0;
      const vh = window.innerHeight;
      const vw = document.documentElement.clientWidth;
      const rect = section.getBoundingClientRect();
      const near = rect.top < vh;
      // Everything inside the stage shows with "inherit", never "visible": a visible child of a hidden parent
      // still paints, and a disc left painting behind the page shifts its colour.
      stage.style.visibility = near ? "visible" : "hidden";
      if (!near) {
        if (lastBar) clearBar();
        lastBar = "";
        return;
      }

      // open: 0 as the section reaches the bottom edge, 1 once it fills the window.
      // close: 0 until the last stretch of the page, 1 at the very bottom.
      const open = clamp01((vh - rect.top) / vh);
      const close = clamp01(1 - (rect.bottom - vh) / (CLOSE_SPAN * vh));
      let veil: number;
      // The glow is at full strength while shapes are moving and gone by the time the word is at rest.
      let glow = 0;
      // How far the opening has come: below 0 nothing shows yet, 1 is the whole window.
      let rise = 1;

      if (still.matches) {
        // Nothing slides, stretches or blurs: the gradient fades in, then cross-fades to the finished word.
        veil = close;
        stage.style.opacity = String(clamp01((open - 0.4) / 0.6));
        curtain.style.visibility = "hidden";
        word.style.visibility = close > 0 ? "inherit" : "hidden";
        word.style.transform = smear.style.filter = "none";
        goo.style.removeProperty("--goo");
        flood.style.opacity = String(1 - close);
      } else {
        // By a quarter of the way in, more of the window is page than gradient.
        veil = clamp01((close - 0.2) / 0.14);
        glow = clamp01((1 - close) / 0.4);
        stage.style.opacity = "";

        // Opening: the page covers everything above a level line, except for a bell-shaped dip in the middle
        // of it. The line climbs steadily while the bell grows taller and a little wider, so the gradient shows
        // first as a low hill on the bottom edge, then a peak that reaches the top, then a column, and last
        // everything but the top corners. Every part of the edge only ever moves up.
        rise = -0.1 + 1.1 * clamp01((open - OPEN_FROM) / OPEN_SPAN);
        pen.clearRect(0, 0, curtain.width, curtain.height);
        if (rise < 1) {
          const level = 1.25 * (1 - rise);
          const height = 0.25 + 4.4 * rise * rise;
          // The bell's width is a share of the window's width, so on a tall window it is widened, or it would
          // be a spike.
          const width = (0.11 + 0.05 * rise) * Math.sqrt(Math.max(1, (vh / vw) * (16 / 9)));
          // The curve is worked out in window coordinates, 0 to 1 each way, then placed on the canvas, which
          // covers the sheet's margin as well.
          const sx = curtain.width / (vw + 2 * MARGIN);
          const sy = curtain.height / (vh + 2 * MARGIN);
          pen.beginPath();
          pen.moveTo(0, 0);
          for (let i = 0; i <= EDGE_STEPS; i++) {
            const x = -0.2 + (1.4 * i) / EDGE_STEPS;
            const y = level - height * Math.exp(-((x - 0.5) ** 2) / (2 * width * width));
            pen.lineTo((MARGIN + x * vw) * sx, (MARGIN + y * vh) * sy);
          }
          pen.lineTo(curtain.width, 0);
          pen.closePath();
          pen.fill();
          curtain.style.visibility = "inherit";
        } else {
          curtain.style.visibility = "hidden";
        }

        // Until the close starts the flood shows the whole gradient. The smeared word then takes over from it,
        // and at that moment it covers the window too, so nothing jumps.
        flood.style.opacity = close > 0 ? "0" : "1";
        if (close > 0) {
          // The capitals start about one and a half windows tall, so their tops come into view early on.
          const tallest = (1.48 * vh) / (0.583 * wordSize);
          const stretch = 1 + Math.max(0, tallest - 1) * (1 - close) ** 1.88;
          const soft = 1 - clamp01(close / SHARP_AT);
          const blur = Math.min(60, vw * 0.033) * soft ** 3;
          // The cut-off as a share of full brightness. Brightness scales the smear so the cut-off lands on mid
          // grey, and contrast then pulls the two sides apart; a low contrast keeps the edges soft.
          const cut = Math.max(0.012, 0.5 * clamp01(close / CUT_BY) ** 1.15);
          const contrast = 1 + 0.5 * Math.sqrt(soft);
          word.style.visibility = "inherit";
          word.style.transform = stretch > 1.001 ? `scaleY(${stretch})` : "none";
          // The blur goes on after the stretch, so it is as wide as it is tall.
          smear.style.filter = blur > 0.1 ? `blur(${blur}px)` : "none";
          if (soft > 0) goo.style.setProperty("--goo", `brightness(${0.5 / cut}) contrast(${contrast})`);
          else goo.style.removeProperty("--goo");
        } else {
          word.style.visibility = "hidden";
        }
      }

      if (glow !== lastGlow) {
        lastGlow = glow;
        const h = (HALO * glow).toFixed(3);
        const r = (2 * RIM * glow).toFixed(3);
        halo.setAttribute("values", `${h} 0 0 0 0  0 ${h} 0 0 0  0 0 ${h} 0 0  0 0 0 1 0`);
        rim.setAttribute("values", `0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  -${r} 0 0 0 ${r}`);
      }

      // The section's text is dark while the gradient is behind it and takes the page's text colour as the veil
      // returns.
      if (veil !== lastVeil) {
        lastVeil = veil;
        section.style.setProperty("--finale-veil", veil.toFixed(3));
      }

      // The site bar does the same, in three parts, because the gradient reaches the middle of the bar long
      // before its corners: the bar's fade lifts just before the peak arrives, then the links go dark, and
      // last the logo.
      const lit = 1 - veil;
      const bar = [
        still.matches ? clamp01((open - 0.4) / 0.2) : clamp01((rise - 0.2) / 0.12),
        still.matches ? clamp01((open - 0.6) / 0.2) : clamp01((rise - 0.36) / 0.06),
        still.matches ? clamp01((open - 0.6) / 0.2) : clamp01((rise - 0.9) / 0.07),
      ]
        .map((v) => (v * lit).toFixed(3))
        .join(" ");
      if (bar !== lastBar) {
        lastBar = bar;
        const [fade, links, logo] = bar.split(" ") as [string, string, string];
        root.style.setProperty("--bar-fade-off", fade);
        root.style.setProperty("--bar-links-dark", links);
        root.style.setProperty("--bar-logo-dark", logo);
      }
    };

    const clearBar = () => {
      for (const name of ["--bar-fade-off", "--bar-links-dark", "--bar-logo-dark"]) root.style.removeProperty(name);
    };

    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    const refit = () => {
      fit();
      schedule();
    };

    refit();
    document.fonts.ready.then(refit);
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", refit);
    still.addEventListener("change", schedule);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", refit);
      still.removeEventListener("change", schedule);
      clearBar();
    };
  }, []);

  return (
    <section ref={sectionRef} className="finale">
      <div ref={stageRef} aria-hidden="true" className="finale-stage pointer-events-none invisible fixed inset-0 z-0 overflow-hidden">
        <div className="absolute inset-0" style={graditar(SEED)} />

        {/*
          The mask becomes the sheet in three steps. The halo is a dimmed, widely blurred copy of the mask, kept
          wherever it is brighter than the mask itself, so a faint ring of gradient reaches past every edge. The
          sheet is the page colour, opaque where the result is black. The rim is a little white laid just inside
          each edge, where the mask is white but a tighter blur of it is not yet.
        */}
        <svg aria-hidden="true" className="absolute size-0">
          <filter id="finale-sheet" x="0" y="0" width="100%" height="100%" colorInterpolationFilters="sRGB">
            <feGaussianBlur ref={spreadRef} in="SourceGraphic" stdDeviation="24" result="spread" />
            <feColorMatrix ref={haloRef} in="spread" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0" result="halo" />
            <feBlend in="SourceGraphic" in2="halo" mode="lighten" result="shown" />
            <feColorMatrix in="shown" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  -1 0 0 0 1" result="hidden" />
            <feFlood style={{ floodColor: "var(--background)" }} result="page" />
            <feComposite in="page" in2="hidden" operator="in" result="sheet" />

            <feGaussianBlur ref={nearRef} in="SourceGraphic" stdDeviation="9" result="near" />
            <feColorMatrix ref={rimRef} in="near" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 0 0" result="nearEdge" />
            <feColorMatrix in="SourceGraphic" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  1 0 0 0 0" result="inside" />
            <feComposite in="nearEdge" in2="inside" operator="in" result="rimShape" />
            <feFlood floodColor="#fff" result="white" />
            <feComposite in="white" in2="rimShape" operator="in" result="rim" />
            <feComposite in="sheet" in2="rim" operator="arithmetic" k1="0" k2="1" k3="1" k4="0" />
          </filter>
        </svg>

        {/* The mask. It reaches past the window on every side so the glow has no false edge at the border. */}
        <div className="finale-sheet">
          <div ref={gooRef} className="finale-goo absolute inset-0 bg-black">
            <div ref={smearRef} className="finale-window will-change-[filter]">
              <div
                ref={wordRef}
                className="finale-word invisible absolute inset-x-0 flex justify-center leading-none font-semibold tracking-[-0.045em] whitespace-nowrap text-white will-change-transform"
              >
                <span>Graditar</span>
              </div>
            </div>
          </div>
          <div ref={floodRef} className="absolute inset-0 bg-white">
            <canvas ref={curtainRef} className="finale-curtain absolute inset-0 size-full" />
          </div>
        </div>
      </div>

      <div className="finale-ink relative z-[1]">
        <div className="flex h-[130vh] items-end justify-center px-5 pb-[30vh]">
          <div className="flex max-w-2xl flex-col items-center gap-5 text-center">
            <h2 className="text-4xl leading-[1.05] font-medium tracking-tight text-balance sm:text-6xl">
              This whole screen is one avatar
            </h2>
            <p className="max-w-md text-balance opacity-75">
              It is the dot from the top left corner, drawn as large as your window. Same seed, same CSS, no image.
            </p>
          </div>
        </div>

        <div className="flex min-h-svh flex-col">
          <div className="flex flex-1 flex-col items-center justify-center gap-6 px-5 pt-24 pb-12 text-center">
            <h2 className="max-w-lg text-3xl leading-[1.1] font-medium tracking-tight text-balance sm:text-4xl">
              Shape the gradients to fit your product
            </h2>
            <div className="flex flex-wrap items-center justify-center gap-3 text-sm">
              <Link href="/editor" className="finale-button flex h-10 items-center rounded-full px-5 font-medium">
                Open the editor
              </Link>
              <Link href="/docs" className="flex h-10 items-center rounded-full px-4 underline underline-offset-4">
                Read the docs
              </Link>
            </div>
          </div>

          <footer className="mx-auto grid w-full max-w-5xl grid-cols-3 gap-x-6 gap-y-10 px-5 pb-4 text-sm sm:grid-cols-[2fr_1fr_1fr_1fr_1fr] sm:gap-x-8">
            <div className="col-span-3 flex flex-col gap-3 sm:col-span-1">
              <Link href="/" className="flex items-center gap-2 font-medium">
                <span className="size-5 rounded-full" style={graditar(SEED)} />
                graditar
              </Link>
              <p className="max-w-xs opacity-70">MIT licensed. Every avatar on this page is plain CSS.</p>
            </div>
            <nav aria-label="Site" className="flex flex-col items-start gap-2">
              {SITE_LINKS.map((link) => (
                <Link key={link.href} href={link.href} className={FOOTER_LINK}>
                  {link.label}
                </Link>
              ))}
            </nav>
            <nav aria-label="About" className="flex flex-col items-start gap-2">
              {ABOUT_LINKS.map((link) => (
                <Link key={link.href} href={link.href} className={FOOTER_LINK}>
                  {link.label}
                </Link>
              ))}
            </nav>
            {/*
              Plain anchors: these leave the site or point at files, and Link is for pages. One column on a phone.
              From sm up the four sit as two columns of two on the footer's own tracks, so no column is taller than
              three links and the footer stays about as tall as it was.
            */}
            <nav
              aria-label="Developers"
              className="flex flex-col items-start gap-2 sm:col-span-2 sm:grid sm:grid-flow-col sm:grid-cols-subgrid sm:grid-rows-[auto_auto] sm:content-start sm:justify-items-start sm:gap-x-8"
            >
              {DEVELOPER_LINKS.map((link) => (
                <a
                  key={link.href}
                  href={link.href}
                  className={FOOTER_LINK}
                  {...(link.href.startsWith("/") ? {} : { target: "_blank", rel: "noreferrer" })}
                >
                  {link.label}
                </a>
              ))}
            </nav>
          </footer>

          {/* Room for the part of the word that shows above the bottom edge. */}
          <div className="finale-reserve" />
        </div>
      </div>
    </section>
  );
}
