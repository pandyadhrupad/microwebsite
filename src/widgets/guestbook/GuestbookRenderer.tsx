"use client";

import {
  BookHeart,
  CheckCircle2,
  Eraser,
  Film,
  Music2,
  PenTool,
  Pin,
  Sparkles,
  Tv,
  Undo2,
} from "lucide-react";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type FormEvent,
  type PointerEvent as ReactPointerEvent,
} from "react";
import { SafeDoodleSvg } from "@/components/shared/SafeDoodleSvg";
import type { PublicGuestbookEntryDto } from "@/lib/submissions";
import { buildWidgetInlineStyle, type WidgetRendererProps } from "@/widgets/schema";
import {
  DOODLE_COLORS,
  DOODLE_HEIGHT,
  DOODLE_WIDTH,
  GUESTBOOK_STAMPS,
  MAX_DOODLE_STROKES,
  MAX_POINTS_PER_STROKE,
  MediaRecommendationSchema,
  type DoodlePoint,
  type DoodleStroke,
  type GuestbookProps,
  type MediaRecommendation,
} from "./schema";

const MEDIA_BADGE_LABELS: Record<MediaRecommendation["mediaType"], string> = {
  song: "Song",
  movie: "Movie",
  anime: "Anime",
};

function MediaBadgeIcon({ type }: { type: MediaRecommendation["mediaType"] }) {
  if (type === "song") {
    return <Music2 className="h-3 w-3" />;
  }
  if (type === "movie") {
    return <Film className="h-3 w-3" />;
  }
  return <Tv className="h-3 w-3" />;
}

const PREVIEW_SAMPLE_ENTRIES: PublicGuestbookEntryDto[] = [
  {
    id: "preview-sample-1",
    senderName: "Kai",
    message: "Approved guestbook notes, stamps, doodles & picks appear here!",
    stamp: "✨",
    doodleStrokes: null,
    mediaRec: {
      mediaType: "song",
      title: "Midnight City",
      creatorOrYear: "M83",
    },
    pinned: true,
    createdAt: new Date().toISOString(),
  },
];

export function GuestbookRenderer({
  props,
  style,
  pageId,
  isPreview,
}: WidgetRendererProps<GuestbookProps>) {
  const [tab, setTab] = useState<"board" | "sign">("board");
  const [entries, setEntries] = useState<PublicGuestbookEntryDto[]>([]);
  const [loadingEntries, setLoadingEntries] = useState(false);

  // Form state
  const [senderName, setSenderName] = useState("");
  const [message, setMessage] = useState("");
  const [stamp, setStamp] = useState<(typeof GUESTBOOK_STAMPS)[number]>("✨");
  const [honeypot, setHoneypot] = useState("");

  // Media recommendation state
  const [includeMedia, setIncludeMedia] = useState(false);
  const [mediaType, setMediaType] =
    useState<MediaRecommendation["mediaType"]>("song");
  const [mediaTitle, setMediaTitle] = useState("");
  const [mediaCreator, setMediaCreator] = useState("");

  // Doodle canvas state
  const [showDoodlePad, setShowDoodlePad] = useState(false);
  const [doodleColor, setDoodleColor] =
    useState<(typeof DOODLE_COLORS)[number]>("#1F1B18");
  const [strokes, setStrokes] = useState<DoodleStroke[]>([]);
  const activeStrokeRef = useRef<DoodleStroke | null>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitSuccess, setSubmitSuccess] = useState<string | null>(null);

  const isLivePage = Boolean(pageId && pageId !== "editor-draft" && !isPreview);

  const fetchApprovedEntries = useCallback(async () => {
    if (!isLivePage || !pageId) {
      setEntries(PREVIEW_SAMPLE_ENTRIES);
      return;
    }

    setLoadingEntries(true);
    try {
      const response = await fetch(
        `/api/widgets/guestbook?pageId=${encodeURIComponent(pageId)}&limit=${props.maxVisibleEntries}`,
      );
      if (!response.ok) {
        return;
      }
      const data = (await response.json()) as {
        entries?: PublicGuestbookEntryDto[];
      };
      if (Array.isArray(data.entries)) {
        setEntries(data.entries);
      }
    } catch {
      // Keep current entries if network is unavailable.
    } finally {
      setLoadingEntries(false);
    }
  }, [isLivePage, pageId, props.maxVisibleEntries]);

  useEffect(() => {
    void fetchApprovedEntries();
  }, [fetchApprovedEntries]);

  const redrawCanvas = useCallback((allStrokes: DoodleStroke[]) => {
    const canvas = canvasRef.current;
    if (!canvas) {
      return;
    }
    const ctx = canvas.getContext("2d");
    if (!ctx) {
      return;
    }
    ctx.clearRect(0, 0, DOODLE_WIDTH, DOODLE_HEIGHT);
    ctx.fillStyle = "#FFFDF8";
    ctx.fillRect(0, 0, DOODLE_WIDTH, DOODLE_HEIGHT);

    for (const stroke of allStrokes) {
      if (stroke.points.length < 2) {
        continue;
      }
      ctx.strokeStyle = stroke.color;
      ctx.lineWidth = stroke.size;
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.beginPath();
      const first = stroke.points[0]!;
      ctx.moveTo(first.x, first.y);
      for (let i = 1; i < stroke.points.length; i += 1) {
        const pt = stroke.points[i]!;
        ctx.lineTo(pt.x, pt.y);
      }
      ctx.stroke();
    }
  }, []);

  useEffect(() => {
    if (showDoodlePad) {
      redrawCanvas(strokes);
    }
  }, [showDoodlePad, strokes, redrawCanvas]);

  const getCanvasPoint = (
    event: ReactPointerEvent<HTMLCanvasElement>,
  ): DoodlePoint => {
    const canvas = canvasRef.current;
    if (!canvas) {
      return { x: 0, y: 0 };
    }
    const rect = canvas.getBoundingClientRect();
    const scaleX = rect.width > 0 ? DOODLE_WIDTH / rect.width : 1;
    const scaleY = rect.height > 0 ? DOODLE_HEIGHT / rect.height : 1;
    const x = Math.max(
      0,
      Math.min(DOODLE_WIDTH, (event.clientX - rect.left) * scaleX),
    );
    const y = Math.max(
      0,
      Math.min(DOODLE_HEIGHT, (event.clientY - rect.top) * scaleY),
    );
    return {
      x: Math.round(x * 10) / 10,
      y: Math.round(y * 10) / 10,
    };
  };

  const handleDoodlePointerDown = (
    event: ReactPointerEvent<HTMLCanvasElement>,
  ) => {
    if (strokes.length >= MAX_DOODLE_STROKES) {
      return;
    }
    event.currentTarget.setPointerCapture(event.pointerId);
    const pt = getCanvasPoint(event);
    const newStroke: DoodleStroke = {
      color: doodleColor,
      size: 4,
      points: [pt, { x: Math.min(DOODLE_WIDTH, pt.x + 0.5), y: pt.y }],
    };
    activeStrokeRef.current = newStroke;
    redrawCanvas([...strokes, newStroke]);
  };

  const handleDoodlePointerMove = (
    event: ReactPointerEvent<HTMLCanvasElement>,
  ) => {
    const active = activeStrokeRef.current;
    if (!active) {
      return;
    }
    if (active.points.length >= MAX_POINTS_PER_STROKE) {
      return;
    }
    const pt = getCanvasPoint(event);
    const last = active.points[active.points.length - 1];
    if (last && Math.hypot(pt.x - last.x, pt.y - last.y) < 2) {
      return;
    }
    active.points.push(pt);
    redrawCanvas([...strokes, active]);
  };

  const finishDoodleStroke = () => {
    const active = activeStrokeRef.current;
    if (!active) {
      return;
    }
    activeStrokeRef.current = null;
    if (active.points.length >= 2) {
      setStrokes((prev) => [...prev.slice(0, MAX_DOODLE_STROKES - 1), active]);
    }
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setSubmitError(null);
    setSubmitSuccess(null);

    if (!message.trim()) {
      setSubmitError("Please write a short guestbook note.");
      return;
    }

    let mediaRecPayload: MediaRecommendation | null = null;
    if (props.allowMediaRec && includeMedia && mediaTitle.trim()) {
      const parsedMedia = MediaRecommendationSchema.safeParse({
        mediaType,
        title: mediaTitle.trim(),
        creatorOrYear: mediaCreator.trim() || undefined,
      });
      if (!parsedMedia.success) {
        setSubmitError("Check your media recommendation title.");
        return;
      }
      mediaRecPayload = parsedMedia.data;
    }

    if (!isLivePage || !pageId) {
      setSubmitSuccess(
        "Draft preview only — publish your page so visitors can sign your guestbook.",
      );
      return;
    }

    setSubmitting(true);
    try {
      const response = await fetch("/api/widgets/guestbook", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          pageId,
          senderName: senderName.trim(),
          message: message.trim(),
          stamp,
          doodleStrokes:
            props.allowDoodles && strokes.length > 0
              ? {
                  width: DOODLE_WIDTH,
                  height: DOODLE_HEIGHT,
                  strokes,
                }
              : null,
          mediaRec: mediaRecPayload,
          honeypot,
        }),
      });

      const data = (await response.json().catch(() => ({}))) as {
        error?: string;
        message?: string;
      };

      if (!response.ok) {
        setSubmitError(
          data.error ?? "Could not submit your guestbook entry.",
        );
        return;
      }

      setSubmitSuccess(
        data.message ??
          "Thanks for signing! Your note is pending owner approval.",
      );
      setSenderName("");
      setMessage("");
      setStrokes([]);
      setShowDoodlePad(false);
      setIncludeMedia(false);
      setMediaTitle("");
      setMediaCreator("");
      setHoneypot("");
    } catch {
      setSubmitError("Network error while submitting guestbook note.");
    } finally {
      setSubmitting(false);
    }
  };

  const inlineStyle = buildWidgetInlineStyle(style);
  const cardStyle: CSSProperties = {
    backgroundColor: "var(--mp-surface-bg)",
    borderColor: "var(--mp-surface-border)",
    color: "var(--mp-fg)",
    ...inlineStyle,
  };

  const visibleEntries = entries.slice(0, props.maxVisibleEntries);

  return (
    <article
      className="flex h-full w-full flex-col gap-3 overflow-hidden rounded-2xl border p-4 sm:p-5"
      style={cardStyle}
    >
      {/* Header + View Switch */}
      <header className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <BookHeart
              className="h-4 w-4 shrink-0"
              style={{ color: "var(--mp-accent)" }}
            />
            <h3 className="m-0 truncate text-sm font-bold tracking-tight sm:text-base">
              {props.title}
            </h3>
          </div>
          {props.subtitle ? (
            <p
              className="m-0 mt-0.5 line-clamp-1 text-xs"
              style={{ color: "var(--mp-muted-fg)" }}
            >
              {props.subtitle}
            </p>
          ) : null}
        </div>

        <div
          className="inline-flex shrink-0 items-center gap-1 rounded-full border p-0.5"
          style={{
            borderColor: "var(--mp-surface-border)",
            backgroundColor: "var(--mp-bg)",
          }}
        >
          <button
            type="button"
            onClick={() => setTab("board")}
            className="rounded-full px-2.5 py-1 text-[11px] font-semibold transition-colors"
            style={
              tab === "board"
                ? {
                    backgroundColor: "var(--mp-accent)",
                    color: "var(--mp-accent-fg)",
                  }
                : { color: "var(--mp-muted-fg)" }
            }
          >
            Notes ({visibleEntries.length})
          </button>
          <button
            type="button"
            onClick={() => {
              setSubmitError(null);
              setSubmitSuccess(null);
              setTab("sign");
            }}
            className="rounded-full px-2.5 py-1 text-[11px] font-semibold transition-colors"
            style={
              tab === "sign"
                ? {
                    backgroundColor: "var(--mp-accent)",
                    color: "var(--mp-accent-fg)",
                  }
                : { color: "var(--mp-muted-fg)" }
            }
          >
            + Sign
          </button>
        </div>
      </header>

      {/* Body */}
      <div className="min-h-0 flex-1 overflow-y-auto pr-0.5">
        {tab === "board" ? (
          loadingEntries && visibleEntries.length === 0 ? (
            <div
              className="flex h-full min-h-[120px] items-center justify-center rounded-xl border border-dashed p-4 text-xs"
              style={{
                borderColor: "var(--mp-surface-border)",
                color: "var(--mp-muted-fg)",
              }}
            >
              Loading approved notes…
            </div>
          ) : visibleEntries.length === 0 ? (
            <div
              className="flex h-full min-h-[120px] flex-col items-center justify-center gap-2 rounded-xl border border-dashed p-4 text-center"
              style={{ borderColor: "var(--mp-surface-border)" }}
            >
              <Sparkles
                className="h-5 w-5"
                style={{ color: "var(--mp-accent)" }}
              />
              <p
                className="m-0 text-xs"
                style={{ color: "var(--mp-muted-fg)" }}
              >
                No approved notes yet. Be the first to sign!
              </p>
              <button
                type="button"
                onClick={() => setTab("sign")}
                className="rounded-full px-3 py-1 text-xs font-semibold"
                style={{
                  backgroundColor: "var(--mp-accent)",
                  color: "var(--mp-accent-fg)",
                }}
              >
                Sign Guestbook
              </button>
            </div>
          ) : (
            <ul className="m-0 flex list-none flex-col gap-2.5 p-0">
              {visibleEntries.map((entry) => {
                const parsedMedia = entry.mediaRec
                  ? MediaRecommendationSchema.safeParse(entry.mediaRec)
                  : null;
                return (
                  <li
                    key={entry.id}
                    className="flex flex-col gap-2 rounded-xl border p-3"
                    style={{
                      backgroundColor: "var(--mp-bg)",
                      borderColor: "var(--mp-surface-border)",
                    }}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex min-w-0 items-center gap-1.5">
                        <span
                          aria-hidden="true"
                          className="text-base leading-none"
                        >
                          {entry.stamp ?? "✨"}
                        </span>
                        <span className="truncate text-xs font-bold">
                          {entry.senderName || "Anonymous"}
                        </span>
                      </div>
                      {entry.pinned ? (
                        <span
                          className="inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider"
                          style={{
                            backgroundColor: "var(--mp-pill-bg)",
                            color: "var(--mp-accent)",
                          }}
                        >
                          <Pin className="h-2.5 w-2.5" />
                          <span>Pinned</span>
                        </span>
                      ) : null}
                    </div>

                    <p className="m-0 whitespace-pre-line break-words text-xs leading-relaxed opacity-90">
                      {entry.message}
                    </p>

                    {entry.doodleStrokes ? (
                      <SafeDoodleSvg
                        doodle={entry.doodleStrokes}
                        className="h-20 w-full rounded-lg border border-black/10 bg-[#FFFDF8]"
                      />
                    ) : null}

                    {parsedMedia?.success ? (
                      <div
                        className="inline-flex w-fit max-w-full items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-medium"
                        style={{
                          backgroundColor: "var(--mp-pill-bg)",
                          borderColor: "var(--mp-pill-border)",
                          color: "var(--mp-pill-fg)",
                        }}
                      >
                        <MediaBadgeIcon type={parsedMedia.data.mediaType} />
                        <span className="font-bold">
                          {MEDIA_BADGE_LABELS[parsedMedia.data.mediaType]}:
                        </span>
                        <span className="truncate">
                          {parsedMedia.data.title}
                        </span>
                        {parsedMedia.data.creatorOrYear ? (
                          <span className="opacity-70">
                            · {parsedMedia.data.creatorOrYear}
                          </span>
                        ) : null}
                      </div>
                    ) : null}
                  </li>
                );
              })}
            </ul>
          )
        ) : submitSuccess ? (
          <div className="flex flex-col gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-emerald-900">
            <div className="flex items-start gap-2">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
              <p className="m-0 text-xs font-medium leading-relaxed">
                {submitSuccess}
              </p>
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setSubmitSuccess(null)}
                className="rounded-full border border-emerald-300 bg-white px-3 py-1 text-xs font-semibold text-emerald-900"
              >
                Leave another
              </button>
              <button
                type="button"
                onClick={() => setTab("board")}
                className="rounded-full bg-stone-900 px-3 py-1 text-xs font-semibold text-white"
              >
                Back to notes
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="flex flex-col gap-2.5">
            {/* Visually hidden honeypot */}
            <div
              aria-hidden="true"
              style={{
                position: "absolute",
                left: "-9999px",
                width: "1px",
                height: "1px",
                overflow: "hidden",
                opacity: 0,
                pointerEvents: "none",
              }}
            >
              <label>
                Company
                <input
                  type="text"
                  name="company"
                  tabIndex={-1}
                  autoComplete="off"
                  value={honeypot}
                  onChange={(event) => setHoneypot(event.target.value)}
                />
              </label>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <input
                type="text"
                maxLength={60}
                value={senderName}
                onChange={(event) => setSenderName(event.target.value)}
                placeholder="Your name (optional)"
                className="min-w-[130px] flex-1 rounded-xl border px-2.5 py-1.5 text-xs outline-none"
                style={{
                  backgroundColor: "var(--mp-bg)",
                  borderColor: "var(--mp-surface-border)",
                  color: "var(--mp-fg)",
                }}
              />
              <div className="flex flex-wrap items-center gap-1">
                {GUESTBOOK_STAMPS.map((emoji) => {
                  const active = stamp === emoji;
                  return (
                    <button
                      key={emoji}
                      type="button"
                      onClick={() => setStamp(emoji)}
                      aria-label={`Select stamp ${emoji}`}
                      className="flex h-7 w-7 items-center justify-center rounded-lg border text-sm transition-transform"
                      style={{
                        borderColor: active
                          ? "var(--mp-accent)"
                          : "var(--mp-surface-border)",
                        backgroundColor: active
                          ? "var(--mp-pill-bg)"
                          : "var(--mp-bg)",
                        transform: active ? "scale(1.06)" : undefined,
                      }}
                    >
                      {emoji}
                    </button>
                  );
                })}
              </div>
            </div>

            <textarea
              rows={2}
              maxLength={360}
              required
              value={message}
              onChange={(event) => setMessage(event.target.value)}
              placeholder="Write a kind note or hello…"
              className="resize-none rounded-xl border px-2.5 py-2 text-xs outline-none"
              style={{
                backgroundColor: "var(--mp-bg)",
                borderColor: "var(--mp-surface-border)",
                color: "var(--mp-fg)",
              }}
            />

            {/* Optional Add-ons Toggles */}
            <div className="flex flex-wrap items-center gap-1.5">
              {props.allowDoodles ? (
                <button
                  type="button"
                  onClick={() => setShowDoodlePad((prev) => !prev)}
                  className="inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-semibold"
                  style={{
                    borderColor: showDoodlePad
                      ? "var(--mp-accent)"
                      : "var(--mp-surface-border)",
                    backgroundColor: showDoodlePad
                      ? "var(--mp-pill-bg)"
                      : "var(--mp-bg)",
                    color: "var(--mp-fg)",
                  }}
                >
                  <PenTool className="h-3 w-3" />
                  <span>
                    {showDoodlePad ? "Hide Doodle Pad" : "Add Doodle"}
                    {strokes.length > 0 ? ` (${strokes.length})` : ""}
                  </span>
                </button>
              ) : null}

              {props.allowMediaRec ? (
                <button
                  type="button"
                  onClick={() => setIncludeMedia((prev) => !prev)}
                  className="inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-semibold"
                  style={{
                    borderColor: includeMedia
                      ? "var(--mp-accent)"
                      : "var(--mp-surface-border)",
                    backgroundColor: includeMedia
                      ? "var(--mp-pill-bg)"
                      : "var(--mp-bg)",
                    color: "var(--mp-fg)",
                  }}
                >
                  <Music2 className="h-3 w-3" />
                  <span>
                    {includeMedia ? "Hide Media Rec" : "Recommend Song/Film/Anime"}
                  </span>
                </button>
              ) : null}
            </div>

            {props.allowDoodles && showDoodlePad ? (
              <div
                className="flex flex-col gap-1.5 rounded-xl border p-2"
                style={{
                  backgroundColor: "var(--mp-bg)",
                  borderColor: "var(--mp-surface-border)",
                }}
              >
                <div className="flex flex-wrap items-center justify-between gap-1.5">
                  <div className="flex items-center gap-1">
                    {DOODLE_COLORS.map((hex) => (
                      <button
                        key={hex}
                        type="button"
                        aria-label={`Doodle color ${hex}`}
                        onClick={() => setDoodleColor(hex)}
                        className="h-4 w-4 rounded-full border"
                        style={{
                          backgroundColor: hex,
                          borderColor:
                            doodleColor === hex ? "#111111" : "transparent",
                          transform:
                            doodleColor === hex ? "scale(1.2)" : undefined,
                        }}
                      />
                    ))}
                  </div>
                  <div className="flex items-center gap-1 text-[10px]">
                    <span style={{ color: "var(--mp-muted-fg)" }}>
                      {strokes.length}/{MAX_DOODLE_STROKES}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setStrokes((prev) => prev.slice(0, prev.length - 1))
                      }
                      disabled={strokes.length === 0}
                      className="inline-flex items-center gap-0.5 rounded border px-1.5 py-0.5 disabled:opacity-40"
                      style={{ borderColor: "var(--mp-surface-border)" }}
                    >
                      <Undo2 className="h-2.5 w-2.5" />
                      <span>Undo</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setStrokes([])}
                      disabled={strokes.length === 0}
                      className="inline-flex items-center gap-0.5 rounded border px-1.5 py-0.5 disabled:opacity-40"
                      style={{ borderColor: "var(--mp-surface-border)" }}
                    >
                      <Eraser className="h-2.5 w-2.5" />
                      <span>Clear</span>
                    </button>
                  </div>
                </div>
                <canvas
                  ref={canvasRef}
                  width={DOODLE_WIDTH}
                  height={DOODLE_HEIGHT}
                  onPointerDown={handleDoodlePointerDown}
                  onPointerMove={handleDoodlePointerMove}
                  onPointerUp={finishDoodleStroke}
                  onPointerCancel={finishDoodleStroke}
                  className="h-28 w-full cursor-crosshair touch-none rounded-lg border border-stone-200 bg-[#FFFDF8]"
                  style={{ touchAction: "none" }}
                />
              </div>
            ) : null}

            {props.allowMediaRec && includeMedia ? (
              <div
                className="grid grid-cols-[90px_1fr] gap-1.5 rounded-xl border p-2"
                style={{
                  backgroundColor: "var(--mp-bg)",
                  borderColor: "var(--mp-surface-border)",
                }}
              >
                <select
                  aria-label="Recommendation type"
                  value={mediaType}
                  onChange={(event) =>
                    setMediaType(
                      event.target.value as MediaRecommendation["mediaType"],
                    )
                  }
                  className="rounded-lg border px-2 py-1 text-xs"
                  style={{
                    backgroundColor: "var(--mp-surface-bg)",
                    borderColor: "var(--mp-surface-border)",
                    color: "var(--mp-fg)",
                  }}
                >
                  <option value="song">Song</option>
                  <option value="movie">Movie</option>
                  <option value="anime">Anime</option>
                </select>
                <input
                  type="text"
                  maxLength={100}
                  value={mediaTitle}
                  onChange={(event) => setMediaTitle(event.target.value)}
                  placeholder="Title (e.g. Spirited Away)"
                  className="rounded-lg border px-2 py-1 text-xs outline-none"
                  style={{
                    backgroundColor: "var(--mp-surface-bg)",
                    borderColor: "var(--mp-surface-border)",
                    color: "var(--mp-fg)",
                  }}
                />
                <input
                  type="text"
                  maxLength={60}
                  value={mediaCreator}
                  onChange={(event) => setMediaCreator(event.target.value)}
                  placeholder="Artist / Director / Year (optional)"
                  className="col-span-2 rounded-lg border px-2 py-1 text-xs outline-none"
                  style={{
                    backgroundColor: "var(--mp-surface-bg)",
                    borderColor: "var(--mp-surface-border)",
                    color: "var(--mp-fg)",
                  }}
                />
              </div>
            ) : null}

            {submitError ? (
              <p className="m-0 rounded-lg border border-red-200 bg-red-50 px-2.5 py-1.5 text-[11px] font-medium text-red-700">
                {submitError}
              </p>
            ) : null}

            <div className="flex items-center justify-between gap-2 pt-0.5">
              <span
                className="text-[10px]"
                style={{ color: "var(--mp-muted-fg)" }}
              >
                Reviewed before appearing publicly
              </span>
              <button
                type="submit"
                disabled={submitting}
                className="rounded-full px-3.5 py-1.5 text-xs font-bold transition-transform hover:-translate-y-0.5 disabled:opacity-50"
                style={{
                  backgroundColor: "var(--mp-accent)",
                  color: "var(--mp-accent-fg)",
                }}
              >
                {submitting ? "Submitting…" : "Send to Guestbook"}
              </button>
            </div>
          </form>
        )}
      </div>
    </article>
  );
}
