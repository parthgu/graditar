"use client";

import { graditar } from "graditar";
import Link from "next/link";
import { useEffect, useRef } from "react";
import { createFinaleSheet, type FinaleSheet, type SheetScene } from "@/lib/finaleSheet";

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
/** Height of the fade under the site bar, in px. The stylesheet and the bar use the same figure. */
const FADE_HEIGHT = 80;
/** How much of the gradient's brightness the halo carries at an edge, and how much white the rim adds there. */
const HALO = 0.75;
const RIM = 0.34;

/** The footer's links, in the three groups it shows them in. */
const SITE_LINKS = [
  { href: "/editor", label: "Editor" },
  { href: "/examples", label: "Examples" },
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
];
/** Footer links take the finale's ink colour and only change in strength, so they follow it through the scroll. */
const FOOTER_LINK = "opacity-70 transition-opacity hover:opacity-100";

const clamp01 = (v: number): number => Math.min(1, Math.max(0, v));

/**
 * The end of the home page. A gradient rises from the bottom edge and fills the window, then closes into the
 * wordmark as the footer arrives.
 *
 * The gradient never moves. Over it lies a sheet in the page colour, and a mask decides where the sheet has holes.
 * A bell-shaped edge opens it, and the word closes it. The sheet is drawn on a canvas by the graphics card; see
 * finaleSheet for how. This file decides what each scroll position shows.
 *
 * The close is a change of shape, not a fade. The word starts far taller than the window and badly out of focus,
 * and that blur is pushed through a brightness cut-off: anything above it shows the gradient, anything below it
 * is page. With a low cut-off the smear covers the window. As the blur clears and the cut-off rises, the page
 * colour opens in the widest gaps first and spreads until only the letters are left.
 */
export function HomeFinale() {
  const sectionRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const wordRef = useRef<HTMLDivElement>(null);
  const capRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const section = sectionRef.current;
    const stage = stageRef.current;
    const canvas = canvasRef.current;
    const word = wordRef.current;
    const cap = capRef.current;
    if (!section || !stage || !canvas || !word || !cap) return;

    const still = window.matchMedia("(prefers-reduced-motion: reduce)");
    const root = document.documentElement;
    // The bar's numbers go on the bar itself. Set on the page's root they would restyle every element under it.
    const bars = [...document.querySelectorAll<HTMLElement>(".site-nav, .site-nav-fade")];
    const pageFade = document.querySelector<HTMLElement>(".site-nav-fade");
    // The last thing in the block above the finale: the chat's card. It is still passing under the bar when the
    // gradient arrives behind it.
    const above = section.previousElementSibling?.lastElementChild?.lastElementChild ?? null;
    // Where the bar's logo ends, to tell whether the card is under it.
    let logoRight = 0;
    let sheet: FinaleSheet | null = createFinaleSheet(canvas);
    let frame = 0;
    let wordSize = 0;
    let wordKey = "";
    // How far the halo reaches from an edge of the sheet.
    let reach = 10;
    let page: [number, number, number] = [0, 0, 0];
    let lastVeil = -1;
    let lastBar = "";
    // The most drawn pixels to a CSS px. It comes down on a device that cannot keep up; see `pace`.
    let finest = 3;
    let lastFrame = 0;
    let slow = 0;

    /** The page colour as numbers. A canvas reads it, because the stylesheet may give it in any notation. */
    const readPage = () => {
      const pen = document.createElement("canvas").getContext("2d", { willReadFrequently: true });
      if (!pen) return;
      pen.fillStyle = getComputedStyle(root).getPropertyValue("--background").trim() || "#000";
      pen.fillRect(0, 0, 1, 1);
      const [r = 0, g = 0, b = 0] = pen.getImageData(0, 0, 1, 1).data;
      page = [r / 255, g / 255, b / 255];
    };

    /** How many times its resting height the word starts at: its capitals are about one and a half windows tall. */
    const tallest = (vh: number): number => (1.48 * vh) / (0.583 * wordSize);

    /**
     * Sizes and places the word so its ink, not its text box, spans the window with an equal gap on each side.
     * The box is wider than the ink on the left (the G's side bearing) and narrower on the right (the tracking
     * pulls the box in past the last letter), so centring the box leaves the word visibly off to the right.
     *
     * The word in the page is never shown. It is there to be measured, and the sheet gets a drawing of it.
     */
    const fit = (redraw = false) => {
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
      let ascent = 0.8;
      let descent = 0.02;
      const ruler = document.createElement("canvas").getContext("2d");
      if (ruler && text) {
        ruler.font = `${style.fontWeight} 100px ${style.fontFamily}`;
        const first = ruler.measureText(text[0] as string);
        const last = ruler.measureText(text[text.length - 1] as string);
        const whole = ruler.measureText(text);
        leftBearing = -first.actualBoundingBoxLeft / 100;
        rightBearing = (last.width - last.actualBoundingBoxRight) / 100;
        ascent = whole.actualBoundingBoxAscent / 100;
        descent = whole.actualBoundingBoxDescent / 100;
      }
      const inkLeft = leftBearing;
      const inkRight = box - tracking - rightBearing;

      wordSize = (width - 2 * gutter) / (inkRight - inkLeft);
      section.style.setProperty("--finale-word", `${wordSize}px`);
      label.style.transform = `translateX(${(box / 2 - (inkLeft + inkRight) / 2).toFixed(4)}em)`;

      logoRight = document.querySelector(".site-nav a")?.getBoundingClientRect().right ?? 0;
      // The cap's gradient has to be the stage's gradient exactly, so it is given the stage's height.
      cap.style.setProperty("--finale-tall", `${stage.clientHeight}px`);
      // The rim is a much narrower band than the halo.
      reach = Math.min(28, Math.max(10, width * 0.014));
      if (!sheet) return;
      const resized = sheet.resize(width, canvas.clientHeight, reach, finest);
      const key = `${width}|${wordSize}|${style.fontWeight}|${style.fontFamily}`;
      if (!redraw && !resized && key === wordKey) return;
      wordKey = key;

      // Where each letter and the baseline fell in the page. The drawing puts them in the same places.
      const letters = label.firstChild;
      const probe = label.lastElementChild;
      if (!letters || !probe) return;
      const range = document.createRange();
      const lefts = [...text].map((_, i) => {
        range.setStart(letters, i);
        range.setEnd(letters, i + 1);
        return range.getBoundingClientRect().left;
      });
      const baseline = probe.getBoundingClientRect().bottom - stage.getBoundingClientRect().bottom;

      // The drawing covers the ink and a few px around it. Up and down it has several rows to each row of the
      // screen, because the word is shown many times taller than this and its tops have to stay sharp.
      const above = ascent * wordSize - baseline + 4;
      const height = above + baseline + descent * wordSize + 4;
      const rows = Math.min(4, Math.max(1, Math.ceil(tallest(window.innerHeight) / 2)));
      const drawing = document.createElement("canvas");
      drawing.width = Math.min(sheet.limit, Math.round(width * sheet.ratio));
      drawing.height = Math.min(sheet.limit, Math.round(height * sheet.ratio * rows));
      const pen = drawing.getContext("2d");
      if (!pen) return;
      pen.fillStyle = "#000";
      pen.fillRect(0, 0, drawing.width, drawing.height);
      pen.setTransform(drawing.width / width, 0, 0, drawing.height / height, 0, 0);
      pen.fillStyle = "#fff";
      pen.font = `${style.fontWeight} ${wordSize}px ${style.fontFamily}`;
      pen.textBaseline = "alphabetic";
      [...text].forEach((letter, i) => pen.fillText(letter, lefts[i] ?? 0, above + baseline));
      sheet.setWord({ source: drawing, left: 0, width, above, height });
    };

    /**
     * Watches how long frames take while the finale is being scrolled. After a run of slow ones the sheet is
     * drawn with fewer pixels, which costs a little sharpness and keeps the motion smooth.
     */
    const pace = (now: number) => {
      const took = now - lastFrame;
      lastFrame = now;
      // A longer gap is a pause in the scrolling, not a slow frame.
      if (took > 100) return;
      slow = took > 24 ? slow + 1 : Math.max(0, slow - 1);
      if (slow < 12 || !sheet || sheet.ratio <= 1) return;
      slow = 0;
      finest = Math.max(1, sheet.ratio * 0.75);
      fit();
    };

    const update = (now: number) => {
      frame = 0;
      const vh = window.innerHeight;
      const vw = root.clientWidth;
      const rect = section.getBoundingClientRect();
      const near = rect.top < vh;
      // A hidden stage is not drawn at all, so the rest of the page scrolls without it.
      stage.style.visibility = cap.style.visibility = near ? "visible" : "hidden";
      if (!near) {
        if (lastBar) clearBar();
        lastBar = "";
        return;
      }

      // open: 0 as the section reaches the bottom edge, 1 once it fills the window.
      // close: 0 until the last stretch of the page, 1 at the very bottom.
      pace(now);
      const open = clamp01((vh - rect.top) / vh);
      const close = clamp01(1 - (rect.bottom - vh) / (CLOSE_SPAN * vh));
      let veil: number;
      // The glow is at full strength while shapes are moving and gone by the time the word is at rest.
      let glow = 0;
      // How far the opening has come: below 0 nothing shows yet, 1 is the whole window.
      let rise = 1;
      let scene: SheetScene;
      // The bar's two fades: how much of the page's is switched off, how much of the gradient's shows, and the
      // part of the bar's width each is kept to.
      let fadeOff = 0;
      let fadeMask = "";
      let capShown = 0;
      let capMask = "";

      if (still.matches || !sheet) {
        // Nothing slides, stretches or blurs: the gradient fades in, then cross-fades to the finished word.
        // Without a sheet there is no word to end on, and the gradient fades out again instead.
        veil = close;
        const shown = clamp01((open - 0.4) / 0.6);
        stage.style.opacity = String(shown * (sheet ? 1 : 1 - close));
        scene = { kind: "fade", amount: close };
        // The bar's fade changes over from the page's to the gradient's as the gradient does behind it.
        capShown = shown * (1 - close);
        fadeOff = capShown;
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

        if (close > 0) {
          // The smeared word takes over from the open window, and at that moment it covers the window too, so
          // nothing jumps.
          const stretch = 1 + Math.max(0, tallest(vh) - 1) * (1 - close) ** 1.88;
          const soft = 1 - clamp01(close / SHARP_AT);
          // The blur goes on after the stretch, so it is as wide as it is tall.
          const blur = Math.min(60, vw * 0.033) * soft ** 3;
          // The cut-off as a share of full brightness. Brightness scales the smear so the cut-off lands on mid
          // grey, and contrast then pulls the two sides apart; a low contrast keeps the edges soft.
          const cut = Math.max(0.012, 0.5 * clamp01(close / CUT_BY) ** 1.15);
          scene = { kind: "close", stretch, blur, gain: soft > 0 ? 0.5 / cut : 1, contrast: 1 + 0.5 * Math.sqrt(soft) };
          // The page colour comes back from the top first, so the gradient's fade goes at once. The page's own
          // returns with the veil.
          capShown = 1 - clamp01(close / 0.02);
          fadeOff = 1 - veil;
        } else if (rise < 1) {
          const level = 1.25 * (1 - rise);
          const height = 0.25 + 4.4 * rise * rise;
          // The bell's width is a share of the window's width, so on a tall window it is widened, or it would
          // be a spike.
          const width = (0.11 + 0.05 * rise) * Math.sqrt(Math.max(1, (vh / vw) * (16 / 9)));
          scene = { kind: "open", level, height, width };

          // Behind the bar the gradient is a column in the middle with page on both sides. Each fade is kept to
          // its own part and thins out towards the column's edge, so neither is laid over the edge or its glow.
          // Half the column's width at a height: nothing until the bell reaches it, everything once the level
          // line has passed it.
          const half = (y: number): number => {
            const below = level - y / vh;
            if (below <= 0) return Infinity;
            return below >= height ? 0 : width * Math.sqrt(2 * Math.log(height / below)) * vw;
          };
          const mid = vw / 2;
          const thin = 48;
          // The gradient's fade stays inside the column where it is narrowest, at the top edge, and waits until
          // the column is most of the window wide.
          const inner = half(0) - reach;
          if (inner > mid + thin) {
            capShown = 1;
          } else if (inner > 0) {
            capShown = clamp01((inner / mid - 0.5) / 0.4);
            const ramp = Math.min(thin, inner);
            capMask = `linear-gradient(to right, transparent ${Math.round(mid - inner)}px, #000 ${Math.round(mid - inner + ramp)}px, #000 ${Math.round(mid + inner - ramp)}px, transparent ${Math.round(mid + inner)}px)`;
          }
          // The page's fade stays outside the column where it is widest, at the fade's lower edge, and clear of
          // the halo.
          const outer = half(FADE_HEIGHT);
          if (outer + 2.5 * reach > mid) {
            fadeOff = 1;
          } else if (outer > 0) {
            const gap = outer + 2.5 * reach;
            fadeMask = `linear-gradient(to right, #000 ${Math.round(mid - gap - thin)}px, transparent ${Math.round(mid - gap)}px, transparent ${Math.round(mid + gap)}px, #000 ${Math.round(mid + gap + thin)}px)`;
          }
        } else {
          scene = { kind: "clear" };
          capShown = 1;
          fadeOff = 1;
        }
      }
      sheet?.draw({ windowHeight: vh, page, halo: HALO * glow, rim: 2 * RIM * glow, scene });

      // The section's text is dark while the gradient is behind it and takes the page's text colour as the veil
      // returns.
      if (veil !== lastVeil) {
        lastVeil = veil;
        section.style.setProperty("--finale-veil", veil.toFixed(3));
      }

      // The card above is dark like the page, not light like the gradient. While it is under the bar it keeps
      // the page's fade, over itself and no further, and the gradient's fade waits until it has gone: laid over
      // the card it shows as a patch of colour.
      const over = above?.getBoundingClientRect();
      const bottom = over ? over.bottom : -1e4;
      capShown *= clamp01(-bottom / 32);
      if (over && bottom > 0 && (fadeOff > 0 || fadeMask)) {
        const rest =
          fadeMask || (fadeOff < 1 ? `linear-gradient(rgb(0 0 0 / ${(1 - fadeOff).toFixed(2)}), rgb(0 0 0 / ${(1 - fadeOff).toFixed(2)}))` : "");
        const part = `linear-gradient(#000 ${Math.round(bottom - 8)}px, transparent ${Math.round(bottom)}px) ${Math.round(over.left)}px 0 / ${Math.round(over.width)}px 100% no-repeat`;
        fadeMask = rest ? `${rest}, ${part}` : part;
        fadeOff = 0;
      }
      // The bar's text over the card stays in the page's colours for the same reason.
      const under = over ? clamp01((bottom - 16) / 24) : 0;
      const underLinks = over && over.left < vw / 2 && over.right > vw / 2 ? under : 0;
      const underLogo = over && over.left < logoRight ? under : 0;

      // The site bar does the same, in three parts, because the gradient reaches the middle of the bar long
      // before its corners: the bar's fade lifts just before the peak arrives, then the links go dark, and
      // last the logo.
      const lit = 1 - veil;
      const bar = [
        fadeOff.toFixed(3),
        ((still.matches ? clamp01((open - 0.6) / 0.2) : clamp01((rise - 0.36) / 0.06)) * lit * (1 - underLinks)).toFixed(3),
        ((still.matches ? clamp01((open - 0.6) / 0.2) : clamp01((rise - 0.9) / 0.07)) * lit * (1 - underLogo)).toFixed(3),
        capShown.toFixed(3),
        fadeMask,
        capMask,
      ].join("|");
      if (bar !== lastBar) {
        lastBar = bar;
        const [fade, links, logo, shown] = bar.split("|") as [string, string, string, string];
        for (const it of bars) {
          it.style.setProperty("--bar-fade-off", fade);
          it.style.setProperty("--bar-links-dark", links);
          it.style.setProperty("--bar-logo-dark", logo);
        }
        cap.style.opacity = shown;
        mask(cap, capMask);
        if (pageFade) mask(pageFade, fadeMask);
      }
    };

    /** Keeps an element to the parts a mask names. Both spellings are set, for browsers that know only the older one. */
    const mask = (it: HTMLElement, layers: string) => {
      it.style.setProperty("-webkit-mask", layers);
      it.style.setProperty("mask", layers);
    };

    const clearBar = () => {
      for (const it of bars) {
        for (const name of ["--bar-fade-off", "--bar-links-dark", "--bar-logo-dark"]) it.style.removeProperty(name);
      }
      if (pageFade) mask(pageFade, "");
    };

    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    const refit = () => {
      fit();
      schedule();
    };
    const redraw = () => {
      fit(true);
      schedule();
    };
    const recolour = () => {
      readPage();
      schedule();
    };

    // A phone may drop the canvas's drawing while the page is in the background. It is rebuilt when it returns.
    const lost = (event: Event) => event.preventDefault();
    const restored = () => {
      sheet = createFinaleSheet(canvas);
      redraw();
    };

    readPage();
    fit();
    // One frame of the busiest scene now, while the page is loading, so the graphics card has its programs ready
    // and the first scrolled frame is not held up building them.
    sheet?.draw({
      windowHeight: window.innerHeight,
      page,
      halo: HALO,
      rim: RIM,
      scene: { kind: "close", stretch: 2, blur: 8, gain: 2, contrast: 1.5 },
    });
    schedule();
    document.fonts.ready.then(redraw);
    const theme = new MutationObserver(recolour);
    theme.observe(root, { attributes: true, attributeFilter: ["class", "data-theme"] });
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", refit);
    still.addEventListener("change", schedule);
    canvas.addEventListener("webglcontextlost", lost);
    canvas.addEventListener("webglcontextrestored", restored);
    return () => {
      cancelAnimationFrame(frame);
      theme.disconnect();
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", refit);
      still.removeEventListener("change", schedule);
      canvas.removeEventListener("webglcontextlost", lost);
      canvas.removeEventListener("webglcontextrestored", restored);
      sheet?.dispose();
      clearBar();
    };
  }, []);

  return (
    <section ref={sectionRef} className="finale">
      <div ref={stageRef} aria-hidden="true" className="finale-stage pointer-events-none invisible fixed inset-0 z-0 overflow-hidden">
        <div className="absolute inset-0" style={graditar(SEED)} />

        <canvas ref={canvasRef} className="finale-sheet absolute inset-x-0 top-0 w-full" />

        {/* Never shown: the word as the page lays it out, measured for the sheet's drawing of it. */}
        <div
          ref={wordRef}
          className="finale-word invisible absolute inset-x-0 flex justify-center leading-none font-semibold tracking-[-0.045em] whitespace-nowrap"
        >
          <span>
            Graditar
            <i className="inline-block" />
          </span>
        </div>
      </div>

      {/*
        The site bar's fade while the gradient is behind it: a copy of the gradient, so what scrolls up under the
        links fades into the gradient as it fades into the page colour everywhere else.
      */}
      <div
        ref={capRef}
        aria-hidden="true"
        className="finale-cap pointer-events-none invisible fixed inset-x-0 top-0 z-[2] h-20 overflow-hidden opacity-0"
      >
        <div className="absolute inset-x-0 top-0" style={graditar(SEED)} />
      </div>

      <div className="finale-ink relative z-[1]">
        {/* Near enough to the chat above that the window is never gradient alone. */}
        <div className="flex justify-center px-5 pt-[36vh] pb-[30vh]">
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

          <footer className="mx-auto grid w-full max-w-5xl grid-cols-3 gap-x-6 gap-y-10 px-5 pb-4 text-sm sm:grid-cols-[2fr_1fr_1fr_1fr] sm:gap-x-8">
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
            {/* Plain anchors: these leave the site or point at files, and Link is for pages. */}
            <nav aria-label="Developers" className="flex flex-col items-start gap-2">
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
