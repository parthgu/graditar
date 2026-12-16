"use client";

import { useState } from "react";
import { CopyButton } from "./CopyButton";

const INSTALL = {
  npm: "npm i graditar",
  pnpm: "pnpm add graditar",
  bun: "bun add graditar",
  yarn: "yarn add graditar",
} as const;
type Manager = keyof typeof INSTALL;

/** The install line, with a tab per package manager. `className` sets how the two rows line up; left by default. */
export function InstallCommand({ className = "items-start" }: { className?: string }) {
  const [manager, setManager] = useState<Manager>("npm");
  return (
    <div className={`flex flex-col gap-2 ${className}`}>
      <div className="border-border flex rounded-full border p-0.5 text-xs">
        {(Object.keys(INSTALL) as Manager[]).map((m) => (
          <button
            key={m}
            type="button"
            aria-pressed={manager === m}
            onClick={() => setManager(m)}
            className={`rounded-full px-3 py-1 font-mono transition-colors ${
              manager === m ? "bg-foreground text-background" : "text-muted hover:text-foreground"
            }`}
          >
            {m}
          </button>
        ))}
      </div>
      <div className="bg-surface border-border flex items-center gap-3 rounded-xl border py-1.5 pr-1.5 pl-4 font-mono text-sm">
        <span className="text-muted">$</span>
        {INSTALL[manager]}
        <CopyButton text={INSTALL[manager]} label="Copy install command" />
      </div>
    </div>
  );
}
