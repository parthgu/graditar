import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";

export const metadata: Metadata = {
  title: "Privacy · Graditar",
  description: "What the Graditar site stores and sends, and what the library does with a seed.",
};

const LINK = "text-foreground underline underline-offset-4";

function C({ children }: { children: ReactNode }) {
  return <code className="bg-foreground/6 text-foreground rounded-md px-1.5 py-0.5 font-mono text-[12px]">{children}</code>;
}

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

function External({ href, children }: { href: string; children: ReactNode }) {
  return (
    <a href={href} target="_blank" rel="noreferrer" className={LINK}>
      {children}
    </a>
  );
}

export default function Privacy() {
  return (
    <main className="px-5 pt-32 pb-24">
      <div className="mx-auto max-w-[40rem]">
        <article className="flex flex-col gap-20">
          <header className="flex flex-col gap-4">
            <h1 className="text-3xl leading-[1.1] font-medium tracking-tight">Privacy</h1>
            <P>
              What this site keeps in your browser, what it sends, and what the library does with a seed. It describes
              the site as it is now and is not a legal document.
            </P>
          </header>

          <Section title="What the site stores">
            <P>
              One value: your choice of light or dark mode. Using the toggle in the site bar saves it in your
              browser&apos;s <C>localStorage</C> under the key <C>theme</C>, so the site opens the same way next time.
              It stays in your browser and is not sent anywhere.
            </P>
            <P>The site sets no cookies. It has no accounts and nothing to sign in to.</P>
          </Section>

          <Section title="What the site sends">
            <P>
              The site&apos;s code has no analytics, no tracking scripts and no embeds from other sites. The pages,
              scripts and fonts all come from the site itself, so opening a page makes no request to anyone else. The
              code is in the{" "}
              <External href="https://github.com/parthgu/graditar/tree/main/apps/site">public repository</External> if
              you want to check.
            </P>
            <P>
              As with any website, the hosting provider receives the usual details of each request, such as your IP
              address and browser, in order to serve the page.
            </P>
          </Section>

          <Section title="Seeds you type">
            <P>
              The seed boxes on the home page and in the{" "}
              <Link href="/editor" className={LINK}>
                editor
              </Link>{" "}
              draw the avatar in your browser. What you type there, and the traits you pin in the editor, are not
              stored and are not sent to the server. Copying puts the code on your clipboard, and downloading saves an
              SVG file made in your browser.
            </P>
            <P>
              There is one exception. On the home page, the &ldquo;Tune every trait in the editor&rdquo; link carries
              the seed you typed in its address, as <C>/editor?seed=ada</C>, so the editor opens on the same avatar. If
              you follow it, the seed is in the address bar and in your browser history, and like any address it is
              sent to the server whenever the page is loaded from it: on a reload, or when the link is shared and
              opened. Typing in the editor itself does not change the address. To try a seed you would not want in a
              link, such as a real email, type it in the editor.
            </P>
          </Section>

          <Section title="The library">
            <P>
              <C>graditar()</C> and the other functions take the seed you pass, hash it into a handful of numbers and
              return a CSS or SVG string. They store nothing, make no network request and use no browser API. The seed
              goes nowhere beyond the code that called the function.
            </P>
            <P>
              The output holds colours and positions, not the seed. The same seed always gives the same gradient,
              though, so someone who can guess a seed, such as an email address, can check the guess by drawing it. If
              that matters for your users, seed with an id that is not public.
            </P>
          </Section>

          <Section title="The avatar URL">
            <P>
              The site can also draw an avatar for a seed sent in an address, as <C>/api/v1/avatar.svg?seed=ada</C>,
              for places where the library cannot run. Unlike the library, this sends the seed to the server. When a
              page shows an avatar this way, the visitor&apos;s browser sends the seed in that address, along with the
              usual details of a request and, where the browser includes it, the address of the page showing the image.
            </P>
            <P>
              The site&apos;s code uses the seed only to draw the image and does not store it. The hosting provider may
              keep the address in its request logs. A seed can be an email address or a user id, so if you use the
              avatar URL, send an id that means nothing outside your own system.
            </P>
          </Section>

          <Section title="Questions">
            <P>
              Open an issue on <External href="https://github.com/parthgu/graditar/issues">GitHub</External>.
            </P>
          </Section>
        </article>
      </div>
    </main>
  );
}
