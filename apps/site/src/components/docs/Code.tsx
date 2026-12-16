import { codeToHtml } from "shiki";
import { CopyButton } from "@/components/CopyButton";

/** A highlighted code block. Highlighting happens on the server, so no highlighter ships to the browser. */
export async function Code({ code, lang = "tsx" }: { code: string; lang?: "tsx" | "ts" | "bash" | "css" }) {
  const html = await codeToHtml(code, {
    lang,
    themes: { light: "github-light-default", dark: "github-dark-default" },
    defaultColor: false,
  });
  return (
    <div className="bg-surface relative rounded-2xl">
      <div dangerouslySetInnerHTML={{ __html: html }} />
      <CopyButton text={code} label="Copy code" className="text-muted absolute top-2 right-2" />
    </div>
  );
}
