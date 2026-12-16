import type { Metadata } from "next";
import { Editor } from "@/components/Editor";

export const metadata: Metadata = {
  title: "Editor · Graditar",
  description: "Tune a gradient avatar, pin the traits you care about and copy the code.",
};

export default function EditorPage() {
  return <Editor />;
}
