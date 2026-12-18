"use client";

import { graditar, graditarCss, graditarDataUri } from "graditar";
import Link from "next/link";
import { useState, type CSSProperties, type ReactNode } from "react";
import { CheckIcon, ShuffleIcon } from "./icons";

/** The examples, in the order the page shows them. The page supplies one highlighted snippet for each. */
export type ExampleKey = "covers" | "icons" | "art" | "profile" | "text" | "labels" | "card" | "backdrop";

/** A mock's own surface: one step back from the panel it sits on. */
const CARD = "bg-background border-border rounded-xl border";
// Shade the centre behind the initial, keeping the gradient bright at the edges.
function initialStyle(seed: string) {
  return { background: `radial-gradient(#0f172a80 10%, #0f172a14 75%), ${graditarCss(seed)}` };
}

// Shade the two rows of text while leaving the centre of the pass bright.
const PASS_SHADE = "linear-gradient(#0f172a91, #0f172a75 18%, #0f172a24 38%, #0f172a12 48%, #0f172a24 56%, #0f172a85 79%, #0f172a9e)";

const PROJECTS = [
  { name: "Atlas", meta: "14 files", people: ["mira", "hugo", "theo"] },
  { name: "Harbor", meta: "32 files", people: ["kofi", "juno"] },
  { name: "Nimbus", meta: "6 files", people: ["idris", "mira", "juno"] },
];

const WORKSPACES = [
  { name: "Harbor", members: 12 },
  { name: "Juniper Labs", members: 4 },
  { name: "Low Tide", members: 31 },
  { name: "Pilot", members: 2 },
];

const UP_NEXT = [
  { title: "Paper Boats", by: "Marlo Reyes" },
  { title: "Nine Lanterns", by: "The Understudies" },
];

const CALENDARS = ["Design", "Hiring", "Personal"];
const EVENTS = [
  { title: "Design review", time: "09:30", calendar: "Design" },
  { title: "Portfolio call", time: "11:00", calendar: "Hiring" },
  { title: "Type crit", time: "14:00", calendar: "Design" },
  { title: "Pottery class", time: "18:30", calendar: "Personal" },
];

function Panel({
  title,
  text,
  code,
  className = "",
  stageClassName = "p-6",
  stageStyle,
  children,
}: {
  title: string;
  text: string;
  code: ReactNode;
  className?: string;
  stageClassName?: string;
  stageStyle?: CSSProperties;
  children: ReactNode;
}) {
  return (
    <section className={`bg-surface border-border flex min-w-0 flex-col overflow-hidden rounded-2xl border ${className}`}>
      {/* The mock is a picture of a product, not part of this page: its text and controls are left out for screen readers. */}
      <div aria-hidden="true" className={`flex grow items-center justify-center ${stageClassName}`} style={stageStyle}>
        {children}
      </div>
      <div className="border-border flex flex-col gap-1 border-t px-[1.125rem] pt-4">
        <h2 className="text-[15px] font-medium">{title}</h2>
        <p className="text-muted text-sm leading-6">{text}</p>
      </div>
      {code}
    </section>
  );
}

export function Examples({ code }: { code: Record<ExampleKey, ReactNode> }) {
  // Shuffling adds a suffix to every seed on the page. Until then the seeds are the names you can read.
  const [round, setRound] = useState(0);
  const seed = (name: string): string => (round ? `${name} ${round}` : name);

  return (
    <main className="px-5 pt-32 pb-24">
      <div className="mx-auto flex max-w-5xl flex-col gap-12">
        <header className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
          <div className="flex flex-col gap-4">
            <h1 className="max-w-xl text-4xl leading-[1.05] font-medium tracking-tight text-balance sm:text-5xl">
              A gradient for anything with an id
            </h1>
            <p className="text-muted max-w-md text-sm leading-6">
              Graditar returns a background, so it goes wherever a background does. Every colour on this page comes from
              the same function and a seed.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setRound((n) => n + 1)}
            className="bg-surface hover:bg-surface-hover flex h-9 shrink-0 items-center gap-2 self-start rounded-full px-4 text-sm transition-colors sm:self-auto"
          >
            <ShuffleIcon /> Shuffle the seeds
          </button>
        </header>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-6 [&_pre]:whitespace-pre-wrap [&_pre]:wrap-anywhere">
          <Panel
            title="Project covers"
            text="A project has no picture until someone uploads one. Its id can draw the cover today."
            code={code.covers}
            stageClassName="p-6 max-[360px]:px-4"
            className="sm:col-span-2 lg:col-span-4"
          >
            <div className="grid w-full grid-cols-2 gap-3 sm:grid-cols-3">
              {PROJECTS.map(({ name, meta, people }, i) => (
                <div key={name} className={`${CARD} flex-col overflow-hidden ${i === 2 ? "hidden sm:flex" : "flex"}`}>
                  <div className="h-40" style={graditar(seed(name))} />
                  <div className="flex flex-col gap-2 p-3">
                    <span className="text-sm font-medium">{name}</span>
                    <div className="flex items-center justify-between">
                      <span className="text-muted font-mono text-[10px]">{meta}</span>
                      <div className="flex">
                        {people.map((person) => (
                          <span
                            key={person}
                            className="ring-background -ml-1.5 size-4 rounded-full ring-2 first:ml-0"
                            style={graditar(seed(person))}
                          />
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </Panel>

          <Panel
            title="Workspace icons"
            text="A rounded square and an initial. The name picks the colours."
            code={code.icons}
            className="lg:col-span-2"
          >
            <div className={`${CARD} flex w-full max-w-64 flex-col p-1.5`}>
              <span className="text-muted px-2 pt-1.5 pb-1 font-mono text-[10px]">workspaces</span>
              {WORKSPACES.map(({ name, members }, i) => (
                <div key={name} className={`flex items-center gap-2.5 rounded-lg px-2 py-1.5 ${i === 0 ? "bg-surface" : ""}`}>
                  <span
                    className="flex size-8 shrink-0 items-center justify-center rounded-lg text-sm font-semibold text-white"
                    style={initialStyle(seed(name))}
                  >
                    {name[0]}
                  </span>
                  <div className="flex min-w-0 flex-col">
                    <span className="truncate text-sm font-medium">{name}</span>
                    <span className="text-muted font-mono text-[10px]">{members} members</span>
                  </div>
                  {i === 0 && <CheckIcon className="text-muted mr-1 ml-auto shrink-0" />}
                </div>
              ))}
            </div>
          </Panel>

          <Panel
            title="Playlist art"
            text="Where the slot takes an image, the same seed gives the same picture as an SVG."
            code={code.art}
            className="lg:col-span-2"
          >
            <div className="flex w-full max-w-56 flex-col gap-4">
              <img src={graditarDataUri(seed("Slow Tuesday"))} alt="" className="aspect-square w-full rounded-xl" />
              <div className="flex flex-col gap-0.5">
                <span className="text-sm font-medium">Slow Tuesday</span>
                <span className="text-muted text-xs">Late Shift Radio</span>
              </div>
              <div className="flex flex-col gap-1.5">
                <div className="bg-foreground/12 h-1 rounded-full">
                  <div className="bg-foreground h-full w-[38%] rounded-full" />
                </div>
                <div className="text-muted flex justify-between font-mono text-[10px]">
                  <span>1:24</span>
                  <span>3:41</span>
                </div>
              </div>
              <div className="border-border flex flex-col gap-2.5 border-t pt-3.5">
                {UP_NEXT.map(({ title, by }) => (
                  <div key={title} className="flex items-center gap-2.5">
                    <img src={graditarDataUri(seed(title))} alt="" className="size-8 rounded-md" />
                    <div className="flex min-w-0 flex-col">
                      <span className="truncate text-xs font-medium">{title}</span>
                      <span className="text-muted truncate text-[11px]">{by}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </Panel>

          <Panel
            title="Profile headers"
            text="One seed for the avatar and the banner behind it, so a profile holds together without a single upload."
            code={code.profile}
            className="sm:col-span-2 lg:col-span-4"
          >
            <div className={`${CARD} w-full max-w-xl overflow-hidden`}>
              <div className="h-44" style={graditar(seed("noor"))} />
              <div className="flex flex-col gap-3 px-5 pb-5">
                <div className="flex items-end justify-between">
                  <span className="ring-background -mt-9 size-[4.5rem] rounded-full ring-4" style={graditar(seed("noor"))} />
                  <span className="bg-foreground text-background rounded-full px-3.5 py-1.5 text-xs font-medium">Follow</span>
                </div>
                <div className="flex flex-col">
                  <span className="text-[15px] font-medium">Noor Haddad</span>
                  <span className="text-muted font-mono text-[11px]">@noor</span>
                </div>
                <p className="text-muted text-sm leading-6">Maps, ferries and long exposures. Mostly ferries.</p>
                <div className="text-muted flex gap-4 font-mono text-[11px]">
                  <span>
                    <span className="text-foreground">214</span> following
                  </span>
                  <span>
                    <span className="text-foreground">1,802</span> followers
                  </span>
                </div>
              </div>
            </div>
          </Panel>

          <Panel
            title="Text"
            text="Clip the background to the letters and the gradient fills a word."
            code={code.text}
            className="sm:col-span-2 lg:col-span-6"
            stageClassName="px-6 py-14"
          >
            <div className="flex flex-col items-center gap-2 text-center">
              <span className="text-muted font-mono text-[11px]">welcome back to</span>
              <span
                className="inline-block text-7xl leading-[1.15] font-medium tracking-tight sm:text-[9rem]"
                style={{
                  ...graditar(seed("Harbor"), { highlight: 0 }),
                  WebkitBackgroundClip: "text",
                  backgroundClip: "text",
                  color: "transparent",
                }}
              >
                Harbor
              </span>
            </div>
          </Panel>

          <Panel
            title="Labels"
            text="It holds up at a few pixels. Each calendar keeps its colours wherever its events appear."
            code={code.labels}
            className="lg:col-span-3"
          >
            <div className={`${CARD} flex w-full max-w-72 flex-col gap-3 p-4`}>
              <div className="flex flex-wrap gap-x-3 gap-y-1">
                {CALENDARS.map((calendar) => (
                  <span key={calendar} className="text-muted flex items-center gap-1.5 font-mono text-[10px]">
                    <span className="size-2 rounded-full" style={graditar(seed(calendar))} />
                    {calendar}
                  </span>
                ))}
              </div>
              <div className="flex flex-col gap-2.5">
                {EVENTS.map(({ title, time, calendar }) => (
                  <div key={title} className="flex items-center gap-2.5">
                    <span className="h-8 w-1 shrink-0 rounded-full" style={graditar(seed(calendar))} />
                    <div className="flex min-w-0 flex-col">
                      <span className="truncate text-sm font-medium">{title}</span>
                      <span className="text-muted font-mono text-[10px]">{time}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </Panel>

          <Panel
            title="Cards and passes"
            text="A member number in, a card that belongs to one person out."
            code={code.card}
            className="lg:col-span-3"
          >
            <div
              className="flex aspect-[1.586] w-full max-w-80 flex-col justify-between rounded-2xl p-5 text-white shadow-lg shadow-black/20"
              style={{
                background: `${PASS_SHADE}, ${graditarCss(seed("member 0042"))}`,
              }}
            >
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium">Tide Pool Club</span>
                <span className="font-mono text-[10px] opacity-95">member</span>
              </div>
              <div className="flex flex-col">
                <span className="text-[15px] font-medium">Kofi Mensah</span>
                <span className="font-mono text-[11px] opacity-95">No. 0042 · since 2024</span>
              </div>
            </div>
          </Panel>

          <Panel
            title="Page backdrops"
            text="It is the same CSS at any size, so the icon in the card and the whole page behind it are one call."
            code={code.backdrop}
            className="sm:col-span-2 lg:col-span-6"
            stageClassName="min-h-96 px-6 py-12"
            stageStyle={graditar(seed("Harbor"))}
          >
            <div className="bg-background flex w-full max-w-xs flex-col items-center gap-5 rounded-2xl p-6 text-center shadow-xl shadow-black/15">
              <span
                className="flex size-12 items-center justify-center rounded-xl text-lg font-semibold text-white"
                style={initialStyle(seed("Harbor"))}
              >
                H
              </span>
              <div className="flex flex-col gap-1">
                <span className="text-[15px] font-medium">Join Harbor</span>
                <span className="text-muted text-sm">Mira invited you to 3 projects.</span>
              </div>
              <div className="flex w-full flex-col gap-2.5">
                <span className="bg-foreground text-background rounded-full py-2 text-sm font-medium">Accept invite</span>
                <span className="text-muted text-xs">Not now</span>
              </div>
            </div>
          </Panel>
        </div>

        <div className="flex flex-col items-center gap-5 pt-12 text-center">
          <h2 className="max-w-lg text-3xl leading-[1.1] font-medium tracking-tight text-balance">
            Shape the gradients to fit your product
          </h2>
          <div className="flex flex-wrap items-center justify-center gap-3 text-sm">
            <Link href="/editor" className="bg-foreground text-background flex h-10 items-center rounded-full px-5 font-medium">
              Open the editor
            </Link>
            <Link href="/docs" className="flex h-10 items-center rounded-full px-4 underline underline-offset-4">
              Read the docs
            </Link>
          </div>
        </div>
      </div>
    </main>
  );
}
