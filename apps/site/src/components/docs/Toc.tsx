"use client";

import { useEffect, useState } from "react";

/** The list of sections beside the page. It marks the one being read. */
export function Toc({ sections }: { sections: { id: string; title: string }[] }) {
  const [active, setActive] = useState(sections[0]?.id);

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries.filter((entry) => entry.isIntersecting);
        if (visible[0]) setActive(visible[0].target.id);
      },
      // A section counts as current while its top is in the upper third of the window.
      { rootMargin: "-15% 0px -65% 0px" },
    );
    for (const { id } of sections) {
      const el = document.getElementById(id);
      if (el) observer.observe(el);
    }
    return () => observer.disconnect();
  }, [sections]);

  return (
    <nav aria-label="On this page" className="sticky top-28 flex flex-col gap-2 text-sm">
      {sections.map(({ id, title }) => (
        <a
          key={id}
          href={`#${id}`}
          aria-current={active === id ? "location" : undefined}
          className={active === id ? "text-foreground" : "text-muted/70 hover:text-foreground transition-colors"}
        >
          {title}
        </a>
      ))}
    </nav>
  );
}
