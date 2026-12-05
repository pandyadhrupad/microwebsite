import type { Metadata } from "next";
import { Suspense } from "react";
import { DraftPreviewClient } from "@/components/editor/DraftPreviewClient";

export const metadata: Metadata = {
  title: "Draft Preview — PaperCard",
  description:
    "Full-page public preview of your locally saved PaperCard micro-website draft.",
};

export default function DraftPreviewPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[#FAF6EE] text-sm text-stone-600">
          Loading draft preview…
        </div>
      }
    >
      <DraftPreviewClient />
    </Suspense>
  );
}
