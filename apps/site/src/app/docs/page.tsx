import { graditar, type GraditarOptions } from "graditar";
import type { Metadata } from "next";
import Link from "next/link";
import type { CSSProperties, ReactNode } from "react";
import { Code } from "@/components/docs/Code";
import { Toc } from "@/components/docs/Toc";
import { InstallCommand } from "@/components/InstallCommand";

export const metadata: Metadata = {
  title: "Docs · Graditar",
  description: "How to install Graditar, use it as an avatar, pin traits and render images.",
};

const SECTIONS = [
  { id: "overview", title: "Overview" },
  { id: "installation", title: "Installation" },
  { id: "usage", title: "Usage" },
  { id: "functions", title: "Functions" },
  { id: "traits", title: "Traits" },
  { id: "pinning", title: "Pinning traits" },
  { id: "sizes", title: "Sizes & shapes" },
  { id: "beyond", title: "Beyond avatars" },
  { id: "images", title: "Images" },
  { id: "server", title: "Server rendering" },
  { id: "stability", title: "Stability" },
  { id: "license", title: "License" },
];

const FUNCTIONS: [string, string, string][] = [
  ["graditar(seed, options?)", "{ backgroundColor, backgroundImage }", "A style object for any element. This is the one you want in React."],
  ["graditarCss(seed, options?)", "string", "The same gradient as a single CSS background value."],
  ["graditarSvg(seed, options?)", "string", "A standalone SVG document. Also accepts size and title."],
  ["graditarDataUri(seed, options?)", "string", "The SVG as a data URI, ready for an img src."],
  ["graditarSpec(seed, options?)", "GraditarSpec", "The resolved traits, colours and blob positions, if you want to draw it yourself."],
];

const TRAITS: { key: keyof GraditarOptions; text: string; values: number[] }[] = [
  { key: "hue", text: "The base colour, as a position around the colour wheel.", values: [0, 0.2, 0.4, 0.6, 0.8] },
  { key: "harmony", text: "How far the other colours sit from the base: neighbours at 0, opposites at 1.", values: [0.07, 0.36, 0.64, 0.79, 0.93] },
  { key: "tone", text: "Pale and soft at 0, deep and vivid at 1.", values: [0, 0.25, 0.5, 0.75, 1] },
  {
    key: "spots",
    text: "How many blobs of colour, from 1 to 9. One blob is a single flat colour. Left to the seed, it stays at 3 or more.",
    values: [0, 0.13, 0.25, 0.5, 1],
  },
  { key: "spread", text: "How far the blobs sit from the centre.", values: [0, 0.25, 0.5, 0.75, 1] },
  { key: "softness", text: "Defined blobs at 0, a smooth wash at 1.", values: [0, 0.25, 0.5, 0.75, 1] },
  { key: "highlight", text: "Strength of the glossy glow in the upper left. 0 turns it off.", values: [0, 0.25, 0.5, 0.75, 1] },
  { key: "layout", text: "Rearranges the blobs without changing the colours.", values: [0.1, 0.3, 0.5, 0.7, 0.9] },
];

const USAGE = `import { graditar } from "graditar";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";

export function UserAvatar({ user }) {
  return (
    <Avatar>
      <AvatarImage src={user.image} />
      <AvatarFallback style={graditar(user.id)} />
    </Avatar>
  );
}`;

const ANYWHERE = `import { graditar, graditarCss } from "graditar";

// A style object, for JSX.
<span className="avatar" style={graditar(user.id)} />

// A background string, for everything else.
element.style.background = graditarCss(user.id);`;

const PINNING = `// Base every avatar on the same blue. The seed still picks everything else.
graditar(user.id, { hue: 0.72 });

// Let the seed choose between your brand hues.
graditar(user.id, { hue: [0.05, 0.58, 0.72] });

// Softer colours and no glossy highlight.
graditar(user.id, { tone: 0.2, highlight: 0 });`;

const SHAPES = `const avatar = graditar("hedy");

<div style={{ ...avatar, borderRadius: "50%" }} /> // circle
<div style={{ ...avatar, borderRadius: 18 }} /> // rounded square
<div style={{ ...avatar }} /> // square`;

const BEYOND = `// A cover for a project card, from the project's id.
<div className="cover" style={graditar(project.id)} />

// A backdrop for a whole page, from the workspace's id.
document.body.style.background = graditarCss(workspace.id);`;

const IMAGES = `import { graditarDataUri, graditarSvg } from "graditar";

// As an image source.
<img src={graditarDataUri(user.id)} width={40} height={40} alt="" />

// As markup, to save as a file or send from a route.
const svg = graditarSvg(user.id, { size: 512, title: user.name });`;

const SERVER = `// A React Server Component. Nothing here runs in the browser.
import { graditar } from "graditar";

export default async function Members() {
  const members = await getMembers();
  return members.map((member) => (
    <span key={member.id} className="avatar" style={graditar(member.id)} />
  ));
}`;

function C({ children }: { children: ReactNode }) {
  return <code className="bg-foreground/6 text-foreground rounded-md px-1.5 py-0.5 font-mono text-[12px]">{children}</code>;
}

function Section({ id, title, children }: { id: string; title?: string; children: ReactNode }) {
  return (
    <section id={id} className="flex scroll-mt-28 flex-col gap-4">
      {title && <h2 className="text-[15px] font-medium">{title}</h2>}
      {children}
    </section>
  );
}

function P({ children }: { children: ReactNode }) {
  return <p className="text-muted text-sm leading-6">{children}</p>;
}

function Demo({ children, className = "" }: { children: ReactNode; className?: string }) {
  return (
    <div className={`bg-surface flex flex-wrap items-end justify-center gap-x-6 gap-y-5 rounded-2xl p-6 ${className}`}>
      {children}
    </div>
  );
}

function Sample({ label, style, size = 56 }: { label: string; style: CSSProperties; size?: number }) {
  return (
    <div className="flex flex-col items-center gap-2">
      <div style={{ width: size, height: size, borderRadius: "50%", ...style }} />
      <span className="text-muted font-mono text-[10px]">{label}</span>
    </div>
  );
}

const PEOPLE = ["ada", "grace", "linus", "margaret", "alan", "hedy"];
const PROJECTS = ["atlas", "harbor", "nimbus"];

export default function Docs() {
  return (
    <main className="px-5 pt-32 pb-24">
      <div className="relative mx-auto max-w-[40rem]">
        <aside className="absolute top-0 left-full ml-8 hidden h-full w-44 xl:block">
          <Toc sections={SECTIONS} />
        </aside>

        <article className="flex flex-col gap-20">
          <Section id="overview">
            <P>
              Graditar turns any seed, such as a user id, an email or a name, into a soft mesh-gradient avatar. The same
              seed always gives the same gradient, with nothing stored and nothing fetched. It is a plain function that
              returns CSS or SVG, so it goes on the element you already have and is already there in server-rendered
              HTML.
            </P>
            <Demo>
              {PEOPLE.map((seed) => (
                <Sample key={seed} label={seed} style={graditar(seed)} />
              ))}
            </Demo>
          </Section>

          <Section id="installation" title="Installation">
            <P>Graditar has no dependencies and no peer dependencies. It does not need React.</P>
            <InstallCommand />
          </Section>

          <Section id="usage" title="Usage">
            <P>
              Call <C>graditar</C> with a seed and pass the result as a <C>style</C>. A user id or an email makes a
              stable avatar with nothing to store.
            </P>
            <Code code={USAGE} />
            <P>
              That example puts the gradient behind a shadcn/ui avatar&apos;s image, so it shows whenever a user has
              no picture. Nothing about it is specific to one library, or to fallbacks: the function returns a
              background, and any element can take one. The{" "}
              <Link href="/editor" className="text-foreground underline underline-offset-4">
                editor
              </Link>{" "}
              prints the exact snippet for other UI libraries and for React Native, Vue, Svelte, Solid and Astro.
            </P>
            <Code code={ANYWHERE} />
          </Section>

          <Section id="functions" title="Functions">
            <P>
              Every function takes the same two arguments: a seed, which is a string or a number, and an optional object
              of pinned traits. A number and its string form are the same seed.
            </P>
            <div className="bg-surface divide-border divide-y rounded-2xl">
              {FUNCTIONS.map(([signature, returns, text]) => (
                <div key={signature} className="flex flex-col gap-1 px-4 py-3">
                  <div className="font-mono text-[13px]">
                    {signature} <span className="text-muted">→ {returns}</span>
                  </div>
                  <div className="text-muted text-[13px]">{text}</div>
                </div>
              ))}
            </div>
            <P>
              The types are exported too: <C>Seed</C>, <C>Traits</C>, <C>TraitPin</C>, <C>GraditarOptions</C>,{" "}
              <C>GraditarStyle</C>, <C>GraditarSpec</C>, <C>SvgOptions</C> and <C>Spot</C>.
            </P>
          </Section>

          <Section id="traits" title="Traits">
            <P>
              Every visual decision is a trait: a number from 0 to 1 that Graditar derives from the seed. There are
              eight. Each row below takes one seed and moves a single trait from low to high, leaving the other seven
              as the seed chose them.
            </P>
            <div className="bg-surface divide-border divide-y rounded-2xl">
              {TRAITS.map(({ key, text, values }) => (
                <div key={key} className="grid gap-3 px-4 py-4 sm:grid-cols-[1fr_auto] sm:items-center">
                  <div className="flex flex-col gap-1">
                    <span className="font-mono text-[13px]">{key}</span>
                    <span className="text-muted text-[13px]">{text}</span>
                  </div>
                  <div className="flex gap-2">
                    {values.map((value) => (
                      <div
                        key={value}
                        title={`${key}: ${value}`}
                        className="size-11 rounded-full"
                        style={graditar("hedy", { [key]: value })}
                      />
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </Section>

          <Section id="pinning" title="Pinning traits">
            <P>
              Pass a trait to pin it. A number fixes it for every seed. A list narrows it to those values and lets the
              seed pick one. Anything you leave out still comes from the seed, so avatars stay distinct while sharing a
              family look.
            </P>
            <Code code={PINNING} lang="ts" />
            <Demo className="flex-col !items-stretch">
              {(
                [
                  ["hue: 0.72", { hue: 0.72 }],
                  ["hue: [0.05, 0.58, 0.72]", { hue: [0.05, 0.58, 0.72] }],
                  ["tone: 0.2, highlight: 0", { tone: 0.2, highlight: 0 }],
                ] as [string, GraditarOptions][]
              ).map(([label, options]) => (
                <div key={label} className="flex items-center justify-between gap-4">
                  <span className="text-muted font-mono text-[11px]">{label}</span>
                  <div className="flex gap-2">
                    {PEOPLE.map((seed) => (
                      <div key={seed} className="size-9 rounded-full" style={graditar(seed, options)} />
                    ))}
                  </div>
                </div>
              ))}
            </Demo>
            <P>
              The{" "}
              <Link href="/editor" className="text-foreground underline underline-offset-4">
                editor
              </Link>{" "}
              lets you find these values by eye and copies the code for you.
            </P>
          </Section>

          <Section id="sizes" title="Sizes & shapes">
            <P>
              There is no size or radius option. The gradient fills whatever element you put it on, so size and shape
              are ordinary CSS: give the element a width, a height and a border radius. The same avatar stays sharp at
              any size.
            </P>
            <Demo>
              <Sample label="circle" size={84} style={graditar("hedy")} />
              <div className="flex flex-col items-center gap-2">
                <div style={{ width: 84, height: 84, borderRadius: 18, ...graditar("hedy") }} />
                <span className="text-muted font-mono text-[10px]">radius 18</span>
              </div>
              <div className="flex flex-col items-center gap-2">
                <div style={{ width: 84, height: 84, ...graditar("hedy") }} />
                <span className="text-muted font-mono text-[10px]">square</span>
              </div>
            </Demo>
            <Code code={SHAPES} />
            <Demo>
              {[24, 32, 48, 84, 160].map((size) => (
                <Sample key={size} label={`${size}px`} size={size} style={graditar("hedy")} />
              ))}
            </Demo>
          </Section>

          <Section id="beyond" title="Beyond avatars">
            <P>
              Nothing in the function knows it is drawing an avatar. It returns a background, so the same call gives a
              project its cover, a card its header or a page its backdrop. Seed it with the id of the thing, and that
              thing keeps its look everywhere it appears.
            </P>
            <Demo className="!items-stretch">
              {PROJECTS.map((project) => (
                <div key={project} className="border-border bg-background flex w-36 flex-col overflow-hidden rounded-xl border">
                  <div className="h-20" style={graditar(project)} />
                  <span className="text-muted px-3 py-2 font-mono text-[10px]">{project}</span>
                </div>
              ))}
            </Demo>
            <Code code={BEYOND} />
            <P>
              The{" "}
              <Link href="/examples" className="text-foreground underline underline-offset-4">
                examples
              </Link>{" "}
              page has more: icons, banners, labels, text and image slots.
            </P>
          </Section>

          <Section id="images" title="Images">
            <P>
              When you need a real image and not a background, use the SVG output. <C>graditarDataUri</C> gives a value
              for <C>img src</C>, and <C>graditarSvg</C> gives the markup. Both draw the same picture as the CSS.
            </P>
            <Code code={IMAGES} />
            <P>
              Most email clients and social cards do not display SVG. For those, turn the SVG into a PNG on your server
              with an image tool, and send that.
            </P>
          </Section>

          <Section id="server" title="Server rendering">
            <P>
              Graditar is a pure, synchronous function. It uses no canvas, no effect and no browser API, so it runs in
              React Server Components, in static builds and at the edge, and the avatar is in the HTML before any
              JavaScript loads.
            </P>
            <Code code={SERVER} />
            <P>
              It is cheap enough for long lists: hundreds of avatars resolve in a few milliseconds. Each one adds
              roughly 1.2 KB of inline style to the page before compression.
            </P>
          </Section>

          <Section id="stability" title="Stability">
            <P>
              A seed draws the same avatar for as long as you stay on the same major version. A snapshot test in the
              repository locks the output, and any change to it ships as a new major version with a higher{" "}
              <C>ALGORITHM_VERSION</C>, which the package exports.
            </P>
          </Section>

          <Section id="license" title="License">
            <P>
              Free to use under the{" "}
              <a
                href="https://github.com/parthgu/graditar/blob/main/LICENSE"
                target="_blank"
                rel="noreferrer"
                className="text-foreground underline underline-offset-4"
              >
                MIT license
              </a>
              , in commercial projects or otherwise.
            </P>
          </Section>
        </article>
      </div>
    </main>
  );
}
