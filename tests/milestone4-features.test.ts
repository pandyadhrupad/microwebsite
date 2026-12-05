import { NextRequest } from "next/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { POST as authLoginPost } from "@/app/api/auth/login/route";
import { GET as authVerifyGet } from "@/app/api/auth/verify/route";
import { PATCH as inboxPatch } from "@/app/api/inbox/[submissionId]/route";
import { GET as inboxGet } from "@/app/api/inbox/route";
import { GET as checkHandleGet } from "@/app/api/pages/check-handle/route";
import { POST as publishPost } from "@/app/api/pages/publish/route";
import { POST as contactPost } from "@/app/api/widgets/contact/route";
import {
  GET as guestbookGet,
  POST as guestbookPost,
} from "@/app/api/widgets/guestbook/route";
import { DEMO_PAGE_DOCUMENT, DEMO_PAGE_ID } from "@/data/demo-page";
import {
  SESSION_COOKIE_NAME,
  createMagicLinkToken,
  getSessionCookieOptions,
} from "@/lib/auth";
import { readDevStore, resetDevStoreForTests } from "@/lib/dev-store";
import { getPublicPageByHandle } from "@/lib/pages";
import {
  hashVisitorIp,
  stripHeaderBreaks,
  stripHtmlAndControlChars,
} from "@/lib/security";
import {
  DoodleDataSchema,
  MAX_DOODLE_STROKES,
  MAX_POINTS_PER_STROKE,
} from "@/widgets/guestbook/schema";
import {
  PageDocumentSchema,
  WidgetSchema,
  createWidgetInstance,
  listWidgetDefinitions,
} from "@/widgets/registry";

function makeJsonRequest(
  url: string,
  body: unknown,
  options?: { ip?: string; cookie?: string; method?: string },
): NextRequest {
  const headers = new Headers({
    "content-type": "application/json",
    "x-forwarded-for": options?.ip ?? "203.0.113.10",
  });
  if (options?.cookie) {
    headers.set("cookie", options.cookie);
  }
  return new NextRequest(url, {
    method: options?.method ?? "POST",
    headers,
    body: JSON.stringify(body),
  });
}

function makeGetRequest(url: string, cookie?: string): NextRequest {
  const headers = new Headers();
  if (cookie) {
    headers.set("cookie", cookie);
  }
  return new NextRequest(url, {
    method: "GET",
    headers,
  });
}

async function signInAs(email: string, name: string): Promise<string> {
  const res = await authLoginPost(
    makeJsonRequest("http://localhost:3000/api/auth/login", {
      email,
      name,
      mode: "dev",
    }),
  );
  expect(res.status).toBe(200);
  const cookie = res.cookies.get(SESSION_COOKIE_NAME);
  expect(cookie?.value).toBeTruthy();
  return `${SESSION_COOKIE_NAME}=${cookie!.value}`;
}

describe("Milestone 4: Registry, Doodle Hardening & Demo Non-Overlap", () => {
  it("registers direct-email and guestbook widgets using generateId()", () => {
    const types = listWidgetDefinitions().map((d) => d.type);
    expect(types).toContain("direct-email");
    expect(types).toContain("guestbook");

    vi.stubGlobal("crypto", undefined);
    const emailWidget = createWidgetInstance("direct-email");
    const guestbookWidget = createWidgetInstance("guestbook");
    vi.unstubAllGlobals();

    expect(emailWidget.id.startsWith("direct-email-")).toBe(true);
    expect(guestbookWidget.id.startsWith("guestbook-")).toBe(true);
    expect(WidgetSchema.parse(emailWidget).type).toBe("direct-email");
    expect(WidgetSchema.parse(guestbookWidget).type).toBe("guestbook");
  });

  it("enforces bounded vector stroke caps and rejects oversized or malformed doodles", () => {
    const validDoodle = DoodleDataSchema.safeParse({
      width: 320,
      height: 160,
      strokes: [
        {
          color: "#D95D39",
          size: 4,
          points: [
            { x: 10, y: 10 },
            { x: 40, y: 50 },
          ],
        },
      ],
    });
    expect(validDoodle.success).toBe(true);

    const tooManyStrokes = DoodleDataSchema.safeParse({
      width: 320,
      height: 160,
      strokes: Array.from({ length: MAX_DOODLE_STROKES + 1 }, () => ({
        color: "#1F1B18",
        size: 4,
        points: [
          { x: 0, y: 0 },
          { x: 10, y: 10 },
        ],
      })),
    });
    expect(tooManyStrokes.success).toBe(false);

    const tooManyPoints = DoodleDataSchema.safeParse({
      width: 320,
      height: 160,
      strokes: [
        {
          color: "#1F1B18",
          size: 4,
          points: Array.from({ length: MAX_POINTS_PER_STROKE + 1 }, (_, i) => ({
            x: i % 320,
            y: 20,
          })),
        },
      ],
    });
    expect(tooManyPoints.success).toBe(false);

    const outOfBounds = DoodleDataSchema.safeParse({
      width: 320,
      height: 160,
      strokes: [
        {
          color: "#1F1B18",
          size: 4,
          points: [
            { x: 0, y: 0 },
            { x: 999, y: 10 },
          ],
        },
      ],
    });
    expect(outOfBounds.success).toBe(false);

    const rawSvgRejected = DoodleDataSchema.safeParse("<svg><script>alert(1)</script></svg>");
    expect(rawSvgRejected.success).toBe(false);
  });

  it("keeps /demo widgets non-overlapping and within canvas width", () => {
    const parsed = PageDocumentSchema.parse(DEMO_PAGE_DOCUMENT);
    const width = parsed.canvasConfig.width;
    expect(parsed.widgets.some((w) => w.type === "direct-email")).toBe(true);
    expect(parsed.widgets.some((w) => w.type === "guestbook")).toBe(true);

    for (let i = 0; i < parsed.widgets.length; i += 1) {
      const a = parsed.widgets[i]!;
      expect(a.canvas.x).toBeGreaterThanOrEqual(0);
      expect(a.canvas.y).toBeGreaterThanOrEqual(0);
      expect(a.canvas.x + a.canvas.width).toBeLessThanOrEqual(width);

      for (let j = i + 1; j < parsed.widgets.length; j += 1) {
        const b = parsed.widgets[j]!;
        const overlapsX =
          a.canvas.x < b.canvas.x + b.canvas.width &&
          a.canvas.x + a.canvas.width > b.canvas.x;
        const overlapsY =
          a.canvas.y < b.canvas.y + b.canvas.height &&
          a.canvas.y + a.canvas.height > b.canvas.y;
        expect(overlapsX && overlapsY).toBe(false);
      }
    }
  });
});

describe("Milestone 4: Security Helpers & Cookie Compatibility", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("salts IP hashes using IP_HASH_SALT and strips HTML / CR-LF injection", () => {
    vi.stubEnv("IP_HASH_SALT", "salt-alpha");
    const h1 = hashVisitorIp("198.51.100.7");
    vi.stubEnv("IP_HASH_SALT", "salt-beta");
    const h2 = hashVisitorIp("198.51.100.7");
    expect(h1).not.toBe(h2);
    expect(h1.length).toBe(64);

    expect(stripHtmlAndControlChars("<b>Hello</b>\u0007 world")).toBe(
      "Hello world",
    );
    expect(stripHeaderBreaks("Alice\r\nBcc: evil@example.com")).toBe(
      "Alice Bcc: evil@example.com",
    );
  });

  it("sets secure cookie flag strictly according to NODE_ENV === 'production'", () => {
    vi.stubEnv("NODE_ENV", "development");
    expect(getSessionCookieOptions().secure).toBe(false);

    vi.stubEnv("NODE_ENV", "production");
    expect(getSessionCookieOptions().secure).toBe(true);
  });
});

describe("Milestone 4: Direct-to-Email & Guestbook APIs", () => {
  beforeEach(() => {
    resetDevStoreForTests();
    delete process.env.DATABASE_URL;
    delete process.env.RESEND_API_KEY;
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("relays Direct-to-Email privately in dev mode, honors honeypot, and enforces rate limits", async () => {
    const okRes = await contactPost(
      makeJsonRequest(
        "http://localhost:3000/api/widgets/contact",
        {
          pageId: DEMO_PAGE_ID,
          senderName: "Alex\r\nInjected",
          replyToEmail: "alex@example.com",
          message: "<script>alert(1)</script>Hello Mina!",
          honeypot: "",
        },
        { ip: "203.0.113.20" },
      ),
    );
    expect(okRes.status).toBe(200);
    const okData = (await okRes.json()) as {
      ok: boolean;
      deliveredVia: string;
    };
    expect(okData.ok).toBe(true);
    expect(okData.deliveredVia).toBe("dev-console");
    expect(JSON.stringify(okData)).not.toContain("demo-owner@example.invalid");

    const store = readDevStore();
    const storedEmail = store.visitorSubmissions.find(
      (s) => s.kind === "DIRECT_EMAIL",
    );
    expect(storedEmail).toBeDefined();
    expect(storedEmail?.senderName).toBe("Alex Injected");
    expect(storedEmail?.message).toBe("alert(1)Hello Mina!");

    // Honeypot submission returns 200 OK without adding a submission
    const beforeCount = store.visitorSubmissions.length;
    const botRes = await contactPost(
      makeJsonRequest(
        "http://localhost:3000/api/widgets/contact",
        {
          pageId: DEMO_PAGE_ID,
          senderName: "Bot",
          message: "Buy crypto",
          honeypot: "https://spam.example",
        },
        { ip: "203.0.113.21" },
      ),
    );
    expect(botRes.status).toBe(200);
    expect(readDevStore().visitorSubmissions.length).toBe(beforeCount);

    // Burst rate limit (> 5 within 15m from same IP)
    for (let i = 0; i < 4; i += 1) {
      const r = await contactPost(
        makeJsonRequest(
          "http://localhost:3000/api/widgets/contact",
          {
            pageId: DEMO_PAGE_ID,
            senderName: "Alex",
            message: `Message ${i}`,
            honeypot: "",
          },
          { ip: "203.0.113.20" },
        ),
      );
      expect(r.status).toBe(200);
    }
    const limitedRes = await contactPost(
      makeJsonRequest(
        "http://localhost:3000/api/widgets/contact",
        {
          pageId: DEMO_PAGE_ID,
          senderName: "Alex",
          message: "Over the limit",
          honeypot: "",
        },
        { ip: "203.0.113.20" },
      ),
    );
    expect(limitedRes.status).toBe(429);
  });

  it("forces guestbook entries to PENDING and exposes only APPROVED entries publicly", async () => {
    const postRes = await guestbookPost(
      makeJsonRequest(
        "http://localhost:3000/api/widgets/guestbook",
        {
          pageId: DEMO_PAGE_ID,
          senderName: "Rin",
          message: "<b>Cool</b> page!",
          stamp: "🌸",
          status: "APPROVED", // Must be ignored by server
          doodleStrokes: {
            width: 320,
            height: 160,
            strokes: [
              {
                color: "#2563EB",
                size: 4,
                points: [
                  { x: 10, y: 20 },
                  { x: 80, y: 90 },
                ],
              },
            ],
          },
          mediaRec: {
            mediaType: "song",
            title: "Nights",
            creatorOrYear: "Frank Ocean",
          },
          honeypot: "",
        },
        { ip: "203.0.113.55" },
      ),
    );
    expect(postRes.status).toBe(201);
    const postData = (await postRes.json()) as { id: string; status: string };
    expect(postData.status).toBe("PENDING");

    // Public GET must NOT include the newly created PENDING entry
    const getRes = await guestbookGet(
      makeGetRequest(
        `http://localhost:3000/api/widgets/guestbook?pageId=${DEMO_PAGE_ID}`,
      ),
    );
    expect(getRes.status).toBe(200);
    const getData = (await getRes.json()) as {
      entries: Array<{ id: string; message: string }>;
    };
    expect(getData.entries.some((e) => e.id === postData.id)).toBe(false);
    expect(getData.entries.some((e) => e.id === "demo-gb-approved-1")).toBe(
      true,
    );
    expect(getData.entries.some((e) => e.id === "demo-gb-pending-1")).toBe(
      false,
    );
  });
});

describe("Milestone 4: Auth, Publish & Owner Moderation Inbox", () => {
  beforeEach(() => {
    resetDevStoreForTests();
    delete process.env.DATABASE_URL;
    delete process.env.RESEND_API_KEY;
  });

  it("blocks unauthenticated publish and inbox mutations with 401", async () => {
    const pubRes = await publishPost(
      makeJsonRequest("http://localhost:3000/api/pages/publish", {
        handle: "new-creator",
        document: DEMO_PAGE_DOCUMENT,
      }),
    );
    expect(pubRes.status).toBe(401);

    const inboxRes = await inboxGet(
      makeGetRequest("http://localhost:3000/api/inbox"),
    );
    expect(inboxRes.status).toBe(401);

    const patchRes = await inboxPatch(
      makeJsonRequest(
        "http://localhost:3000/api/inbox/demo-gb-pending-1",
        { action: "APPROVE" },
        { method: "PATCH" },
      ),
      { params: Promise.resolve({ submissionId: "demo-gb-pending-1" }) },
    );
    expect(patchRes.status).toBe(401);
  });

  it("supports magic-link verification, handle checks, atomic publish, moderation, and IP blocking", async () => {
    // 1. Magic-link verification flow
    const magicToken = createMagicLinkToken({
      email: "creator@example.com",
      name: "Creator One",
      redirect: "/editor",
    });
    const verifyRes = await authVerifyGet(
      makeGetRequest(
        `http://localhost:3000/api/auth/verify?token=${encodeURIComponent(magicToken)}`,
      ),
    );
    expect(verifyRes.status).toBe(307);
    const cookieVal = verifyRes.cookies.get(SESSION_COOKIE_NAME)?.value;
    expect(cookieVal).toBeTruthy();
    const creatorCookie = `${SESSION_COOKIE_NAME}=${cookieVal!}`;

    // 2. Handle check rejects reserved slugs and accepts fresh handles
    const reservedCheck = await checkHandleGet(
      makeGetRequest(
        "http://localhost:3000/api/pages/check-handle?handle=dashboard",
        creatorCookie,
      ),
    );
    const reservedJson = (await reservedCheck.json()) as { available: boolean };
    expect(reservedJson.available).toBe(false);

    const freeCheck = await checkHandleGet(
      makeGetRequest(
        "http://localhost:3000/api/pages/check-handle?handle=creator-studio",
        creatorCookie,
      ),
    );
    const freeJson = (await freeCheck.json()) as { available: boolean };
    expect(freeJson.available).toBe(true);

    // 3. Publish draft to /creator-studio without exposing owner email
    const publishRes = await publishPost(
      makeJsonRequest(
        "http://localhost:3000/api/pages/publish",
        {
          handle: "creator-studio",
          title: "Creator Studio",
          document: DEMO_PAGE_DOCUMENT,
        },
        { cookie: creatorCookie },
      ),
    );
    expect(publishRes.status).toBe(200);
    const publishedJson = (await publishRes.json()) as {
      ok: boolean;
      page: { id: string; handle: string };
    };
    const pageId = publishedJson.page.id;

    const publicPage = await getPublicPageByHandle("creator-studio");
    expect(publicPage).not.toBeNull();
    expect(publicPage?.id).toBe(pageId);
    expect(JSON.stringify(publicPage)).not.toContain("creator@example.com");

    // 4. Visitor submits a guestbook entry from a specific IP
    const visitorIp = "198.51.100.88";
    const gbRes = await guestbookPost(
      makeJsonRequest(
        "http://localhost:3000/api/widgets/guestbook",
        {
          pageId,
          senderName: "Visitor A",
          message: "Great published card!",
          stamp: "⚡",
          honeypot: "",
        },
        { ip: visitorIp },
      ),
    );
    expect(gbRes.status).toBe(201);
    const gbData = (await gbRes.json()) as { id: string };

    // 5. Another signed-in user CANNOT moderate Creator One's submission (403)
    const otherCookie = await signInAs("intruder@example.com", "Intruder");
    const forbiddenPatch = await inboxPatch(
      makeJsonRequest(
        `http://localhost:3000/api/inbox/${gbData.id}`,
        { action: "APPROVE" },
        { cookie: otherCookie, method: "PATCH" },
      ),
      { params: Promise.resolve({ submissionId: gbData.id }) },
    );
    expect(forbiddenPatch.status).toBe(403);

    // 6. Owner approves and pins entry -> appears publicly on guestbook GET
    const approvePatch = await inboxPatch(
      makeJsonRequest(
        `http://localhost:3000/api/inbox/${gbData.id}`,
        { action: "APPROVE" },
        { cookie: creatorCookie, method: "PATCH" },
      ),
      { params: Promise.resolve({ submissionId: gbData.id }) },
    );
    expect(approvePatch.status).toBe(200);

    const pinPatch = await inboxPatch(
      makeJsonRequest(
        `http://localhost:3000/api/inbox/${gbData.id}`,
        { action: "PIN" },
        { cookie: creatorCookie, method: "PATCH" },
      ),
      { params: Promise.resolve({ submissionId: gbData.id }) },
    );
    expect(pinPatch.status).toBe(200);

    const publicGbRes = await guestbookGet(
      makeGetRequest(
        `http://localhost:3000/api/widgets/guestbook?pageId=${pageId}`,
      ),
    );
    const publicGbData = (await publicGbRes.json()) as {
      entries: Array<{ id: string; pinned: boolean }>;
    };
    expect(publicGbData.entries.some((e) => e.id === gbData.id && e.pinned)).toBe(
      true,
    );

    // 7. Owner blocks visitor IP hash -> rejects submission and blocks future contact & guestbook with 403
    const blockPatch = await inboxPatch(
      makeJsonRequest(
        `http://localhost:3000/api/inbox/${gbData.id}`,
        { action: "BLOCK_IP" },
        { cookie: creatorCookie, method: "PATCH" },
      ),
      { params: Promise.resolve({ submissionId: gbData.id }) },
    );
    expect(blockPatch.status).toBe(200);

    const blockedContact = await contactPost(
      makeJsonRequest(
        "http://localhost:3000/api/widgets/contact",
        {
          pageId,
          senderName: "Blocked Visitor",
          message: "Should be blocked",
          honeypot: "",
        },
        { ip: visitorIp },
      ),
    );
    expect(blockedContact.status).toBe(403);

    const blockedGuestbook = await guestbookPost(
      makeJsonRequest(
        "http://localhost:3000/api/widgets/guestbook",
        {
          pageId,
          senderName: "Blocked Visitor",
          message: "Should also be blocked",
          stamp: "✨",
          honeypot: "",
        },
        { ip: visitorIp },
      ),
    );
    expect(blockedGuestbook.status).toBe(403);

    // 8. Owner inbox lists the rejected submission with isIpBlocked: true
    const rejectedInbox = await inboxGet(
      makeGetRequest(
        `http://localhost:3000/api/inbox?status=REJECTED&pageId=${pageId}`,
        creatorCookie,
      ),
    );
    expect(rejectedInbox.status).toBe(200);
    const rejectedJson = (await rejectedInbox.json()) as {
      submissions: Array<{ id: string; status: string; isIpBlocked: boolean }>;
    };
    expect(
      rejectedJson.submissions.some(
        (s) => s.id === gbData.id && s.status === "REJECTED" && s.isIpBlocked,
      ),
    ).toBe(true);
  });
});
