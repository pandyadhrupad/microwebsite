---
trigger: model_decision
description: Widget Zod envelope schema, layout coordinates/bento spans, registry contract, and server-side caching rules for Spotify, TMDB, and AniList metadata.
---

# Widget Schema & External Media Caching Rules

Apply these rules whenever defining, editing, validating, or rendering widgets, page documents, or external media integrations.

## 1. Standard Zod Widget Envelope

Every widget stored inside a page JSON document must conform to a shared Zod envelope validated before saving to `localStorage` (best-effort/recovery on load) and strictly enforced on all server API boundaries:

```ts
// Conceptual shape enforced via Zod in src/widgets/registry.ts
{
  id: string,          // Stable unique ID (e.g., nanoid / UUID)
  type: WidgetType,    // Registered key in src/widgets/registry.ts
  canvas: {
    x: number,         // X position in canonical canvas coordinate space
    y: number,         // Y position in canonical canvas coordinate space
    width: number,     // Width in canonical canvas units (bounded >= minWidth)
    height: number,    // Height in canonical canvas units (bounded >= minHeight)
    zIndex: number,    // Integer stacking order
    rotation: number,  // Degrees, clamped (e.g., -180 to 180)
  },
  bento: {
    colSpan: number,   // Integer grid columns (e.g., 1..4)
    rowSpan: number,   // Integer grid rows (e.g., 1..4)
    order: number,     // Integer ordering in Bento flow
    hidden?: boolean,  // Optional visibility toggle in Bento mode
  },
  style: {
    backgroundColor?: string,
    textColor?: string,
    borderColor?: string,
    borderRadius?: number,
    borderStyle?: "none" | "solid" | "dashed" | "dotted",
    shadow?: "none" | "soft" | "hard",
    fontFamily?: string,
    opacity?: number,  // Clamped 0.1..1
  },
  props: Record<string, unknown> // Replaced per widget via discriminatedUnion on `type`
}
```

### Registry & Schema Discipline

- `src/widgets/registry.ts` is the single source of truth for all widget types.
- Each registry entry defines:
  - `type` literal and display metadata (`label`, `icon`, `category`)
  - `propsSchema` (Zod schema for widget-specific `props`)
  - `defaultCanvas` and `defaultBento` dimensions
  - `defaultProps` and `defaultStyle`
  - Lazy or direct references to Editor Inspector and Public Renderer components
- Compose the overall `WidgetSchema` as a `z.discriminatedUnion("type", ...)` built from registry entries so invalid `props` for any `type` fail fast at runtime and compile time.
- Always preserve both `canvas` and `bento` geometry on every widget so users can switch layout modes without losing positioning.

## 2. Server-Side Metadata Caching (Spotify, TMDB, AniList)

Public `/[handle]` views and editor lookups must never call third-party APIs directly from the browser or make uncached API requests per page view.

### Shared Caching Contract

- Persist normalized third-party metadata in PostgreSQL (e.g., a `MediaCache` table keyed by `provider + externalKey` with `payload` JSON, `fetchedAt`, and `expiresAt`).
- Only store normalized, render-safe fields (never raw upstream tokens, headers, or unvalidated HTML).
- Validate all external URLs before storing or rendering (require `https:` and allowlist known media/image hosts).
- Enforce a TTL on cached entries (recommended: 24 hours to 7 days for stable media metadata) and refresh stale entries asynchronously or on cache miss with bounded request timeouts (`AbortSignal.timeout`).

### Provider-Specific Rules

1. **Spotify oEmbed**
   - Accept only validated `open.spotify.com` URLs (`track`, `album`, `playlist`, `episode`, `show`).
   - Query `https://open.spotify.com/oembed?url=...` on the server.
   - Cache normalized fields: `spotifyUrl`, `embedUrl`, `itemType`, `title`, `authorName`, `thumbnailUrl`.
   - Render via sandboxed Spotify `<iframe>` using a strictly constructed `https://open.spotify.com/embed/...` URL rather than injecting raw upstream HTML strings.

2. **TMDB (Movies & TV)**
   - Keep `TMDB_API_KEY` strictly server-side (never prefix with `NEXT_PUBLIC_`).
   - Support searching and resolving `movie` and `tv` items on the server; store normalized fields: `mediaType` (`"movie" | "tv"`), `externalId`, `title`, `year`, `posterUrl`, `rating`.
   - If `TMDB_API_KEY` is missing in local/CI environments, return a deterministic mock dataset flagged with `isMock: true` so the editor and Culture Shelf remain testable without credentials.

3. **AniList (Anime)**
   - Query `https://graphql.anilist.co` from the server using minimal GraphQL selection sets (`Media(search: ..., type: ANIME)` or by `id`).
   - Cache normalized fields: `mediaType` (`"anime"`), `externalId`, `title`, `year`, `coverUrl`, `format`, `episodes`.
   - Respect AniList rate limits via DB caching; on missing network or rate-limit failure in dev/preview, fall back gracefully to deterministic mock anime items (`isMock: true`) or cached stale data rather than crashing page render.
