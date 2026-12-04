import { db } from "@/lib/db";
import {
  DEMO_PAGE_DOCUMENT,
  DEMO_PAGE_HANDLE,
  DEMO_PAGE_ID,
  DEMO_PAGE_TITLE,
} from "@/data/demo-page";
import { PageDocumentSchema, type PageDocument } from "@/widgets/registry";

export interface PublicPagePayload {
  id: string;
  handle: string;
  title: string;
  publishedAt: string | null;
  source: "database" | "seed-fallback";
  document: PageDocument;
}

const HANDLE_REGEX = /^[a-z0-9](?:[a-z0-9-]{1,30}[a-z0-9])?$/;

export function normalizeHandle(rawHandle: string): string {
  return rawHandle.trim().toLowerCase();
}

export function isValidHandleFormat(handle: string): boolean {
  return HANDLE_REGEX.test(handle);
}

/**
 * Resolves a published public page by handle.
 * Never selects or returns userId, User, or any owner email field.
 */
export async function getPublicPageByHandle(
  rawHandle: string,
): Promise<PublicPagePayload | null> {
  const handle = normalizeHandle(rawHandle);
  if (!isValidHandleFormat(handle)) {
    return null;
  }

  if (process.env.DATABASE_URL) {
    try {
      const record = await db.page.findFirst({
        where: {
          handle,
          isPublished: true,
        },
        select: {
          id: true,
          handle: true,
          title: true,
          publishedJson: true,
          publishedAt: true,
        },
      });

      if (record?.publishedJson) {
        const parsed = PageDocumentSchema.safeParse(record.publishedJson);
        if (parsed.success) {
          return {
            id: record.id,
            handle: record.handle,
            title: record.title,
            publishedAt: record.publishedAt
              ? record.publishedAt.toISOString()
              : null,
            source: "database",
            document: parsed.data,
          };
        }
      }
    } catch {
      // Fall through to demo fallback only when handle === "demo".
    }
  }

  if (handle === DEMO_PAGE_HANDLE) {
    return {
      id: DEMO_PAGE_ID,
      handle: DEMO_PAGE_HANDLE,
      title: DEMO_PAGE_TITLE,
      publishedAt: null,
      source: "seed-fallback",
      document: DEMO_PAGE_DOCUMENT,
    };
  }

  return null;
}
