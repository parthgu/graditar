import type { Metadata } from "next";
import type { ReactNode } from "react";
import { Code } from "@/components/docs/Code";
import { Examples, type ExampleKey } from "@/components/Examples";

export const metadata: Metadata = {
  title: "Examples · Graditar",
  description: "Covers, icons, banners, text, labels and page backdrops, each drawn by Graditar from a seed.",
};

/** Keep lines near 32 characters so the code fits beside the copy button in narrow panels. */
const CODE: Record<ExampleKey, string> = {
  covers: `<div
  className="cover"
  style={graditar(project.id)}
/>`,
  icons: `<span style={graditar(team.id)}>
  {team.name[0]}
</span>`,
  art: `<img
  src={graditarDataUri(list.id)}
  alt=""
/>`,
  profile: `const look = graditar(user.id);

<div className="banner"
  style={look} />
<span className="avatar"
  style={look} />`,
  text: `<h1 style={{
  ...graditar(team.id, {
    highlight: 0,
  }),
  backgroundClip: "text",
  color: "transparent",
}}>
  {team.name}
</h1>`,
  labels: `<i
  className="dot"
  style={graditar(event.calendar)}
/>`,
  card: `<div
  className="pass"
  style={graditar(member.id)}
/>`,
  backdrop: `document.body.style.background =
  graditarCss(workspace.id);`,
};

export default function ExamplesPage() {
  const code = Object.fromEntries(
    Object.entries(CODE).map(([key, source]) => [key, <Code key={key} code={source} />]),
  ) as Record<ExampleKey, ReactNode>;
  return <Examples code={code} />;
}
