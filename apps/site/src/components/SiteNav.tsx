"use client";

import { graditar } from "graditar";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { GitHubIcon, MoonIcon, SunIcon } from "./icons";

const LINKS = [
  { href: "/", label: "Home" },
  { href: "/editor", label: "Editor" },
  { href: "/docs", label: "Docs" },
];

/** Flips between light and dark, and remembers the choice. There is no "system" option. */
function toggleTheme() {
  const root = document.documentElement;
  const next = root.classList.contains("dark") ? "light" : "dark";
  root.classList.remove("light", "dark");
  root.classList.add(next);
  root.dataset.theme = next;
  try {
    localStorage.setItem("theme", next);
  } catch {
    // Storage can be blocked; the toggle still works for this visit.
  }
}

export function SiteNav() {
  const pathname = usePathname();
  return (
    <>
      {/* No bar: the page fades out under the links as it scrolls up. */}
      <div className="site-nav-fade from-background pointer-events-none fixed inset-x-0 top-0 z-10 h-20 bg-linear-to-b to-transparent" />
      <header className="site-nav fixed inset-x-0 top-0 z-20 grid h-14 grid-cols-[1fr_auto_1fr] items-center px-5">
      <Link href="/" className="flex items-center gap-2 justify-self-start text-sm font-medium text-(--nav-logo)" aria-label="Graditar home">
        <span className="size-5 rounded-full" style={graditar("graditar")} />
        graditar
      </Link>
      <nav className="flex items-center gap-4 text-sm">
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
        <div className="flex items-center gap-2 justify-self-end">
          <button
            type="button"
            onClick={toggleTheme}
            aria-label="Switch between light and dark mode"
            className="bg-surface hover:bg-surface-hover flex size-8 items-center justify-center rounded-full transition-colors"
          >
            <SunIcon className="hidden dark:block" />
            <MoonIcon className="dark:hidden" />
          </button>
          <a
            href="https://github.com/parthgu/graditar"
            target="_blank"
            rel="noreferrer"
            className="bg-surface hover:bg-surface-hover flex h-8 items-center gap-2 rounded-full px-3 text-sm transition-colors"
          >
            <GitHubIcon /> GitHub
          </a>
        </div>
      </header>
    </>
  );
}
