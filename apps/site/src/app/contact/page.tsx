import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";

export const metadata: Metadata = {
  title: "Contact · Graditar",
  description: "Where to report a bug, ask a question or make a request about Graditar.",
};

const REPO = "https://github.com/parthgu/graditar";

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

function A({ href, children }: { href: string; children: ReactNode }) {
  return (
    <a href={href} target="_blank" rel="noreferrer" className="text-foreground underline underline-offset-4">
      {children}
    </a>
  );
}

export default function Contact() {
  return (
    <main className="px-5 pt-32 pb-24">
      <div className="mx-auto max-w-[40rem]">
        <article className="flex flex-col gap-20">
          <header className="flex flex-col gap-4">
            <h1 className="text-3xl leading-[1.1] font-medium tracking-tight">Contact</h1>
            <P>
              Graditar has one contact channel, and it is public: the issues on its GitHub repository. Bugs, questions
              and requests all go there.
            </P>
          </header>

          <Section title="Issues">
            <P>
              To report a bug, ask a question or request something, <A href={`${REPO}/issues/new`}>open an issue</A>.
              Look through the <A href={`${REPO}/issues`}>existing issues</A> first, in case yours is already there.
            </P>
            <P>
              If the question is about how to use the library, the{" "}
              <Link href="/docs" className="text-foreground underline underline-offset-4">
                docs
              </Link>{" "}
              may already answer it.
            </P>
          </Section>

          <Section title="Bug reports">
            <P>
              Include the seed, the options you passed, what you saw and which browser you saw it in. A screenshot
              helps.
            </P>
            <P>
              The same seed and options always draw the same avatar, so with those the report can be reproduced exactly.
              The browser matters because the gradient is plain CSS or SVG, and the browser draws it.
            </P>
          </Section>

          <Section title="Source">
            <P>
              The code for the library and for this site, and the history of both, is in the{" "}
              <A href={REPO}>repository</A>.
            </P>
          </Section>
        </article>
      </div>
    </main>
  );
}
