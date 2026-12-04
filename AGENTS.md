# Project Orchestration & Engineering Guide

This repository implements a no-code micro-website, link-in-bio, and digital visiting-card builder combining free-form artistic collage pages with structured, interactive visiting cards.

## Tech Stack

- **Framework:** Next.js (App Router) with React and strict TypeScript
- **Styling:** Tailwind CSS (plus scoped, sanitized user custom CSS)
- **Validation:** Zod (single source of truth for page documents, widget envelopes, and API payloads)
- **Database:** PostgreSQL accessed via Prisma ORM
- **Email Relay:** Resend (server-side relay only)
- **Hosting:** Vercel

## Core Architecture Rules

1. **Validated JSON Page Documents**
   - Every micro-website page is stored as a single Zod-validated JSON document inside PostgreSQL (and mirrored in `localStorage` during unauthenticated editing).
   - Every page document must support two layout modes:
     - `"canvas"`: free-form artistic collage with absolute coordinates, dimensions, `zIndex`, and rotation.
     - `"bento"`: structured, responsive living visiting-card grid.

2. **Single Widget Registry (`src/widgets/registry.ts`)**
   - All widgets must be registered in `src/widgets/registry.ts`.
   - Do not scatter ad-hoc `switch (widget.type)` branches across editor and renderer components; resolve widget schemas, defaults, metadata, and components through the registry.
   - Follow `.agents/rules/widget-schema.md` whenever adding or modifying widget definitions or external media integrations.

3. **Local-First Editing, Auth Only to Publish**
   - Users must be able to open `/editor`, pick templates/themes, add/arrange widgets, and undo/redo entirely in `localStorage` without creating an account.
   - Authentication is required only to claim a handle, publish/update a live `/[handle]` page, and manage the owner moderation inbox.

4. **Zero-Login Visitor Interactivity**
   - Public visitors on `/[handle]` must be able to interact with every public widget (flipping the 3D visiting card, generating/scanning QR codes, downloading `.vcf` vCards, sending messages via the Direct-to-Email dialog, and submitting guestbook notes/stamps/doodles) without logging in.

5. **Strict Owner Email Privacy**
   - Never expose a page owner's email address to the client under any circumstance—not in SSR/RSC props, public API responses, page JSON, HTML attributes, error messages, or auto-generated vCards.
   - All email delivery must go through a server-side relay following `.agents/rules/security-and-email.md`.

6. **Security, Moderation & CSS Isolation**
   - Follow `.agents/rules/security-and-email.md` for Direct-to-Email rate limiting and honeypots, `PENDING`-by-default guestbook moderation, and AST-based sanitization/scoping of Tumblr-style custom CSS.

## v1 Scope Guardrails

Do **NOT** build any of the following in v1:
- GPS geolocation or browser location tracking
- Real-world maps or location-pin embeds
- Dating, matching, swiping, or proximity-discovery features

## Key Project Documentation

- Product requirements: `docs/PRD.md`
- Implementation roadmap: `docs/MILESTONES.md`
- Widget schema & caching rules: `.agents/rules/widget-schema.md`
- Security, email & moderation rules: `.agents/rules/security-and-email.md`
