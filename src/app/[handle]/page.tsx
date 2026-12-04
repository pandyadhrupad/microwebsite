import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PageRenderer } from "@/components/renderer/PageRenderer";
import { getPublicPageByHandle } from "@/lib/pages";
import { LayoutModeSchema, type LayoutMode } from "@/widgets/schema";

interface PublicHandlePageProps {
  params: Promise<{ handle: string }>;
  searchParams: Promise<{ mode?: string }>;
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ handle: string }>;
}): Promise<Metadata> {
  const { handle } = await params;
  const page = await getPublicPageByHandle(handle);

  if (!page) {
    return {
      title: "Page Not Found — PaperCard",
    };
  }

  return {
    title: `${page.document.profile.displayName} (@${page.handle}) — PaperCard`,
    description: page.document.profile.tagline ?? page.title,
  };
}

export default async function PublicHandlePage({
  params,
  searchParams,
}: PublicHandlePageProps) {
  const { handle } = await params;
  const query = await searchParams;
  const page = await getPublicPageByHandle(handle);

  if (!page) {
    notFound();
  }

  const parsedMode = LayoutModeSchema.safeParse(query.mode);
  const activeMode: LayoutMode = parsedMode.success
    ? parsedMode.data
    : page.document.mode;

  return (
    <PageRenderer
      pageId={page.id}
      handle={page.handle}
      document={page.document}
      activeMode={activeMode}
    />
  );
}
