import { graditar } from "graditar";
import { ChatExample } from "@/components/ChatExample";
import { HomeFinale } from "@/components/HomeFinale";
import { HomeHero } from "@/components/HomeHero";

const WALL = Array.from({ length: 280 }, (_, i) => `wall-${i}`);

export default function Home() {
  return (
    <main>
      {/* Above the finale's fixed stage, which starts to show behind the end of this block. */}
      <div className="relative z-[1]">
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
      </div>

      <HomeFinale />
    </main>
  );
}
