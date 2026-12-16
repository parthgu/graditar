import { Avatar } from "@heroui/react";
import { graditar } from "graditar";

const MESSAGES: { name: string; time: string; lines: string[] }[] = [
  { name: "elif", time: "10:14", lines: ["the new checkout flow is on staging", "can someone try it on a phone before standup?"] },
  { name: "omar", time: "10:17", lines: ["on it. the address form jumps when the keyboard opens"] },
  { name: "sam", time: "10:19", lines: ["that one is mine, the fix is in review"] },
  { name: "elif", time: "10:21", lines: ["thanks. I'll move the demo to thursday"] },
  { name: "jonas", time: "10:24", lines: ["thursday works, I'll have the pricing test numbers by then"] },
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
            <span className="text-muted"># </span>checkout-redesign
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
