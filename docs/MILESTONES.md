# Implementation Milestones

Build the v1 MVP sequentially across four milestones. Complete and verify each milestone before moving to the next.

---

## Milestone 1: Foundation, Schema, Registry & Public Renderer

**Goal:** Establish the Next.js + PostgreSQL/Prisma foundation, unified Zod widget registry, initial core widgets, and public `/[handle]` rendering with a seeded demo page.

### Deliverables
- **Project Setup:**
  - Initialize Next.js (App Router), strict TypeScript, Tailwind CSS, Zod, and environment configuration (`.env.example`).
- **Database & Prisma Schema:**
  - Configure PostgreSQL + Prisma (`prisma/schema.prisma`) with models for `User`, `Page` (including `handle`, `publishedJson`, `isPublished`, `userId`), `GuestbookEntry` (`status` defaulting to `PENDING`), `MediaCache` (`provider`, `externalKey`, `payload`, `expiresAt`), and `RateLimitBucket` / relay log.
- **Widget Schema & Registry (`src/widgets/registry.ts`):**
  - Implement the standard Zod widget envelope (`id`, `type`, `canvas`, `bento`, `style`, `props`) and `PageDocumentSchema` supporting `"canvas"` and `"bento"` modes.
  - Register initial widgets:
    - `text-sticker` (Text & Sticker widget)
    - `social-hub` (Social & Hyperlink Hub widget)
- **Public Renderer (`/[handle]`):**
  - Server-rendered route resolving `handle` from PostgreSQL (plus a seeded demo handle, e.g. `/demo`, or static fallback seed script).
  - Dual-mode layout renderer supporting both `"canvas"` positioning/rotation/z-index and `"bento"` structured grid.
  - Strict owner-email exclusion on all public payloads.

### Verification Criteria
- `PageDocumentSchema` validates sample Canvas and Bento documents and rejects malformed widget envelopes.
- Visiting `/demo` (or seeded handle) renders Text/Sticker and Social Hub widgets cleanly in both desktop and mobile viewports with zero owner email data in the HTML/RSC payload.

---

## Milestone 2: Local-First `/editor`, Pointer Interactions, Templates & Undo/Redo

**Goal:** Deliver a complete no-login `/editor` backed by `localStorage` with tactile Canvas editing, Bento ordering, starter templates, theme presets, and undo/redo.

### Deliverables
- **No-Login Local Store:**
  - Persist active draft `PageDocument` in `localStorage` with schema validation and safe recovery if corrupted/outdated.
- **Pointer-Event Canvas Manipulation:**
  - Smooth pointer-event drag (move `x`, `y`), corner/edge resize (`width`, `height`), and rotation handle (`rotation`), plus `zIndex` layer controls (bring forward / send backward).
  - Toggle between `"canvas"` and `"bento"` modes in the editor without losing coordinates or spans.
- **Starter Templates & Theme Presets:**
  - 4 curated starter templates (*Scrapbook Collage*, *Crisp Visiting Card*, *Indie Creator Zine*, *Minimal Link Hub*).
  - Theme preset switcher + scoped/AST-sanitized Tumblr-style custom CSS editor (`postcss` / `css-tree` sanitizer scoped under `.micro-page-root`).
- **Undo / Redo Stack:**
  - In-memory history stack with toolbar buttons and keyboard shortcuts (`Ctrl/Cmd+Z`, `Ctrl/Cmd+Shift+Z`).

### Verification Criteria
- Opening `/editor` without signing in lets a user pick any of the 4 templates, switch themes, drag/resize/rotate widgets, undo/redo edits, refresh the browser, and retain their exact state from `localStorage`.
- Malicious custom CSS test strings (`@import`, `javascript:`, `body { display: none }`, `</style>`) are stripped or scoped strictly inside `.micro-page-root`.

---

## Milestone 3: Culture Shelf, Spotify Embed & 3D Flip Visiting Card

**Goal:** Add rich external media widgets with server-side caching/mock fallbacks and the signature 3D Flip Visiting Card with QR code and vCard export.

### Deliverables
- **Spotify Embed Widget (`spotify-embed`):**
  - Editor input accepting `open.spotify.com` URLs; server endpoint fetching and caching Spotify oEmbed metadata in `MediaCache`.
  - Sandboxed Spotify embed renderer with cached metadata fallback.
- **TMDB & AniList Culture Shelf (`culture-shelf`):**
  - Server-side search/lookup endpoints for TMDB (`movie`, `tv`) and AniList (`anime`) cached in `MediaCache` with TTL.
  - Deterministic mock fallback dataset when `TMDB_API_KEY` or external network access is unavailable.
  - Registry integration and responsive shelf UI (posters, titles, years, media type badges).
- **3D Flip Visiting Card + QR + vCard:**
  - Interactive CSS 3D flip container (`front` = Bento visiting card, `back` = public card summary, scannable SVG/Canvas QR code pointing to `/[handle]`, copy-link button, and `.vcf` vCard download).
  - Ensure `.vcf` generation uses only public profile fields explicitly authored on the card—never the owner's account email.

### Verification Criteria
- Culture Shelf search and rendering work both with real API keys (cached in DB across repeated loads) and without keys via mock fallback.
- Public visitors can flip the 3D card, scan/inspect the generated QR code, and download a valid `.vcf` file without logging in.

---

## Milestone 4: Email Relay, Guestbook & Doodle Box, Moderation Inbox & Auth/Publish

**Goal:** Complete interactive visitor communication features, owner moderation, and authenticated publishing to live `/[handle]` URLs.

### Deliverables
- **Direct-to-Email Dialog (`direct-email`):**
  - Widget + modal dialog on public `/[handle]` pages.
  - Server route resolving owner email strictly server-side from `handle`, validating inputs with Zod, checking hidden honeypot field, enforcing hashed-IP rate limits, and sending via **Resend**.
- **Stamp & Doodle Guestbook (`guestbook`):**
  - Public visitor form with note input, stamp picker, and pointer-based freehand Doodle Pad (validated as bounded numeric vector strokes).
  - Server submission route enforcing honeypot + IP rate limit and always inserting with `status: "PENDING"`.
  - Public widget renders only `APPROVED` entries.
- **Owner Moderation Inbox (`/inbox`):**
  - Authenticated owner dashboard to inspect `PENDING` / `APPROVED` / `REJECTED` guestbook entries (with doodle stroke rendering) and approve, reject, or delete them.
- **Auth & Publish Flow:**
  - Authentication setup (e.g., Resend magic link / OAuth) gated at Publish and Inbox.
  - Handle availability check, reserved-slug validation, Zod validation of the `localStorage` draft, and atomic publish/update to PostgreSQL so `/[handle]` goes live immediately.

### Verification Criteria
- Unauthenticated visitors can submit a Direct-to-Email message (dispatched via Resend without exposing owner email) and sign the guestbook with a stamp + doodle (`PENDING` in DB, hidden from public view until approved).
- Rate limiting blocks burst spam (`429`) and honeypot submissions silently no-op without sending emails.
- Authenticated owners can publish from `/editor` to `/[handle]` and approve/reject guestbook entries in `/inbox`.
