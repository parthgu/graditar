import { Avatar } from "@heroui/react";
import { graditar } from "graditar";

const MESSAGES: { name: string; time: string; lines: string[] }[] = [
  { name: "elif", time: "8:02", lines: ["forecast is clear for saturday", "who wants to do the ridge loop?"] },
  { name: "omar", time: "8:05", lines: ["in. I can drive if we leave before 7"] },
  { name: "sam", time: "8:06", lines: ["only if there is coffee on the way"] },
  { name: "elif", time: "8:09", lines: ["bakery at the trailhead opens at 6:30"] },
  { name: "jonas", time: "8:11", lines: ["count me in, I'm bringing the dog"] },
];

const MEMBERS = ["elif", "omar", "sam", "jonas"];
const JOINED = ["ivy", "luca", "zoe"];

/** The seed is the person's name, so each person gets the same avatar wherever they appear. */
function Face({ name, className }: { name: string; className?: string }) {
  return (
    <Avatar aria-label={name} className={className}>
      <Avatar.Fallback style={graditar(name)} />
    </Avatar>
  );
}

/** A mock group chat showing the avatars where they would actually be used. */
export function ChatExample() {
  return (
    <section className="mx-auto flex max-w-xl flex-col gap-8 px-5 py-24">
      <div className="flex flex-col gap-3">
        <h2 className="text-3xl font-medium tracking-tight">Everyone shows up in colour</h2>
        <p className="text-muted max-w-md text-sm leading-6">
          Give each person a seed and they get an avatar of their own. The same seed draws the same gradient in the
          thread, in the member list and on every device.
        </p>
      </div>

      <div className="bg-surface border-border overflow-hidden rounded-2xl border">
        <div className="border-border flex items-center justify-between border-b px-5 py-3">
          <span className="font-mono text-sm">
            <span className="text-muted"># </span>trail-crew
          </span>
          <div className="flex items-center">
            {MEMBERS.map((name) => (
              <Face key={name} name={name} className="ring-surface -ml-2 size-7 ring-2 first:ml-0" />
            ))}
            <span className="bg-default text-muted ring-surface -ml-2 flex size-7 items-center justify-center rounded-full font-mono text-[10px] ring-2">
              +9
            </span>
          </div>
        </div>

        <ul className="flex flex-col gap-5 px-5 py-5">
          {MESSAGES.map(({ name, time, lines }, i) => (
            <li key={i} className="flex gap-3">
              <Face name={name} className="size-8 shrink-0" />
              <div className="flex min-w-0 flex-col gap-1">
                <div className="flex items-baseline gap-2">
                  <span className="text-sm font-medium">{name}</span>
                  <span className="text-muted font-mono text-[11px]">{time}</span>
                </div>
                {lines.map((line) => (
                  <p key={line} className="text-muted text-sm">
                    {line}
                  </p>
                ))}
              </div>
            </li>
          ))}
          <li className="text-muted flex items-center gap-3 text-xs">
            <span className="flex w-8 justify-center">
              {JOINED.map((name) => (
                <Face key={name} name={name} className="ring-surface -ml-1.5 size-4 ring-2 first:ml-0" />
              ))}
            </span>
            ivy, luca and zoe joined the channel
          </li>
        </ul>
      </div>
    </section>
  );
}
