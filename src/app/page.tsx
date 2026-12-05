import Link from "next/link";
import { ArrowRight, LayoutGrid, Pencil, Sparkles } from "lucide-react";

export default function HomePage() {
  return (
    <div className="min-h-screen bg-[#FAF6EE] px-6 py-16 text-[#1F1B18]">
      <main className="mx-auto flex max-w-3xl flex-col gap-8">
        <div className="inline-flex w-fit items-center gap-2 rounded-full border border-[#E4DAC7] bg-[#FFFDF8] px-3.5 py-1 text-xs font-semibold uppercase tracking-wider text-[#6B6157]">
          <span>Local-First Studio</span>
        </div>

        <div className="flex flex-col gap-4">
          <h1 className="m-0 text-4xl font-bold tracking-tight sm:text-5xl">
            Scrapbook collage meets interactive digital visiting card.
          </h1>
          <p className="m-0 max-w-2xl text-lg leading-relaxed text-[#6B6157]">
            Every page is backed by a single Zod-validated document supporting both
            free-form Canvas positioning and structured Bento visiting-card grids.
          </p>
        </div>

        <div className="flex flex-wrap gap-3">
          <Link
            href="/editor"
            className="inline-flex items-center gap-2 rounded-full border border-[#1F1B18] bg-[#D95D39] px-5 py-2.5 text-sm font-semibold text-[#FFFDF8] no-underline shadow-[3px_3px_0px_0px_#1F1B18] transition-transform hover:-translate-y-0.5"
          >
            <Pencil className="h-4 w-4" />
            <span>Open Studio Editor</span>
            <ArrowRight className="h-4 w-4" />
          </Link>

          <Link
            href="/demo?mode=canvas"
            className="inline-flex items-center gap-2 rounded-full border border-[#1F1B18] bg-[#FFFDF8] px-5 py-2.5 text-sm font-semibold text-[#1F1B18] no-underline shadow-[3px_3px_0px_0px_#1F1B18] transition-transform hover:-translate-y-0.5"
          >
            <Sparkles className="h-4 w-4" />
            <span>Static Demo (Canvas)</span>
          </Link>

          <Link
            href="/demo?mode=bento"
            className="inline-flex items-center gap-2 rounded-full border border-[#1F1B18] bg-[#FFFDF8] px-5 py-2.5 text-sm font-semibold text-[#1F1B18] no-underline shadow-[3px_3px_0px_0px_#1F1B18] transition-transform hover:-translate-y-0.5"
          >
            <LayoutGrid className="h-4 w-4" />
            <span>Static Demo (Bento Card)</span>
          </Link>
        </div>
      </main>
    </div>
  );
}
