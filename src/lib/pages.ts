import type { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import {
  DEMO_PAGE_DOCUMENT,
  DEMO_PAGE_HANDLE,
  DEMO_PAGE_ID,
  DEMO_PAGE_TITLE,
} from "@/data/demo-page";
import {
  findDevPageByHandle,
  readDevStore,
  updateDevStore,
} from "@/lib/dev-store";
import { generateId } from "@/lib/id";
import {
  PageDocumentSchema,
  trimPageDocumentTextFields,
  type PageDocument,
} from "@/widgets/registry";

export interface PublicPagePayload {
  id: string;
  handle: string;
  title: string;
  publishedAt: string | null;
  source: "database" | "dev-store" | "seed-fallback";
  document: PageDocument;
}

export interface OwnedPageSummary {
  id: string;
  handle: string;
  title: string;
  isPublished: boolean;
  publishedAt: string | null;
}

const HANDLE_REGEX = /^[a-z0-9](?:[a-z0-9-]{1,30}[a-z0-9])?$/;

const RESERVED_HANDLES = new Set([
  "editor",
  "preview",
  "api",
  "login",
  "logout",
  "auth",
  "dashboard",
  "inbox",
  "settings",
  "admin",
  "_next",
  "favicon.ico",
  "robots.txt",
  "sitemap.xml",
]);

export function normalizeHandle(rawHandle: string): string {
  return rawHandle.trim().toLowerCase();
}

export function isValidHandleFormat(handle: string): boolean {
  return HANDLE_REGEX.test(handle);
}

export function isReservedHandle(handle: string): boolean {
  return RESERVED_HANDLES.has(normalizeHandle(handle));
}

export async function checkHandleAvailability(
  rawHandle: string,
  currentUserId?: string | null,
): Promise<{
  handle: string;
  available: boolean;
  ownedByCurrentUser: boolean;
  reason?: string;
}> {
  const handle = normalizeHandle(rawHandle);
  if (!isValidHandleFormat(handle)) {
    return {
      handle,
      available: false,
      ownedByCurrentUser: false,
      reason:
        "Handle must be 3–32 characters using lowercase letters, numbers, and hyphens.",
    };
  }

  if (isReservedHandle(handle)) {
    return {
      handle,
      available: false,
      ownedByCurrentUser: false,
      reason: "That handle is reserved by the platform.",
    };
  }

  if (process.env.DATABASE_URL) {
    try {
      const existing = await db.page.findUnique({
        where: { handle },
        select: { userId: true },
      });
      if (!existing) {
        return { handle, available: true, ownedByCurrentUser: false };
      }
      if (currentUserId && existing.userId === currentUserId) {
        return { handle, available: true, ownedByCurrentUser: true };
      }
      return {
        handle,
        available: false,
        ownedByCurrentUser: false,
        reason: "That handle is already claimed.",
      };
    } catch {
      // Fall through to dev store.
    }
  }

  const devExisting = findDevPageByHandle(handle);
  if (!devExisting) {
    return { handle, available: true, ownedByCurrentUser: false };
  }
  if (currentUserId && devExisting.userId === currentUserId) {
    return { handle, available: true, ownedByCurrentUser: true };
  }
  return {
    handle,
    available: false,
    ownedByCurrentUser: false,
    reason: "That handle is already claimed.",
  };
}

export async function listPagesForUser(
  userId: string,
): Promise<OwnedPageSummary[]> {
  if (process.env.DATABASE_URL) {
    try {
      const rows = await db.page.findMany({
        where: { userId },
        select: {
          id: true,
          handle: true,
          title: true,
          isPublished: true,
          publishedAt: true,
        },
        orderBy: { updatedAt: "desc" },
      });
      return rows.map((row) => ({
        id: row.id,
        handle: row.handle,
        title: row.title,
        isPublished: row.isPublished,
        publishedAt: row.publishedAt ? row.publishedAt.toISOString() : null,
      }));
    } catch {
      // Fall through to dev store.
    }
  }

  const store = readDevStore();
  return store.pages
    .filter((page) => page.userId === userId)
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
    .map((page) => ({
      id: page.id,
      handle: page.handle,
      title: page.title,
      isPublished: page.isPublished,
      publishedAt: page.publishedAt,
    }));
}

export async function publishPageForUser(input: {
  userId: string;
  handle: string;
  title?: string;
  document: PageDocument;
}): Promise<
  | { ok: true; page: OwnedPageSummary }
  | { ok: false; status: number; error: string }
> {
  const handle = normalizeHandle(input.handle);
  const preParsedDoc = PageDocumentSchema.safeParse(input.document);
  if (!preParsedDoc.success) {
    return {
      ok: false,
      status: 400,
      error: "Page document failed schema validation.",
    };
  }
  const parsedDoc = PageDocumentSchema.safeParse(
    trimPageDocumentTextFields(preParsedDoc.data),
  );
  if (!parsedDoc.success) {
    return {
      ok: false,
      status: 400,
      error: "Page document failed schema validation.",
    };
  }

  const availability = await checkHandleAvailability(handle, input.userId);
  if (!availability.available) {
    return {
      ok: false,
      status: availability.reason?.includes("claimed") ? 409 : 400,
      error: availability.reason ?? "Invalid or unavailable handle.",
    };
  }

  const resolvedTitle =
    input.title?.trim() ||
    parsedDoc.data.profile.displayName ||
    `@${handle}`;

  if (process.env.DATABASE_URL) {
    try {
      const now = new Date();
      const jsonDoc = parsedDoc.data as unknown as Prisma.InputJsonValue;
      const existing = await db.page.findUnique({
        where: { handle },
        select: { id: true, userId: true },
      });

      if (existing && existing.userId !== input.userId) {
        return {
          ok: false,
          status: 409,
          error: "That handle is already claimed.",
        };
      }

      const saved = existing
        ? await db.page.update({
            where: { id: existing.id },
            data: {
              title: resolvedTitle,
              draftJson: jsonDoc,
              publishedJson: jsonDoc,
              isPublished: true,
              publishedAt: now,
            },
            select: {
              id: true,
              handle: true,
              title: true,
              isPublished: true,
              publishedAt: true,
            },
          })
        : await db.page.create({
            data: {
              handle,
              userId: input.userId,
              title: resolvedTitle,
              draftJson: jsonDoc,
              publishedJson: jsonDoc,
              isPublished: true,
              publishedAt: now,
            },
            select: {
              id: true,
              handle: true,
              title: true,
              isPublished: true,
              publishedAt: true,
            },
          });

      return {
        ok: true,
        page: {
          id: saved.id,
          handle: saved.handle,
          title: saved.title,
          isPublished: saved.isPublished,
          publishedAt: saved.publishedAt ? saved.publishedAt.toISOString() : null,
        },
      };
    } catch {
      // Fall through to dev store.
    }
  }

  return updateDevStore((store) => {
    const existing = store.pages.find((p) => p.handle === handle);
    if (existing && existing.userId !== input.userId) {
      return {
        ok: false as const,
        status: 409,
        error: "That handle is already claimed.",
      };
    }

    const now = new Date().toISOString();
    const clonedDoc = structuredClone(parsedDoc.data);

    if (existing) {
      existing.title = resolvedTitle;
      existing.draftJson = clonedDoc;
      existing.publishedJson = clonedDoc;
      existing.isPublished = true;
      existing.publishedAt = now;
      existing.updatedAt = now;
      return {
        ok: true as const,
        page: {
          id: existing.id,
          handle: existing.handle,
          title: existing.title,
          isPublished: existing.isPublished,
          publishedAt: existing.publishedAt,
        },
      };
    }

    const createdId = generateId("page");
    store.pages.push({
      id: createdId,
      handle,
      userId: input.userId,
      title: resolvedTitle,
      draftJson: clonedDoc,
      publishedJson: clonedDoc,
      isPublished: true,
      publishedAt: now,
      createdAt: now,
      updatedAt: now,
    });

    return {
      ok: true as const,
      page: {
        id: createdId,
        handle,
        title: resolvedTitle,
        isPublished: true,
        publishedAt: now,
      },
    };
  });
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
      // Fall through to dev store / demo fallback.
    }
  } else {
    const devRecord = findDevPageByHandle(handle);
    if (devRecord?.isPublished && devRecord.publishedJson) {
      const parsed = PageDocumentSchema.safeParse(devRecord.publishedJson);
      if (parsed.success) {
        return {
          id: devRecord.id,
          handle: devRecord.handle,
          title: devRecord.title,
          publishedAt: devRecord.publishedAt,
          source: "dev-store",
          document: parsed.data,
        };
      }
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
