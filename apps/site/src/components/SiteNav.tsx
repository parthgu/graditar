"use client";

import { graditar } from "graditar";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { GitHubIcon, MoonIcon, SunIcon } from "./icons";

const LINKS = [
  { href: "/", label: "Home" },
  { href: "/editor", label: "Editor" },
  { href: "/examples", label: "Examples" },
  { href: "/docs", label: "Docs" },
];

const GITHUB = "https://github.com/parthgu/graditar";

type Theme = "light" | "dark";

const currentTheme = (): Theme => (document.documentElement.classList.contains("dark") ? "dark" : "light");

/** Switches the page to a theme and remembers the choice. There is no "system" option. */
function setTheme(next: Theme) {
  const root = document.documentElement;
  root.classList.remove("light", "dark");
  root.classList.add(next);
  root.dataset.theme = next;
  try {
    localStorage.setItem("theme", next);
  } catch {
    // Storage can be blocked; the toggle still works for this visit.
  }
}

/** Below the sm breakpoint the bar is the logo and a menu button. This is the width where the links come back. */
const WIDE = "(min-width: 40rem)";

/** How long the sheet takes to leave. The stylesheet's closing animation uses the same figure. */
const CLOSE_MS = 200;

export function SiteNav() {
  const pathname = usePathname();
  // The sheet stays mounted while it animates out: "closing" is that time.
  const [menu, setMenu] = useState<"closed" | "open" | "closing">("closed");
  const [theme, setThemeState] = useState<Theme>("dark");
  const fadeRef = useRef<HTMLDivElement>(null);
  const headerRef = useRef<HTMLElement>(null);
  const sheetRef = useRef<HTMLElement>(null);
  const open = menu === "open";

  const close = () => setMenu((state) => (state === "open" ? "closing" : state));
  const toggle = () => {
    if (!open) setThemeState(currentTheme());
    setMenu(open ? "closing" : "open");
  };
  const choose = (next: Theme) => {
    setTheme(next);
    setThemeState(next);
  };

  // Arriving on another page closes the menu. A link to the page already showing closes it from its own click.
  useEffect(() => {
    setMenu("closed");
  }, [pathname]);

  useEffect(() => {
    if (menu !== "closing") return;
    const timer = setTimeout(() => setMenu("closed"), CLOSE_MS);
    return () => clearTimeout(timer);
  }, [menu]);

  // While the sheet covers the page, the page behind it does not scroll or take focus.
  useEffect(() => {
    if (!open) return;
    const root = document.documentElement;
    const wide = window.matchMedia(WIDE);
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMenu("closing");
    };
    const onWide = () => {
      if (wide.matches) setMenu("closed");
    };
    const ours = [fadeRef.current, headerRef.current, sheetRef.current];
    const behind = [...document.body.children].filter(
      (el): el is HTMLElement => el instanceof HTMLElement && !ours.includes(el as HTMLElement) && el.tagName !== "SCRIPT" && !el.inert,
    );
    const overflow = root.style.overflow;
    root.style.overflow = "hidden";
    for (const el of behind) el.inert = true;
    window.addEventListener("keydown", onKey);
    wide.addEventListener("change", onWide);
    return () => {
      root.style.overflow = overflow;
      for (const el of behind) el.inert = false;
      window.removeEventListener("keydown", onKey);
      wide.removeEventListener("change", onWide);
    };
  }, [open]);

  return (
    <>
      {/* No bar: the page fades out under the links as it scrolls up. */}
      <div
        ref={fadeRef}
        className="site-nav-fade from-background pointer-events-none fixed inset-x-0 top-0 z-10 h-20 bg-linear-to-b to-transparent"
      />
      <header
        ref={headerRef}
        data-menu={menu === "closed" ? undefined : menu}
        className="site-nav fixed inset-x-0 top-0 z-20 grid h-14 grid-cols-[1fr_auto_1fr] items-center px-5"
      >
        <Link href="/" className="flex items-center gap-2 justify-self-start text-sm font-medium text-(--nav-logo)" aria-label="Graditar home">
          <span className="size-5 rounded-full" style={graditar("graditar")} />
          graditar
        </Link>
        <nav className="hidden items-center gap-4 text-sm sm:flex">
          {LINKS.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              aria-current={pathname === link.href ? "page" : undefined}
              className={pathname === link.href ? "text-(--nav-ink)" : "text-(--nav-muted) hover:text-(--nav-ink) transition-colors"}
            >
              {link.label}
            </Link>
          ))}
        </nav>
        <div className="hidden items-center gap-2 justify-self-end sm:flex">
          <button
            type="button"
            onClick={() => setTheme(currentTheme() === "dark" ? "light" : "dark")}
            aria-label="Switch between light and dark mode"
            className="bg-surface hover:bg-surface-hover flex size-8 items-center justify-center rounded-full transition-colors"
          >
            <SunIcon className="hidden dark:block" />
            <MoonIcon className="dark:hidden" />
          </button>
          <a
            href={GITHUB}
            target="_blank"
            rel="noreferrer"
            className="bg-surface hover:bg-surface-hover flex h-8 items-center gap-2 rounded-full px-3 text-sm transition-colors"
          >
            <GitHubIcon /> GitHub
          </a>
        </div>
        {/* Reaches past the bar's padding so that its two lines, not its edge, end where the page's gutter is. */}
        <button
          type="button"
          onClick={toggle}
          aria-label={open ? "Close menu" : "Open menu"}
          aria-expanded={open}
          aria-controls="site-menu"
          className="col-start-3 -mr-3.5 flex size-10 items-center justify-center justify-self-end rounded-full text-(--nav-logo) sm:hidden"
        >
          <svg aria-hidden="true" className="nav-toggle size-5" fill="none" viewBox="0 0 20 20" data-open={open || undefined}>
            <path d="M3.5 7h13" stroke="currentColor" strokeLinecap="round" strokeWidth="1.5" />
            <path d="M3.5 13h13" stroke="currentColor" strokeLinecap="round" strokeWidth="1.5" />
          </svg>
        </button>
      </header>

      {menu !== "closed" && (
        <nav
          ref={sheetRef}
          id="site-menu"
          aria-label="Menu"
          data-state={menu}
          className="nav-sheet bg-background text-foreground fixed inset-x-0 top-14 bottom-0 z-[15] flex flex-col sm:hidden"
        >
          <ul className="nav-sheet-rows flex min-h-0 grow flex-col overflow-y-auto overscroll-contain px-4 pt-2 pb-6">
            {LINKS.map((link) => (
              <li key={link.href}>
                <Link
                  href={link.href}
                  onClick={close}
                  aria-current={pathname === link.href ? "page" : undefined}
                  className="border-border flex h-14 items-center border-b px-1 text-[17px] font-medium"
                >
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
          {/* On a phone with a home indicator, the row clears it. */}
          <div className="flex shrink-0 items-center justify-between px-5 pt-4 pb-[max(1.75rem,env(safe-area-inset-bottom))]">
            <a
              href={GITHUB}
              target="_blank"
              rel="noreferrer"
              className="text-muted hover:text-foreground flex items-center gap-2 py-1 text-sm font-medium transition-colors"
            >
              <GitHubIcon /> GitHub
            </a>
            <div role="radiogroup" aria-label="Theme" className="theme-segment bg-surface flex rounded-full p-0.5">
              <button type="button" role="radio" aria-label="Light" aria-checked={theme === "light"} data-option="light" onClick={() => choose("light")}>
                <SunIcon />
              </button>
              <button type="button" role="radio" aria-label="Dark" aria-checked={theme === "dark"} data-option="dark" onClick={() => choose("dark")}>
                <MoonIcon />
              </button>
            </div>
          </div>
        </nav>
      )}
    </>
  );
}
