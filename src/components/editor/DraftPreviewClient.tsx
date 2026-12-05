"use client";

import { ArrowLeft, ExternalLink } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { PageRenderer } from "@/components/renderer/PageRenderer";
import { cloneTemplateDocument } from "@/data/templates";
import { loadDraftFromStorage } from "@/lib/editor-storage";
import type { PageDocument } from "@/widgets/registry";
import { LayoutModeSchema, type LayoutMode } from "@/widgets/schema";

export function DraftPreviewClient() {
  const searchParams = useSearchParams();
  const [document, setDocument] = useState<PageDocument>(() =>
    cloneTemplateDocument("scrapbook-collage"),
  );
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    const loaded = loadDraftFromStorage("scrapbook-collage");
    setDocument(loaded.document);
    setHydrated(true);
  }, []);

  const parsedMode = LayoutModeSchema.safeParse(searchParams.get("mode"));
  const activeMode: LayoutMode = parsedMode.success
    ? parsedMode.data
    : document.mode;

  return (
    <div className="min-h-screen">
      <div className="sticky top-0 z-50 flex flex-wrap items-center justify-between gap-2 border-b border-stone-200 bg-white/95 px-4 py-2 text-xs text-stone-700 backdrop-blur-sm">
        <div className="flex items-center gap-2.5">
          <Link
            href="/editor"
            className="inline-flex items-center gap-1.5 rounded-full border border-stone-200 bg-stone-50 px-3 py-1 font-semibold text-stone-900 no-underline hover:bg-stone-100"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back to Editor</span>
          </Link>
          <span className="font-medium text-stone-500">
            {hydrated
              ? "Live preview of your localStorage draft"
              : "Loading local draft…"}
          </span>
        </div>

        <Link
          href="/demo"
          className="inline-flex items-center gap-1 font-medium text-stone-600 no-underline hover:text-stone-900"
        >
          <span>Static Template Demo (/demo)</span>
          <ExternalLink className="h-3 w-3" />
        </Link>
      </div>

      <PageRenderer
        pageId="editor-draft"
        handle="draft"
        document={document}
        activeMode={activeMode}
        modeBasePath="/preview"
      />
    </div>
  );
}
