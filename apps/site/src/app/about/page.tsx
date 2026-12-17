import { graditar } from "graditar";
import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";

export const metadata: Metadata = {
  title: "About · Graditar",
  description: "What Graditar is, what it is for, who wrote it and where the code is.",
};

const REPO = "https://github.com/parthgu/graditar";
const LINK = "text-foreground underline underline-offset-4";

const SEEDS = ["mira", "hugo", "theo", "kofi", "idris", "juno"];

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-4">
      <h2 className="text-[15px] font-medium">{title}</h2>
      {children}
    </section>
  );
}

function P({ children }: { children: ReactNode }) {
  return <p className="text-muted text-sm leading-6">{children}</p>;
}

export default function About() {
  return (
    <main className="px-5 pt-32 pb-24">
      <div className="mx-auto max-w-[40rem]">
        <article className="flex flex-col gap-20">
          <header className="flex flex-col gap-4">
            <h1 className="text-3xl leading-[1.1] font-medium tracking-tight">About</h1>
            <P>
              Graditar is a small library that turns a seed, such as a user id, an email or a name, into a gradient
              avatar as plain CSS or SVG.
            </P>
          </header>

          <Section title="What it is for">
            <P>
              Graditar gives a person, a team or anything else with an id a gradient of its own, worked out from the
              seed alone. Use it as the avatar itself, or as what shows until someone uploads a picture. The same seed
              always gives the same gradient, so a person looks the same everywhere they appear, with nothing stored
              and nothing fetched.
            </P>
            <div className="bg-surface flex flex-wrap items-end justify-center gap-x-6 gap-y-5 rounded-2xl p-6">
              {SEEDS.map((seed) => (
                <div key={seed} className="flex flex-col items-center gap-2">
                  <div className="size-14 rounded-full" style={graditar(seed)} />
                  <span className="text-muted font-mono text-[10px]">{seed}</span>
                </div>
              ))}
            </div>
          </Section>

          <Section title="Using it">
            <P>
              The library is a handful of plain functions with no dependencies, and it does not need React. The{" "}
              <Link href="/docs" className={LINK}>
                docs
              </Link>{" "}
              cover installation, the options and the SVG output. The{" "}
              <Link href="/editor" className={LINK}>
                editor
              </Link>{" "}
              lets you tune an avatar by eye and copies the code for you.
            </P>
          </Section>

          <Section title="Open source">
            <P>
              Graditar is written by{" "}
              <a href="https://github.com/parthgu" target="_blank" rel="noreferrer" className={LINK}>
                Parth Gupta
              </a>{" "}
              and is free to use under the{" "}
              <a href={`${REPO}/blob/main/LICENSE`} target="_blank" rel="noreferrer" className={LINK}>
                MIT license
              </a>
              . The code for the library and for this site is{" "}
              <a href={REPO} target="_blank" rel="noreferrer" className={LINK}>
                on GitHub
              </a>
              .
            </P>
          </Section>
        </article>
      </div>
    </main>
  );
}
