import type { Metadata } from "next";
import { EditorWorkspace } from "@/components/editor/EditorWorkspace";

export const metadata: Metadata = {
  title: "Editor — PaperCard",
  description:
    "Design your collage canvas and digital visiting card locally in your browser with no account required.",
};

export default function EditorPage() {
  return <EditorWorkspace />;
}
