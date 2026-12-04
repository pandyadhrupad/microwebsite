# Product Requirements Document (PRD) — Micro-Website, Link-in-Bio & Digital Visiting-Card Builder (v1 MVP)

## 1. Product Vision

A playful, zero-friction micro-website and digital visiting-card builder that combines the tactile freedom of a Tumblr/scrapbook collage with the crisp utility of a structured link-in-bio and interactive visiting card.

Anyone can open `/editor` and start building immediately in their browser (`localStorage`) without creating an account. Authentication is required only when claiming a public `/[handle]` URL, publishing updates, or moderating visitor submissions.

---

## 2. Core Principles & Scope Guardrails

- **Local-First Creation:** Unauthenticated visitors can design, rearrange, theme, and preview a full page in `/editor` persisted to `localStorage`.
- **Auth Only to Publish & Moderate:** Sign-up/login is gated strictly at publish time (handle claim + PostgreSQL persistence) and for the Owner Moderation Inbox.
- **Zero-Login Visitor Experience:** Public visitors on `/[handle]` never need an account to flip the visiting card, download a vCard, scan a QR code, play Spotify embeds, send a Direct-to-Email message, or leave a guestbook stamp/doodle.
- **Privacy by Default:** A page owner's email address is never sent to the client or embedded in public payloads.
- **v1 Explicit Non-Goals (Out of Scope):**
  - No GPS geolocation or browser location tracking
  - No real-world maps or location pins
  - No dating, matching, swiping, or proximity-discovery features

---

## 3. Dual-Mode Layout Architecture

Every page is stored as a single Zod-validated JSON document containing theme settings, optional scoped custom CSS, visiting-card metadata, and an array of widgets. Every widget retains both `canvas` and `bento` geometry so owners can switch modes seamlessly.

### 3.1 Mode A: Artistic Canvas (`"canvas"`)
- Free-form 2D collage surface with a canonical coordinate system and responsive viewport scaling.
- Each widget supports `x`, `y`, `width`, `height`, `zIndex`, and `rotation` (`-180°` to `180°`).
- Supports overlapping stickers, angled notes, layered media cards, and Tumblr-style background textures/custom CSS.
- Mobile viewports gracefully scale or reflow canvas widgets so content remains legible and interactive on phones.

### 3.2 Mode B: 3D Flip Visiting Card / Bento (`"bento"`)
- Structured, responsive CSS Grid ("living visiting card") using `colSpan`, `rowSpan`, and `order` per widget.
- Wrapped in an interactive **3D Flip Visiting Card** container:
  - **Front Face:** Renders the structured Bento grid of widgets (identity header, social links, culture shelf, guestbook preview, email trigger).
  - **Back Face:** Displays a scannable **QR code** linking to `/[handle]`, a one-click **Download `.vcf` (vCard)** button (including only explicitly chosen public display fields—never the owner's private relay email), quick-copy profile URL, and a flip-back control.
- Visitors flip the card with a click/tap or keyboard action using hardware-accelerated CSS 3D transforms (`preserve-3d`, `backface-visibility: hidden`).

---

## 4. MVP Widget Catalog (`src/widgets/registry.ts`)

All widgets are registered in `src/widgets/registry.ts` with a Zod `propsSchema`, defaults, inspector form, and renderer.

### 4.1 Text & Sticker Widget (`text-sticker`)
- Supports short bio blocks, headings, handwritten/monospace notes, pill badges, and decorative emoji/vector stickers.
- Customizable background, text color, border style, shadow, font preset, and rotation/tilt.

### 4.2 Social & Hyperlink Hub (`social-hub`)
- Configurable list of links (GitHub, X/Twitter, Instagram, YouTube, LinkedIn, Substack, Portfolio, custom URLs).
- Supports compact icon-row, pill-list, or grid-tile presentation.
- Enforces `http:` / `https:` URL validation and safe external link attributes (`rel="noopener noreferrer"`).

### 4.3 Culture Shelf Widget (`culture-shelf` & `spotify-embed`)
- **Spotify Embed (`spotify-embed`):** Paste a public `open.spotify.com` track, album, playlist, episode, or show URL. Server resolves Spotify oEmbed metadata, caches it in PostgreSQL, and renders an embedded Spotify player + cached title/artwork.
- **Movies, TV & Anime Shelf (`culture-shelf`):** Curated shelf of 1–6 favorite or currently watching items sourced from **TMDB** (movies & TV) and **AniList** (anime).
  - Server-side lookup + PostgreSQL `MediaCache` with TTL so public page loads never hit external APIs per visitor.
  - Built-in deterministic mock fallback when API keys are omitted in local/dev environments.

### 4.4 Direct-to-Email Dialog Widget (`direct-email`)
- Renders a customizable CTA card/button on the page (e.g., "Send me a note" / "Say hello").
- Clicking opens a modal/dialog containing:
  - Visitor Name, Reply-To Email, Subject, Message, and an invisible honeypot trap field.
- Submitting calls a server endpoint that looks up the owner's email internally from `handle -> Page -> User.email`, enforces IP rate limits, and relays the message via **Resend**.
- Owner's email address is never revealed to the visitor.

### 4.5 Stamp & Doodle Guestbook Widget (`guestbook`)
- Displays approved visitor entries (note + stamp + optional small doodle) directly on the page.
- Includes an interactive **Sign Guestbook** drawer/inline box without requiring visitor login:
  - Short message input (character-capped) and optional visitor name/handle.
  - Curated stamp picker (e.g., star, heart, coffee, sparkle, cassette, cat).
  - Lightweight HTML5 canvas/pointer **Doodle Pad** capturing bounded vector strokes (serialized safely as numeric stroke arrays, never raw HTML/SVG).
- All submissions enter PostgreSQL with `status: "PENDING"` and appear publicly only after the owner approves them in the Moderation Inbox.

---

## 5. Editor, Templates & Publishing Flows

### 5.1 No-Login Editor (`/editor`)
- Loads draft automatically from `localStorage` (or seeds a starter template on first visit).
- **Canvas Controls:** Pointer-event drag to move, corner handles to resize, top handle to rotate, keyboard nudge, z-index bring-forward/send-backward, delete, and duplicate.
- **Bento Controls:** Reorder cards and adjust `colSpan` / `rowSpan`.
- **4 Starter Templates:**
  1. *Scrapbook Collage* (Canvas default: tilted stickers, Polaroid-style culture shelf, doodle guestbook)
  2. *Crisp Visiting Card* (Bento + 3D Flip default: clean typographic header, social hub, QR/vCard back)
  3. *Indie Creator Zine* (Canvas/hybrid: bold contrast, Spotify top track, email dialog CTA)
  4. *Minimal Link Hub* (Compact Bento: fast social links, short bio, pinned film/anime pick)
- **Theme Presets & Scoped Custom CSS:** Curated presets (Paper Cream, MidnightCRT, Brutalist Ink, Pastel Stickerbook) plus an advanced CSS panel sanitized via AST parsing and scoped under `.micro-page-root`.
- **Undo / Redo:** Client-side history stack (e.g., up to 50 snapshots) supporting keyboard shortcuts (`Ctrl/Cmd+Z`, `Ctrl/Cmd+Shift+Z`).

### 5.2 Auth & Publish Flow
- Clicking **Publish** when unauthenticated prompts sign-in (magic link / OAuth / credentials via NextAuth or equivalent session auth).
- Once authenticated, the user claims an available `handle` (validated slug, reserved-word protected) and submits their validated JSON document to PostgreSQL.
- Live page becomes immediately accessible at `/[handle]`.

### 5.3 Owner Moderation Inbox (`/inbox`)
- Authenticated owner-only view listing `PENDING`, `APPROVED`, and `REJECTED` guestbook entries (with rendered doodle previews) for the owner's page(s).
- One-click **Approve**, **Reject**, or **Delete** actions, plus visibility into recent email relay delivery counts (without storing sensitive visitor spam payloads unnecessarily).

---

## 6. Technical & Non-Functional Requirements

- **Validation:** Every API route and server action parses inputs through Zod schemas.
- **Security:** Honeypot + hashed-IP rate limiting on email relay and guestbook posts; CSS AST sanitization and selector scoping; strict owner authorization on publish and moderation endpoints.
- **Performance:** Server-rendered `/[handle]` with PostgreSQL `MediaCache` so external API outages or rate limits never break public pages.
- **Accessibility:** Keyboard-accessible 3D card flip, dialog focus trapping, semantic links, and sufficient contrast on default theme presets.
