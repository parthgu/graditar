import { graditar } from "graditar";
import { ChatExample } from "@/components/ChatExample";
import { HomeHero } from "@/components/HomeHero";

const WALL = Array.from({ length: 280 }, (_, i) => `wall-${i}`);

export default function Home() {
  return (
    <main>
      <HomeHero />

      {/* A still preview of the board. The real one, where visitors add their own, is not built yet. */}
      <section
        aria-hidden="true"
        className="grid max-h-[44rem] grid-cols-[repeat(auto-fill,minmax(4rem,1fr))] gap-y-6 overflow-hidden py-6"
      >
        {WALL.map((seed) => (
          <div key={seed} className="mx-auto size-11 rounded-full" style={graditar(seed)} />
        ))}
      </section>

      <ChatExample />

      <footer className="text-muted mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-4 px-5 pt-4 pb-16 text-xs">
        <span>MIT licensed. Every avatar on this page is plain CSS.</span>
        <a href="https://github.com/parthgu/graditar" target="_blank" rel="noreferrer" className="underline underline-offset-4">
          GitHub
        </a>
      </footer>
    </main>
  );
}
