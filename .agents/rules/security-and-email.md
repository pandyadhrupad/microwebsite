---
trigger: model_decision
description: Security requirements for Direct-to-Email Resend relay, guestbook moderation queue, and AST-sanitized/scoped Tumblr-style custom CSS.
---

# Security, Email Relay & Moderation Rules

Apply these rules whenever implementing or modifying visitor contact forms, Resend email endpoints, guestbook submissions, owner inbox endpoints, or custom CSS rendering.

## 1. Direct-to-Email Dialog Relay (Resend)

The Direct-to-Email widget allows unauthenticated visitors to message a page owner without ever learning the owner's email address.

1. **Zero Owner Email Exposure**
   - Client requests may only pass the target page identifier (`pageId` or `handle`), never an owner email address.
   - The server route/action resolves `handle -> Page -> User.email` directly in PostgreSQL and passes `to: owner.email` solely inside the server-side Resend call.
   - Never return `owner.email` in any API response, error payload, RSC prop, `localStorage` object, or generated vCard.

2. **Honeypot Anti-Bot Field**
   - Include a visually hidden honeypot input (e.g., `website` or `fax`) positioned off-screen with `aria-hidden="true"`, `tabIndex={-1}`, and `autoComplete="off"`.
   - If the honeypot field contains any non-empty value on submission, short-circuit on the server: return a generic `200 OK` success response without calling Resend and without revealing bot rejection.

3. **IP Rate Limiting**
   - Extract client IP on the server from trusted platform headers (e.g., `x-forwarded-for` first hop / `x-real-ip`) and hash it with a server secret before persisting or logging.
   - Enforce both a per-IP window (e.g., max 5 emails per 15 minutes) and a per-page daily cap (to protect the owner's Resend quota).
   - Return `429 Too Many Requests` with a generic retry message when exceeded.

4. **Input & Email Template Hygiene**
   - Validate all fields (`senderName`, `senderEmail`, `subject`, `message`) with Zod and enforce strict length bounds.
   - Strip `\r` and `\n` characters from `senderName` and `subject` to prevent header injection.
   - Escape all visitor-supplied strings before interpolating into HTML email templates, or use plain-text / React Email safe escaping.
   - Set `replyTo` to the validated visitor email (when provided) and send `from` a verified Resend domain owned by the platform.

## 2. Guestbook & Doodle Moderation Queue

Visitors can submit text notes, stamp selections, and freehand doodles on public pages without logging in.

1. **Default `PENDING` Status**
   - Every newly created `GuestbookEntry` MUST default to `status: "PENDING"`.
   - Never accept `status` from public submission payloads.

2. **Public Visibility & Owner Authorization**
   - Public `/[handle]` rendering and public guestbook read endpoints MUST filter strictly by `status: "APPROVED"`.
   - Owner moderation actions (`APPROVE`, `REJECT`, `DELETE`) MUST verify an authenticated session and assert `page.userId === session.user.id` before mutating any record.

3. **Payload Bounds & Anti-Abuse**
   - Apply the same honeypot and IP rate-limiting protections used by the email relay.
   - Validate doodle data strictly via Zod as bounded vector strokes (e.g., capped number of strokes, capped points per stroke, numeric coordinates within canvas bounds, allowlisted color hex strings) rather than accepting arbitrary raw `<svg>` or HTML strings from visitors.
   - Render visitor notes as escaped text (never `dangerouslySetInnerHTML`).

## 3. Sanitized & Scoped Tumblr-Style Custom CSS

Users can customize their micro-website with Tumblr-inspired custom CSS in `/editor`. Untrusted CSS must never compromise site security or escape the page container.

1. **AST Parsing, Not Regex-Only Filtering**
   - Parse and transform custom CSS using a real CSS parser (e.g., `postcss` or `css-tree`) on save and/or before injection; never rely solely on regex blacklists.
   - Enforce a strict maximum byte size (e.g., `12 KB`).

2. **Forbidden Constructs (Strip or Reject)**
   - Disallow `@import`, `@charset`, `@namespace`, and arbitrary `@font-face` rules pointing to untrusted external URLs.
   - Disallow `url(...)` values unless empty or strictly matching an allowlisted HTTPS asset origin (block `javascript:`, `data:` except safe inline constraints if ever needed—prefer blocking `data:` in CSS `url()` altogether).
   - Disallow legacy/unsafe properties and values (`expression(...)`, `behavior`, `-moz-binding`).
   - Strip any `</style` sequences or control characters so CSS cannot break out of a `<style>` tag.

3. **Strict Container Scoping**
   - Scope every selector in the parsed AST underneath a dedicated page wrapper selector (e.g., `.micro-page-root[data-page-id="<id>"] ...`).
   - Remap root-like selectors (`html`, `body`, `:root`) to `.micro-page-root[data-page-id="<id>"]` so user styles affect only their micro-website canvas/card and cannot alter global navigation, editor UI, auth modals, or platform chrome.
   - Constrain dangerous layout overrides (`position: fixed` or extreme `z-index` values above the platform overlay threshold) so custom CSS cannot obscure moderation/report/navigation controls.
