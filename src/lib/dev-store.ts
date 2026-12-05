import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import {
  DEMO_PAGE_DOCUMENT,
  DEMO_PAGE_HANDLE,
  DEMO_PAGE_ID,
  DEMO_PAGE_TITLE,
} from "@/data/demo-page";
import { generateId } from "@/lib/id";
import type { PageDocument } from "@/widgets/registry";

export interface DevUserRecord {
  id: string;
  email: string;
  name: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface DevPageRecord {
  id: string;
  handle: string;
  userId: string;
  title: string;
  draftJson: PageDocument | null;
  publishedJson: PageDocument | null;
  isPublished: boolean;
  publishedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export type SubmissionKindValue = "DIRECT_EMAIL" | "GUESTBOOK";
export type SubmissionStatusValue = "PENDING" | "APPROVED" | "REJECTED";

export interface DevVisitorSubmissionRecord {
  id: string;
  pageId: string;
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
  createdAt: string;
  moderatedAt: string | null;
}

export interface DevBlockedIpHashRecord {
  id: string;
  pageId: string;
  ipHash: string;
  reason: string | null;
  createdAt: string;
}

export interface DevRateLimitBucketRecord {
  key: string;
  count: number;
  windowStart: number;
  expiresAt: number;
}

export interface DevStoreSnapshot {
  users: DevUserRecord[];
  pages: DevPageRecord[];
  visitorSubmissions: DevVisitorSubmissionRecord[];
  blockedIpHashes: DevBlockedIpHashRecord[];
  rateLimits: Record<string, DevRateLimitBucketRecord>;
}

const DEMO_USER_ID = "demo-user-v1";
const DEMO_OWNER_EMAIL = "demo-owner@example.invalid";

function getStoreFilePath(): string {
  return (
    process.env.PAPERCARD_DEV_STORE_PATH ??
    path.join(os.tmpdir(), "papercard-dev-store.json")
  );
}

function createInitialStore(): DevStoreSnapshot {
  const now = new Date().toISOString();
  const earlier = new Date(Date.now() - 1000 * 60 * 60 * 3).toISOString();
  const oldest = new Date(Date.now() - 1000 * 60 * 60 * 24).toISOString();

  return {
    users: [
      {
        id: DEMO_USER_ID,
        email: DEMO_OWNER_EMAIL,
        name: "Mina Park",
        createdAt: oldest,
        updatedAt: oldest,
      },
    ],
    pages: [
      {
        id: DEMO_PAGE_ID,
        handle: DEMO_PAGE_HANDLE,
        userId: DEMO_USER_ID,
        title: DEMO_PAGE_TITLE,
        draftJson: structuredClone(DEMO_PAGE_DOCUMENT),
        publishedJson: structuredClone(DEMO_PAGE_DOCUMENT),
        isPublished: true,
        publishedAt: oldest,
        createdAt: oldest,
        updatedAt: now,
      },
    ],
    visitorSubmissions: [
      {
        id: "demo-gb-approved-1",
        pageId: DEMO_PAGE_ID,
        kind: "GUESTBOOK",
        status: "APPROVED",
        pinned: true,
        senderName: "Kai",
        replyToEmail: null,
        subject: null,
        message: "Love the tactile paper texture, stickers, and 3D flip card!",
        stamp: "✨",
        doodleStrokes: {
          width: 320,
          height: 160,
          strokes: [
            {
              color: "#D95D39",
              size: 4,
              points: [
                { x: 40, y: 110 },
                { x: 78, y: 46 },
                { x: 118, y: 112 },
                { x: 158, y: 54 },
                { x: 204, y: 98 },
                { x: 260, y: 62 },
              ],
            },
          ],
        },
        mediaRec: {
          mediaType: "anime",
          title: "Frieren: Beyond Journey's End",
          creatorOrYear: "2023",
        },
        ipHash: "seeded-demo-approved",
        createdAt: earlier,
        moderatedAt: earlier,
      },
      {
        id: "demo-gb-pending-1",
        pageId: DEMO_PAGE_ID,
        kind: "GUESTBOOK",
        status: "PENDING",
        pinned: false,
        senderName: "Sora",
        replyToEmail: null,
        subject: null,
        message: "Pending moderation entry — hidden from public view until approved.",
        stamp: "☕",
        doodleStrokes: null,
        mediaRec: null,
        ipHash: "seeded-demo-pending",
        createdAt: now,
        moderatedAt: null,
      },
    ],
    blockedIpHashes: [],
    rateLimits: {},
  };
}

const globalForDevStore = globalThis as unknown as {
  paperCardDevStore?: DevStoreSnapshot;
};

function isTestRuntime(): boolean {
  return Boolean(process.env.VITEST);
}

export function readDevStore(): DevStoreSnapshot {
  if (!isTestRuntime()) {
    const filePath = getStoreFilePath();
    if (existsSync(filePath)) {
      try {
        const raw = readFileSync(filePath, "utf8");
        const parsed = JSON.parse(raw) as Partial<DevStoreSnapshot>;
        const seeded = createInitialStore();
        const merged: DevStoreSnapshot = {
          users: Array.isArray(parsed.users) ? parsed.users : seeded.users,
          pages: Array.isArray(parsed.pages) ? parsed.pages : seeded.pages,
          visitorSubmissions: Array.isArray(parsed.visitorSubmissions)
            ? parsed.visitorSubmissions
            : seeded.visitorSubmissions,
          blockedIpHashes: Array.isArray(parsed.blockedIpHashes)
            ? parsed.blockedIpHashes
            : [],
          rateLimits:
            parsed.rateLimits && typeof parsed.rateLimits === "object"
              ? parsed.rateLimits
              : {},
        };
        globalForDevStore.paperCardDevStore = merged;
        return merged;
      } catch {
        // Fall through to memory/initial store if file was partially written.
      }
    }
  }

  if (!globalForDevStore.paperCardDevStore) {
    globalForDevStore.paperCardDevStore = createInitialStore();
    if (!isTestRuntime()) {
      writeDevStore(globalForDevStore.paperCardDevStore);
    }
  }

  return globalForDevStore.paperCardDevStore;
}

export function writeDevStore(snapshot: DevStoreSnapshot): void {
  globalForDevStore.paperCardDevStore = snapshot;
  if (isTestRuntime()) {
    return;
  }

  const filePath = getStoreFilePath();
  mkdirSync(path.dirname(filePath), { recursive: true });
  writeFileSync(filePath, JSON.stringify(snapshot, null, 2), "utf8");
}

export function updateDevStore<T>(
  mutator: (store: DevStoreSnapshot) => T,
): T {
  const store = readDevStore();
  const result = mutator(store);
  writeDevStore(store);
  return result;
}

export function resetDevStoreForTests(): void {
  globalForDevStore.paperCardDevStore = createInitialStore();
}

export function upsertDevUser(input: {
  email: string;
  name?: string | null;
}): DevUserRecord {
  const normalizedEmail = input.email.trim().toLowerCase();
  return updateDevStore((store) => {
    const now = new Date().toISOString();
    const existing = store.users.find((u) => u.email === normalizedEmail);
    if (existing) {
      if (input.name !== undefined && input.name !== null && input.name.trim()) {
        existing.name = input.name.trim();
      }
      existing.updatedAt = now;
      return { ...existing };
    }

    const created: DevUserRecord = {
      id: generateId("usr"),
      email: normalizedEmail,
      name: input.name?.trim() || null,
      createdAt: now,
      updatedAt: now,
    };
    store.users.push(created);
    return { ...created };
  });
}

export function findDevUserById(userId: string): DevUserRecord | null {
  const store = readDevStore();
  return store.users.find((u) => u.id === userId) ?? null;
}

export function findDevPageByHandle(handle: string): DevPageRecord | null {
  const store = readDevStore();
  return store.pages.find((p) => p.handle === handle.toLowerCase()) ?? null;
}

export function findDevPageById(pageId: string): DevPageRecord | null {
  const store = readDevStore();
  return store.pages.find((p) => p.id === pageId) ?? null;
}
