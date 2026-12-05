"use client";

import { Disc3, Loader2, RefreshCw } from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";
import type { WidgetInspectorProps } from "@/widgets/schema";
import {
  SpotifyEmbedPropsSchema,
  parseSpotifyUrl,
  type SpotifyEmbedProps,
} from "./schema";

export function SpotifyEmbedInspector({
  id,
  props,
  onChangeProps,
}: WidgetInspectorProps<SpotifyEmbedProps>) {
  const [urlInput, setUrlInput] = useState(props.spotifyUrl);
  const [titleDraft, setTitleDraft] = useState(props.title);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    setUrlInput(props.spotifyUrl);
    setErrorMessage(null);
    setStatusMessage(null);
  }, [id, props.spotifyUrl]);

  useEffect(() => {
    setTitleDraft(props.title);
  }, [id, props.title]);

  const commitProps = (next: SpotifyEmbedProps) => {
    const parsed = SpotifyEmbedPropsSchema.safeParse(next);
    if (parsed.success) {
      onChangeProps(parsed.data);
    }
  };

  const resolveAndApplyUrl = async (rawUrl: string) => {
    const parsedUrl = parseSpotifyUrl(rawUrl);
    if (!parsedUrl) {
      setErrorMessage(
        "Paste an open.spotify.com track, album, or playlist URL.",
      );
      setStatusMessage(null);
      return;
    }

    setErrorMessage(null);
    setLoading(true);
    setStatusMessage("Fetching Spotify metadata…");

    try {
      const response = await fetch(
        `/api/media/spotify?url=${encodeURIComponent(parsedUrl.spotifyUrl)}`,
      );
      const data = (await response.json()) as {
        error?: string;
        spotifyUrl?: string;
        embedUrl?: string;
        itemType?: SpotifyEmbedProps["itemType"];
        spotifyId?: string;
        title?: string;
        authorName?: string;
        thumbnailUrl?: string;
        isFallback?: boolean;
        resolvedAt?: string;
      };

      if (!response.ok || !data.spotifyUrl || !data.embedUrl) {
        throw new Error(data.error ?? "Could not resolve Spotify URL");
      }

      commitProps({
        ...props,
        spotifyUrl: data.spotifyUrl,
        embedUrl: data.embedUrl,
        itemType: data.itemType ?? parsedUrl.itemType,
        spotifyId: data.spotifyId ?? parsedUrl.spotifyId,
        title: data.title ?? props.title,
        authorName: data.authorName,
        thumbnailUrl: data.thumbnailUrl,
        isFallback: Boolean(data.isFallback),
        resolvedAt: data.resolvedAt,
      });

      setStatusMessage(
        data.isFallback
          ? "Using embedded player with fallback card info."
          : "Metadata synced and cached.",
      );
    } catch {
      commitProps({
        ...props,
        spotifyUrl: parsedUrl.spotifyUrl,
        embedUrl: parsedUrl.embedUrl,
        itemType: parsedUrl.itemType,
        spotifyId: parsedUrl.spotifyId,
        isFallback: true,
        resolvedAt: new Date().toISOString(),
      });
      setStatusMessage("Updated embed URL with offline fallback metadata.");
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    void resolveAndApplyUrl(urlInput);
  };

  return (
    <div className="flex flex-col gap-3.5 text-sm">
      <form onSubmit={handleSubmit} className="flex flex-col gap-2">
        <label className="flex flex-col gap-1">
          <span className="text-xs font-semibold text-stone-600">
            Spotify URL (track, album, or playlist)
          </span>
          <input
            type="url"
            value={urlInput}
            onChange={(event) => {
              const nextValue = event.target.value;
              setUrlInput(nextValue);
              setErrorMessage(null);
            }}
            onPaste={(event) => {
              const pasted = event.clipboardData.getData("text");
              if (parseSpotifyUrl(pasted)) {
                event.preventDefault();
                setUrlInput(pasted);
                void resolveAndApplyUrl(pasted);
              }
            }}
            placeholder="https://open.spotify.com/track/..."
            className="rounded-lg border border-stone-200 bg-white px-2.5 py-1.5 text-xs text-stone-900 outline-none focus:border-stone-500"
          />
        </label>

        <button
          type="submit"
          disabled={loading}
          className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-stone-900 bg-stone-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-stone-800 disabled:opacity-50"
        >
          {loading ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : (
            <RefreshCw className="h-3.5 w-3.5" />
          )}
          <span>{loading ? "Loading…" : "Load Spotify Card"}</span>
        </button>

        {errorMessage ? (
          <span className="text-xs font-medium text-red-600">
            {errorMessage}
          </span>
        ) : statusMessage ? (
          <span className="text-[11px] font-medium text-stone-500">
            {statusMessage}
          </span>
        ) : null}
      </form>

      <div className="flex items-center gap-2.5 rounded-xl border border-stone-200 bg-stone-50 p-2.5">
        {props.thumbnailUrl ? (
          <img
            src={props.thumbnailUrl}
            alt={props.title}
            loading="lazy"
            referrerPolicy="no-referrer"
            className="h-10 w-10 shrink-0 rounded-lg border border-stone-200 object-cover"
          />
        ) : (
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-stone-200 bg-white text-stone-500">
            <Disc3 className="h-4 w-4" />
          </div>
        )}
        <div className="min-w-0">
          <div className="truncate text-xs font-bold text-stone-900">
            {props.title}
          </div>
          <div className="truncate text-[11px] text-stone-500">
            {props.itemType.toUpperCase()}
            {props.authorName ? ` · ${props.authorName}` : ""}
          </div>
        </div>
      </div>

      <label className="flex flex-col gap-1">
        <span className="text-xs font-semibold text-stone-600">Card Title</span>
        <input
          type="text"
          maxLength={120}
          value={titleDraft}
          onChange={(event) => {
            const value = event.target.value;
            setTitleDraft(value);
            if (value.trim()) {
              commitProps({ ...props, title: value });
            }
          }}
          onBlur={() => {
            const trimmed = titleDraft.trim();
            if (!trimmed) {
              setTitleDraft(props.title);
              return;
            }
            setTitleDraft(trimmed);
            if (trimmed !== props.title) {
              commitProps({ ...props, title: trimmed });
            }
          }}
          className="rounded-lg border border-stone-200 bg-white px-2.5 py-1.5 text-sm text-stone-900 outline-none focus:border-stone-500"
        />
      </label>

      <label className="flex flex-col gap-1">
        <span className="text-xs font-semibold text-stone-600">
          Artist / Curator
        </span>
        <input
          type="text"
          maxLength={120}
          value={props.authorName ?? ""}
          onChange={(event) =>
            commitProps({
              ...props,
              authorName: event.target.value ? event.target.value : undefined,
            })
          }
          onBlur={() => {
            const trimmed = (props.authorName ?? "").trim();
            const next = trimmed || undefined;
            if (next !== props.authorName) {
              commitProps({ ...props, authorName: next });
            }
          }}
          placeholder="Optional artist or playlist author"
          className="rounded-lg border border-stone-200 bg-white px-2.5 py-1.5 text-sm text-stone-900 outline-none focus:border-stone-500"
        />
      </label>

      <div className="flex flex-col gap-2 rounded-xl border border-stone-200 bg-stone-50 p-2.5">
        <label className="flex items-center justify-between gap-2 text-xs font-medium text-stone-700">
          <span>Show card header above player</span>
          <input
            type="checkbox"
            checked={props.showHeader}
            onChange={(event) =>
              commitProps({ ...props, showHeader: event.target.checked })
            }
          />
        </label>
        <label className="flex items-center justify-between gap-2 text-xs font-medium text-stone-700">
          <span>Compact player height (80px)</span>
          <input
            type="checkbox"
            checked={props.compact}
            onChange={(event) =>
              commitProps({ ...props, compact: event.target.checked })
            }
          />
        </label>
      </div>
    </div>
  );
}
