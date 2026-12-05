import type { Prisma } from "@prisma/client";
import { DEMO_PAGE_HANDLE, DEMO_PAGE_ID, DEMO_PAGE_TITLE } from "@/data/demo-page";
import { db } from "@/lib/db";
import {
  findDevPageById,
  findDevUserById,
  readDevStore,
  updateDevStore,
  type DevVisitorSubmissionRecord,
  type SubmissionKindValue,
  type SubmissionStatusValue,
} from "@/lib/dev-store";
import { generateId } from "@/lib/id";

export interface ResolvedPageOwnerContact {
  pageId: string;
  handle: string;
  title: string;
  ownerEmail: string;
  ownerName: string | null;
}

export interface PublicGuestbookEntryDto {
  id: string;
  senderName: string | null;
  message: string;
  stamp: string | null;
  doodleStrokes: unknown | null;
  mediaRec: unknown | null;
  pinned: boolean;
  createdAt: string;
}

export interface InboxSubmissionDto {
  id: string;
  pageId: string;
  pageHandle: string;
  pageTitle: string;
  kind: SubmissionKindValue;
  status: SubmissionStatusValue;
  pinned: boolean;
  senderName: string | null;
  replyToEmail: string | null;
  subject: string | null;
  message: string;
  stamp: string | null;
  doodleStrokes: unknown | null;
  mediaRec: unknown | null;
  ipHash: string;
  isIpBlocked: boolean;
  createdAt: string;
  moderatedAt: string | null;
}

export type ModerationAction =
  | "APPROVE"
  | "REJECT"
  | "PIN"
  | "UNPIN"
  | "BLOCK_IP";

export async function pageExistsForSubmissions(pageId: string): Promise<boolean> {
  const owner = await resolvePageOwnerContact(pageId);
  return owner !== null;
}

/**
 * Resolves a page's owner email strictly inside server code.
 * Never pass the returned email to client components, API responses, or logs.
 */
export async function resolvePageOwnerContact(
  pageId: string,
): Promise<ResolvedPageOwnerContact | null> {
  if (!pageId.trim()) {
    return null;
  }

  if (process.env.DATABASE_URL) {
    try {
      const page = await db.page.findUnique({
        where: { id: pageId },
        select: {
          id: true,
          handle: true,
          title: true,
          user: {
            select: {
              email: true,
              name: true,
            },
          },
        },
      });
      if (page?.user?.email) {
        return {
          pageId: page.id,
          handle: page.handle,
          title: page.title,
          ownerEmail: page.user.email,
          ownerName: page.user.name,
        };
      }
    } catch {
      // Fall through to dev store / demo fallback.
    }
  }

  const devPage = findDevPageById(pageId);
  if (devPage) {
    const devUser = findDevUserById(devPage.userId);
    if (devUser?.email) {
      return {
        pageId: devPage.id,
        handle: devPage.handle,
        title: devPage.title,
        ownerEmail: devUser.email,
        ownerName: devUser.name,
      };
    }
  }

  if (pageId === DEMO_PAGE_ID) {
    return {
      pageId: DEMO_PAGE_ID,
      handle: DEMO_PAGE_HANDLE,
      title: DEMO_PAGE_TITLE,
      ownerEmail: "demo-owner@example.invalid",
      ownerName: "Mina Park",
    };
  }

  return null;
}

export async function isIpBlockedForPage(
  pageId: string,
  ipHash: string,
): Promise<boolean> {
  if (process.env.DATABASE_URL) {
    try {
      const blocked = await db.blockedIpHash.findUnique({
        where: {
          pageId_ipHash: {
            pageId,
            ipHash,
          },
        },
        select: { id: true },
      });
      return Boolean(blocked);
    } catch {
      // Fall through to dev store.
    }
  }

  const store = readDevStore();
  return store.blockedIpHashes.some(
    (entry) => entry.pageId === pageId && entry.ipHash === ipHash,
  );
}

export async function createVisitorSubmission(input: {
  pageId: string;
  kind: SubmissionKindValue;
  status?: SubmissionStatusValue;
  senderName?: string | null;
  replyToEmail?: string | null;
  subject?: string | null;
  message: string;
  stamp?: string | null;
  doodleStrokes?: unknown | null;
  mediaRec?: unknown | null;
  ipHash: string;
}): Promise<DevVisitorSubmissionRecord> {
  // Public guestbook creations must default to PENDING; only server code may override for direct-email audit copies.
  const status: SubmissionStatusValue =
    input.kind === "GUESTBOOK" ? "PENDING" : (input.status ?? "PENDING");

  if (process.env.DATABASE_URL) {
    try {
      const created = await db.visitorSubmission.create({
        data: {
          pageId: input.pageId,
          kind: input.kind,
          status,
          pinned: false,
          senderName: input.senderName ?? null,
          replyToEmail: input.replyToEmail ?? null,
          subject: input.subject ?? null,
          message: input.message,
          stamp: input.stamp ?? null,
          doodleStrokes:
            input.doodleStrokes !== undefined && input.doodleStrokes !== null
              ? (input.doodleStrokes as Prisma.InputJsonValue)
              : undefined,
          mediaRec:
            input.mediaRec !== undefined && input.mediaRec !== null
              ? (input.mediaRec as Prisma.InputJsonValue)
              : undefined,
          ipHash: input.ipHash,
        },
      });
      return {
        id: created.id,
        pageId: created.pageId,
        kind: created.kind,
        status: created.status,
        pinned: created.pinned,
        senderName: created.senderName,
        replyToEmail: created.replyToEmail,
        subject: created.subject,
        message: created.message,
        stamp: created.stamp,
        doodleStrokes: created.doodleStrokes,
        mediaRec: created.mediaRec,
        ipHash: created.ipHash,
        createdAt: created.createdAt.toISOString(),
        moderatedAt: created.moderatedAt ? created.moderatedAt.toISOString() : null,
      };
    } catch {
      // Fall through to dev store.
    }
  }

  return updateDevStore((store) => {
    const record: DevVisitorSubmissionRecord = {
      id: generateId("sub"),
      pageId: input.pageId,
      kind: input.kind,
      status,
      pinned: false,
      senderName: input.senderName ?? null,
      replyToEmail: input.replyToEmail ?? null,
      subject: input.subject ?? null,
      message: input.message,
      stamp: input.stamp ?? null,
      doodleStrokes: input.doodleStrokes ?? null,
      mediaRec: input.mediaRec ?? null,
      ipHash: input.ipHash,
      createdAt: new Date().toISOString(),
      moderatedAt: null,
    };
    store.visitorSubmissions.unshift(record);
    return { ...record };
  });
}

export async function recordEmailRelayLog(input: {
  pageId: string;
  ipHash: string;
  status: "SENT" | "BLOCKED" | "HONEYPOT" | "FAILED";
}): Promise<void> {
  if (!process.env.DATABASE_URL) {
    return;
  }
  try {
    await db.emailRelayLog.create({
      data: {
        pageId: input.pageId,
        ipHash: input.ipHash,
        status: input.status,
      },
    });
  } catch {
    // Non-fatal in local dev when DB is unavailable.
  }
}

export async function listApprovedGuestbookEntries(
  pageId: string,
  limit = 24,
): Promise<PublicGuestbookEntryDto[]> {
  const safeLimit = Math.max(1, Math.min(50, limit));

  if (process.env.DATABASE_URL) {
    try {
      const rows = await db.visitorSubmission.findMany({
        where: {
          pageId,
          kind: "GUESTBOOK",
          status: "APPROVED",
        },
        orderBy: [{ pinned: "desc" }, { createdAt: "desc" }],
        take: safeLimit,
        select: {
          id: true,
          senderName: true,
          message: true,
          stamp: true,
          doodleStrokes: true,
          mediaRec: true,
          pinned: true,
          createdAt: true,
        },
      });
      return rows.map((row) => ({
        id: row.id,
        senderName: row.senderName,
        message: row.message,
        stamp: row.stamp,
        doodleStrokes: row.doodleStrokes ?? null,
        mediaRec: row.mediaRec ?? null,
        pinned: row.pinned,
        createdAt: row.createdAt.toISOString(),
      }));
    } catch {
      // Fall through to dev store.
    }
  }

  const store = readDevStore();
  return store.visitorSubmissions
    .filter(
      (item) =>
        item.pageId === pageId &&
        item.kind === "GUESTBOOK" &&
        item.status === "APPROVED",
    )
    .sort((a, b) => {
      if (a.pinned !== b.pinned) {
        return a.pinned ? -1 : 1;
      }
      return b.createdAt.localeCompare(a.createdAt);
    })
    .slice(0, safeLimit)
    .map((item) => ({
      id: item.id,
      senderName: item.senderName,
      message: item.message,
      stamp: item.stamp,
      doodleStrokes: item.doodleStrokes,
      mediaRec: item.mediaRec,
      pinned: item.pinned,
      createdAt: item.createdAt,
    }));
}

export async function listInboxSubmissionsForOwner(options: {
  userId: string;
  status?: SubmissionStatusValue | "ALL";
  pageId?: string;
}): Promise<{
  submissions: InboxSubmissionDto[];
  counts: Record<"PENDING" | "APPROVED" | "REJECTED" | "ALL", number>;
  pages: Array<{ id: string; handle: string; title: string; isPublished: boolean }>;
}> {
  const statusFilter = options.status ?? "PENDING";

  if (process.env.DATABASE_URL) {
    try {
      const ownedPages = await db.page.findMany({
        where: { userId: options.userId },
        select: { id: true, handle: true, title: true, isPublished: true },
        orderBy: { updatedAt: "desc" },
      });

      const pageIds = ownedPages.map((p) => p.id);
      if (pageIds.length === 0) {
        return {
          submissions: [],
          counts: { PENDING: 0, APPROVED: 0, REJECTED: 0, ALL: 0 },
          pages: [],
        };
      }

      const targetPageIds =
        options.pageId && pageIds.includes(options.pageId)
          ? [options.pageId]
          : pageIds;

      const [allForCounts, rows, blocked] = await Promise.all([
        db.visitorSubmission.groupBy({
          by: ["status"],
          where: { pageId: { in: targetPageIds } },
          _count: { _all: true },
        }),
        db.visitorSubmission.findMany({
          where: {
            pageId: { in: targetPageIds },
            ...(statusFilter !== "ALL" ? { status: statusFilter } : {}),
          },
          include: {
            page: { select: { handle: true, title: true } },
          },
          orderBy: [{ pinned: "desc" }, { createdAt: "desc" }],
          take: 200,
        }),
        db.blockedIpHash.findMany({
          where: { pageId: { in: targetPageIds } },
          select: { pageId: true, ipHash: true },
        }),
      ]);

      const blockedSet = new Set(blocked.map((b) => `${b.pageId}:${b.ipHash}`));
      const counts = { PENDING: 0, APPROVED: 0, REJECTED: 0, ALL: 0 };
      for (const bucket of allForCounts) {
        counts[bucket.status] = bucket._count._all;
        counts.ALL += bucket._count._all;
      }

      return {
        pages: ownedPages,
        counts,
        submissions: rows.map((row) => ({
          id: row.id,
          pageId: row.pageId,
          pageHandle: row.page.handle,
          pageTitle: row.page.title,
          kind: row.kind,
          status: row.status,
          pinned: row.pinned,
          senderName: row.senderName,
          replyToEmail: row.replyToEmail,
          subject: row.subject,
          message: row.message,
          stamp: row.stamp,
          doodleStrokes: row.doodleStrokes ?? null,
          mediaRec: row.mediaRec ?? null,
          ipHash: row.ipHash,
          isIpBlocked: blockedSet.has(`${row.pageId}:${row.ipHash}`),
          createdAt: row.createdAt.toISOString(),
          moderatedAt: row.moderatedAt ? row.moderatedAt.toISOString() : null,
        })),
      };
    } catch {
      // Fall through to dev store.
    }
  }

  const store = readDevStore();
  const ownedPages = store.pages
    .filter((p) => p.userId === options.userId)
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  const pageMap = new Map(ownedPages.map((p) => [p.id, p]));
  const targetPageIds = new Set(
    options.pageId && pageMap.has(options.pageId)
      ? [options.pageId]
      : ownedPages.map((p) => p.id),
  );
  const blockedSet = new Set(
    store.blockedIpHashes
      .filter((b) => targetPageIds.has(b.pageId))
      .map((b) => `${b.pageId}:${b.ipHash}`),
  );

  const matchingForPage = store.visitorSubmissions.filter((item) =>
    targetPageIds.has(item.pageId),
  );

  const counts = {
    PENDING: matchingForPage.filter((i) => i.status === "PENDING").length,
    APPROVED: matchingForPage.filter((i) => i.status === "APPROVED").length,
    REJECTED: matchingForPage.filter((i) => i.status === "REJECTED").length,
    ALL: matchingForPage.length,
  };

  const filtered = matchingForPage
    .filter((item) => statusFilter === "ALL" || item.status === statusFilter)
    .sort((a, b) => {
      if (a.pinned !== b.pinned) {
        return a.pinned ? -1 : 1;
      }
      return b.createdAt.localeCompare(a.createdAt);
    })
    .slice(0, 200)
    .map((item) => {
      const page = pageMap.get(item.pageId);
      return {
        id: item.id,
        pageId: item.pageId,
        pageHandle: page?.handle ?? "unknown",
        pageTitle: page?.title ?? "Untitled Page",
        kind: item.kind,
        status: item.status,
        pinned: item.pinned,
        senderName: item.senderName,
        replyToEmail: item.replyToEmail,
        subject: item.subject,
        message: item.message,
        stamp: item.stamp,
        doodleStrokes: item.doodleStrokes,
        mediaRec: item.mediaRec,
        ipHash: item.ipHash,
        isIpBlocked: blockedSet.has(`${item.pageId}:${item.ipHash}`),
        createdAt: item.createdAt,
        moderatedAt: item.moderatedAt,
      };
    });

  return {
    pages: ownedPages.map((p) => ({
      id: p.id,
      handle: p.handle,
      title: p.title,
      isPublished: p.isPublished,
    })),
    counts,
    submissions: filtered,
  };
}

export async function moderateSubmissionForOwner(options: {
  submissionId: string;
  userId: string;
  action: ModerationAction;
}): Promise<
  | { ok: true; submission: InboxSubmissionDto }
  | { ok: false; code: "NOT_FOUND" | "FORBIDDEN" }
> {
  const { submissionId, userId, action } = options;

  if (process.env.DATABASE_URL) {
    try {
      const existing = await db.visitorSubmission.findUnique({
        where: { id: submissionId },
        include: {
          page: { select: { id: true, userId: true, handle: true, title: true } },
        },
      });

      if (!existing) {
        return { ok: false, code: "NOT_FOUND" };
      }
      if (existing.page.userId !== userId) {
        return { ok: false, code: "FORBIDDEN" };
      }

      const now = new Date();
      let updated = existing;

      if (action === "APPROVE") {
        updated = await db.visitorSubmission.update({
          where: { id: submissionId },
          data: { status: "APPROVED", moderatedAt: now },
          include: {
            page: { select: { id: true, userId: true, handle: true, title: true } },
          },
        });
      } else if (action === "REJECT") {
        updated = await db.visitorSubmission.update({
          where: { id: submissionId },
          data: { status: "REJECTED", pinned: false, moderatedAt: now },
          include: {
            page: { select: { id: true, userId: true, handle: true, title: true } },
          },
        });
      } else if (action === "PIN" || action === "UNPIN") {
        updated = await db.visitorSubmission.update({
          where: { id: submissionId },
          data: { pinned: action === "PIN" },
          include: {
            page: { select: { id: true, userId: true, handle: true, title: true } },
          },
        });
      } else if (action === "BLOCK_IP") {
        await db.blockedIpHash.upsert({
          where: {
            pageId_ipHash: {
              pageId: existing.pageId,
              ipHash: existing.ipHash,
            },
          },
          update: {},
          create: {
            pageId: existing.pageId,
            ipHash: existing.ipHash,
            reason: "Blocked from owner inbox",
          },
        });
        updated = await db.visitorSubmission.update({
          where: { id: submissionId },
          data: { status: "REJECTED", pinned: false, moderatedAt: now },
          include: {
            page: { select: { id: true, userId: true, handle: true, title: true } },
          },
        });
      }

      const blocked = await db.blockedIpHash.findUnique({
        where: {
          pageId_ipHash: {
            pageId: updated.pageId,
            ipHash: updated.ipHash,
          },
        },
        select: { id: true },
      });

      return {
        ok: true,
        submission: {
          id: updated.id,
          pageId: updated.pageId,
          pageHandle: updated.page.handle,
          pageTitle: updated.page.title,
          kind: updated.kind,
          status: updated.status,
          pinned: updated.pinned,
          senderName: updated.senderName,
          replyToEmail: updated.replyToEmail,
          subject: updated.subject,
          message: updated.message,
          stamp: updated.stamp,
          doodleStrokes: updated.doodleStrokes ?? null,
          mediaRec: updated.mediaRec ?? null,
          ipHash: updated.ipHash,
          isIpBlocked: Boolean(blocked),
          createdAt: updated.createdAt.toISOString(),
          moderatedAt: updated.moderatedAt ? updated.moderatedAt.toISOString() : null,
        },
      };
    } catch {
      // Fall through to dev store.
    }
  }

  return updateDevStore((store) => {
    const existing = store.visitorSubmissions.find((s) => s.id === submissionId);
    if (!existing) {
      return { ok: false as const, code: "NOT_FOUND" as const };
    }
    const page = store.pages.find((p) => p.id === existing.pageId);
    if (!page || page.userId !== userId) {
      return { ok: false as const, code: "FORBIDDEN" as const };
    }

    const now = new Date().toISOString();
    if (action === "APPROVE") {
      existing.status = "APPROVED";
      existing.moderatedAt = now;
    } else if (action === "REJECT") {
      existing.status = "REJECTED";
      existing.pinned = false;
      existing.moderatedAt = now;
    } else if (action === "PIN") {
      existing.pinned = true;
    } else if (action === "UNPIN") {
      existing.pinned = false;
    } else if (action === "BLOCK_IP") {
      const alreadyBlocked = store.blockedIpHashes.some(
        (b) => b.pageId === existing.pageId && b.ipHash === existing.ipHash,
      );
      if (!alreadyBlocked) {
        store.blockedIpHashes.push({
          id: generateId("blk"),
          pageId: existing.pageId,
          ipHash: existing.ipHash,
          reason: "Blocked from owner inbox",
          createdAt: now,
        });
      }
      existing.status = "REJECTED";
      existing.pinned = false;
      existing.moderatedAt = now;
    }

    const isIpBlocked = store.blockedIpHashes.some(
      (b) => b.pageId === existing.pageId && b.ipHash === existing.ipHash,
    );

    return {
      ok: true as const,
      submission: {
        id: existing.id,
        pageId: existing.pageId,
        pageHandle: page.handle,
        pageTitle: page.title,
        kind: existing.kind,
        status: existing.status,
        pinned: existing.pinned,
        senderName: existing.senderName,
        replyToEmail: existing.replyToEmail,
        subject: existing.subject,
        message: existing.message,
        stamp: existing.stamp,
        doodleStrokes: existing.doodleStrokes,
        mediaRec: existing.mediaRec,
        ipHash: existing.ipHash,
        isIpBlocked,
        createdAt: existing.createdAt,
        moderatedAt: existing.moderatedAt,
      },
    };
  });
}
