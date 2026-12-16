"use client";

import { Button } from "@heroui/react";
import { graditar } from "graditar";
import Link from "next/link";
import { useState } from "react";
import { LIBRARIES, LIBRARY_LABELS, snippet, type Library } from "@/lib/snippet";
import { CopyButton } from "./CopyButton";
import { ShuffleIcon } from "./icons";
import { InstallCommand } from "./InstallCommand";
import { Picker, PICKER_PILL } from "./Picker";

const NAMES = ["ada", "grace", "linus", "margaret", "alan", "hedy", "dennis", "radia", "ken", "barbara", "tim", "katherine"];

export function HomeHero() {
  const [seed, setSeed] = useState("ada");
  const [library, setLibrary] = useState<Library>("shadcn");
  const code = snippet(seed, {}, "react", library);

  return (
    <section className="mx-auto grid min-h-svh max-w-5xl items-center gap-12 px-5 pt-24 pb-16 lg:grid-cols-2 lg:gap-20">
      {/* One column below lg, where everything in the hero is centred; side by side and left-aligned from lg up. */}
      <div className="flex flex-col items-center gap-8 text-center lg:items-start lg:text-left">
        <div className="flex flex-col items-center gap-5 lg:items-start">
          <h1 className="text-5xl leading-[1.05] font-medium tracking-tight text-balance sm:text-6xl">
            Beautiful deterministic avatar fallbacks
          </h1>
          <p className="text-muted max-w-sm">
            The same seed always gives the same gradient. Plain CSS or SVG, no dependencies, about 2 KB.
          </p>
        </div>
        <div className="flex items-center gap-2 text-lg">
          <label htmlFor="hero-seed" className="text-muted">
            Try a seed
          </label>
          <input
            id="hero-seed"
            value={seed}
            onChange={(e) => setSeed(e.target.value)}
            spellCheck={false}
            autoComplete="off"
            className="border-border focus:border-foreground w-36 border-b bg-transparent px-1 py-0.5 outline-none"
          />
          <Button
            isIconOnly
            size="sm"
            variant="ghost"
            aria-label="Try another seed"
            onPress={() =>
              setSeed(`${NAMES[Math.floor(Math.random() * NAMES.length)]}${Math.floor(Math.random() * 100)}`)
            }
          >
            <ShuffleIcon />
          </Button>
        </div>
        <div className="size-32 rounded-full" style={graditar(seed)} />
      </div>

      <div className="flex min-w-0 flex-col gap-6">
        <InstallCommand className="items-center lg:items-start" />

        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between gap-2">
            <span className="text-muted text-xs">your code</span>
            <Picker
              label="UI library"
              value={library}
              options={LIBRARIES}
              labels={LIBRARY_LABELS}
              className={PICKER_PILL}
              onChange={setLibrary}
            />
          </div>
          <div className="bg-surface border-border relative rounded-2xl border">
            <pre className="overflow-x-auto p-5 pr-12 font-mono text-[13px] leading-6">{code}</pre>
            <CopyButton text={code} label="Copy code" className="absolute top-3 right-3" />
          </div>
        </div>

        <p className="text-muted text-center text-sm text-balance lg:text-left lg:text-wrap">
          One function, no component to adopt. It returns a style, so the avatar is already there in server-rendered
          HTML.
        </p>
        <Link
          href={`/editor?seed=${encodeURIComponent(seed)}`}
          className="text-muted hover:text-foreground text-center text-sm transition-colors lg:text-left"
        >
          Tune every trait in the editor →
        </Link>
      </div>
    </section>
  );
}
