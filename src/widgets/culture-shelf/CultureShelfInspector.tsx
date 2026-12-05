"use client";

import {
  ArrowDown,
  ArrowUp,
  Film,
  Loader2,
  Plus,
  Search,
  Sparkles,
  Trash2,
  Tv,
} from "lucide-react";
import { useState, type FormEvent } from "react";
import { generateId } from "@/lib/id";
import type { NormalizedMediaSearchItem } from "@/lib/media-search";
import type { WidgetInspectorProps } from "@/widgets/schema";
import {
  CULTURE_MEDIA_LABELS,
  CULTURE_STATUS_LABELS,
  CultureMediaTypeSchema,
  CultureShelfPropsSchema,
  CultureStatusSchema,
  type CultureMediaType,
  type CultureShelfItem,
  type CultureShelfProps,
  type CultureStatus,
} from "./schema";

const MEDIA_TYPES: CultureMediaType[] = CultureMediaTypeSchema.options;
const STATUS_OPTIONS: CultureStatus[] = CultureStatusSchema.options;

export function CultureShelfInspector({
  props,
  onChangeProps,
}: WidgetInspectorProps<CultureShelfProps>) {
  const [searchType, setSearchType] = useState<CultureMediaType>("anime");
  const [searchQuery, setSearchQuery] = useState("");
  const [searchStatus, setSearchStatus] = useState<CultureStatus>("now-watching");
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [results, setResults] = useState<NormalizedMediaSearchItem[]>([]);
  const [isMockResults, setIsMockResults] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);

  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});
  const [manualTitle, setManualTitle] = useState("");

  const commitProps = (next: CultureShelfProps) => {
    const parsed = CultureShelfPropsSchema.safeParse(next);
    if (parsed.success) {
      onChangeProps(parsed.data);
    }
  };

  const runSearch = async (event?: FormEvent) => {
    event?.preventDefault();
    setSearching(true);
    setSearchError(null);

    try {
      const response = await fetch(
        `/api/media/search?type=${encodeURIComponent(
          searchType,
        )}&q=${encodeURIComponent(searchQuery.trim())}`,
      );
      const data = (await response.json()) as {
        error?: string;
        items?: NormalizedMediaSearchItem[];
        isMock?: boolean;
      };

      if (!response.ok || !Array.isArray(data.items)) {
        throw new Error(data.error ?? "Search failed");
      }

      setResults(data.items);
      setFailedImages({});
      setIsMockResults(Boolean(data.isMock));
      setHasSearched(true);
    } catch {
      setSearchError("Could not load search results. Try again.");
    } finally {
      setSearching(false);
    }
  };

  const addSearchItem = (item: NormalizedMediaSearchItem) => {
    if (props.items.length >= 24) {
      return;
    }

    const nextItem: CultureShelfItem = {
      id: generateId("media"),
      mediaType: item.mediaType,
      externalId: item.externalId,
      title: item.title,
      year: item.year,
      posterUrl: item.posterUrl,
      status: searchStatus,
      rating: item.rating,
      episodes: item.episodes,
    };

    commitProps({
      ...props,
      items: [...props.items, nextItem],
    });
  };

  const addManualItem = () => {
    const trimmed = manualTitle.trim();
    if (!trimmed || props.items.length >= 24) {
      return;
    }

    const nextItem: CultureShelfItem = {
      id: generateId("media"),
      mediaType: searchType,
      title: trimmed.slice(0, 140),
      status: searchStatus,
    };

    commitProps({
      ...props,
      items: [...props.items, nextItem],
    });
    setManualTitle("");
  };

  const updateItem = (itemId: string, patch: Partial<CultureShelfItem>) => {
    commitProps({
      ...props,
      items: props.items.map((item) =>
        item.id === itemId ? { ...item, ...patch } : item,
      ),
    });
  };

  const moveItem = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= props.items.length) {
      return;
    }
    const nextItems = [...props.items];
    const [removed] = nextItems.splice(index, 1);
    if (!removed) {
      return;
    }
    nextItems.splice(target, 0, removed);
    commitProps({ ...props, items: nextItems });
  };

  const removeItem = (itemId: string) => {
    commitProps({
      ...props,
      items: props.items.filter((item) => item.id !== itemId),
    });
  };

  return (
    <div className="flex flex-col gap-4 text-sm">
      <label className="flex flex-col gap-1">
        <span className="text-xs font-semibold text-stone-600">Shelf Title</span>
        <input
          type="text"
          maxLength={80}
          value={props.title}
          onChange={(event) =>
            commitProps({
              ...props,
              title: event.target.value,
            })
          }
          onBlur={() => {
            const trimmed = props.title.trim();
            if (trimmed !== props.title) {
              commitProps({ ...props, title: trimmed });
            }
          }}
          placeholder="Culture Shelf"
          className="rounded-lg border border-stone-200 bg-white px-2.5 py-1.5 text-sm text-stone-900 outline-none focus:border-stone-500"
        />
      </label>

      <div className="flex flex-col gap-1.5">
        <span className="text-xs font-semibold text-stone-600">
          Shelf Layout
        </span>
        <div className="grid grid-cols-2 gap-1.5">
          {(["grid", "list"] as const).map((layout) => (
            <button
              key={layout}
              type="button"
              onClick={() => commitProps({ ...props, layout })}
              className={`rounded-lg border px-2.5 py-1.5 text-xs font-semibold capitalize transition-colors ${
                props.layout === layout
                  ? "border-stone-900 bg-stone-900 text-white"
                  : "border-stone-200 bg-white text-stone-700 hover:bg-stone-100"
              }`}
            >
              {layout}
            </button>
          ))}
        </div>
      </div>

      {/* Media Search Box (AniList + TMDB) */}
      <div className="flex flex-col gap-2.5 rounded-xl border border-stone-200 bg-stone-50 p-3">
        <span className="text-xs font-bold uppercase tracking-wider text-stone-500">
          Search & Add Snapshot
        </span>

        <div className="grid grid-cols-3 gap-1">
          {MEDIA_TYPES.map((type) => {
            const active = searchType === type;
            return (
              <button
                key={type}
                type="button"
                onClick={() => {
                  setSearchType(type);
                  setResults([]);
                  setHasSearched(false);
                }}
                className={`inline-flex items-center justify-center gap-1 rounded-lg border px-2 py-1 text-xs font-semibold ${
                  active
                    ? "border-stone-900 bg-stone-900 text-white"
                    : "border-stone-200 bg-white text-stone-700 hover:bg-stone-100"
                }`}
              >
                {type === "anime" ? (
                  <Sparkles className="h-3 w-3" />
                ) : type === "movie" ? (
                  <Film className="h-3 w-3" />
                ) : (
                  <Tv className="h-3 w-3" />
                )}
                <span>{CULTURE_MEDIA_LABELS[type]}</span>
              </button>
            );
          })}
        </div>

        <label className="flex flex-col gap-1">
          <span className="text-[11px] font-medium text-stone-500">
            Default badge when adding
          </span>
          <select
            value={searchStatus}
            onChange={(event) =>
              setSearchStatus(event.target.value as CultureStatus)
            }
            className="rounded-lg border border-stone-200 bg-white px-2 py-1 text-xs font-medium text-stone-800"
          >
            {STATUS_OPTIONS.map((status) => (
              <option key={status} value={status}>
                {CULTURE_STATUS_LABELS[status]}
              </option>
            ))}
          </select>
        </label>

        <form onSubmit={(e) => void runSearch(e)} className="flex gap-1.5">
          <input
            type="text"
            value={searchQuery}
            onChange={(event) => setSearchQuery(event.target.value)}
            placeholder={
              searchType === "anime"
                ? "Search AniList (e.g. Frieren)…"
                : searchType === "movie"
                  ? "Search Movies (e.g. Past Lives)…"
                  : "Search TV Shows (e.g. Severance)…"
            }
            className="min-w-0 flex-1 rounded-lg border border-stone-200 bg-white px-2.5 py-1.5 text-xs text-stone-900 outline-none focus:border-stone-500"
          />
          <button
            type="submit"
            disabled={searching}
            className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-stone-900 bg-stone-900 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-stone-800 disabled:opacity-50"
          >
            {searching ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Search className="h-3.5 w-3.5" />
            )}
            <span>Go</span>
          </button>
        </form>

        {searchError ? (
          <span className="text-xs font-medium text-red-600">{searchError}</span>
        ) : null}

        {isMockResults ? (
          <span className="rounded-lg border border-amber-200 bg-amber-50 px-2 py-1 text-[11px] text-amber-900">
            Showing built-in mock catalog (live TMDB/network key not required).
          </span>
        ) : null}

        {hasSearched && results.length === 0 ? (
          <span className="text-xs text-stone-500">
            No matches found. Try another keyword or add manually below.
          </span>
        ) : null}

        {results.length > 0 ? (
          <div className="flex max-h-56 flex-col gap-1.5 overflow-y-auto pr-0.5">
            {results.map((item) => (
              <div
                key={`${item.mediaType}-${item.externalId}`}
                className="flex items-center justify-between gap-2 rounded-lg border border-stone-200 bg-white p-1.5"
              >
                <div className="flex min-w-0 items-center gap-2">
                  {item.posterUrl && !failedImages[item.externalId] ? (
                    <img
                      src={item.posterUrl}
                      alt={item.title}
                      loading="lazy"
                      referrerPolicy="no-referrer"
                      onError={() =>
                        setFailedImages((prev) => ({
                          ...prev,
                          [item.externalId]: true,
                        }))
                      }
                      className="h-10 w-7 shrink-0 rounded border border-stone-200 object-cover"
                    />
                  ) : (
                    <div className="flex h-10 w-7 shrink-0 items-center justify-center rounded border border-stone-200 bg-stone-100 text-stone-400">
                      {item.mediaType === "anime" ? (
                        <Sparkles className="h-3.5 w-3.5" />
                      ) : item.mediaType === "movie" ? (
                        <Film className="h-3.5 w-3.5" />
                      ) : (
                        <Tv className="h-3.5 w-3.5" />
                      )}
                    </div>
                  )}
                  <div className="min-w-0">
                    <div className="truncate text-xs font-semibold text-stone-900">
                      {item.title}
                    </div>
                    <div className="text-[10px] text-stone-500">
                      {CULTURE_MEDIA_LABELS[item.mediaType]}
                      {item.year ? ` · ${item.year}` : ""}
                      {item.episodes ? ` · ${item.episodes} ep` : ""}
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => addSearchItem(item)}
                  disabled={props.items.length >= 24}
                  className="inline-flex shrink-0 items-center gap-1 rounded-md border border-stone-300 bg-stone-50 px-2 py-1 text-[11px] font-semibold text-stone-800 hover:bg-stone-100 disabled:opacity-40"
                >
                  <Plus className="h-3 w-3" />
                  <span>Add</span>
                </button>
              </div>
            ))}
          </div>
        ) : null}

        <div className="flex items-center gap-1.5 border-t border-stone-200 pt-2">
          <input
            type="text"
            maxLength={140}
            value={manualTitle}
            onChange={(event) => setManualTitle(event.target.value)}
            placeholder="Or add custom title…"
            className="min-w-0 flex-1 rounded-lg border border-stone-200 bg-white px-2.5 py-1 text-xs text-stone-900 outline-none focus:border-stone-500"
          />
          <button
            type="button"
            onClick={addManualItem}
            disabled={!manualTitle.trim() || props.items.length >= 24}
            className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-stone-300 bg-white px-2 py-1 text-xs font-semibold text-stone-800 hover:bg-stone-100 disabled:opacity-40"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Add</span>
          </button>
        </div>
      </div>

      {/* Existing Shelf Items */}
      <div className="flex flex-col gap-2">
        <span className="text-xs font-bold uppercase tracking-wider text-stone-500">
          Shelf Items ({props.items.length}/24)
        </span>

        {props.items.map((item, index) => (
          <div
            key={item.id}
            className="flex flex-col gap-2 rounded-xl border border-stone-200 bg-stone-50 p-2.5"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="min-w-0">
                <div className="truncate text-xs font-bold text-stone-900">
                  {item.title}
                </div>
                <div className="text-[10px] font-medium uppercase text-stone-500">
                  {CULTURE_MEDIA_LABELS[item.mediaType]}
                  {item.year ? ` · ${item.year}` : ""}
                </div>
              </div>

              <div className="flex shrink-0 items-center gap-1">
                <button
                  type="button"
                  onClick={() => moveItem(index, -1)}
                  disabled={index === 0}
                  title="Move up"
                  className="rounded-md border border-stone-200 bg-white p-1 text-stone-600 hover:bg-stone-100 disabled:opacity-35"
                >
                  <ArrowUp className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => moveItem(index, 1)}
                  disabled={index === props.items.length - 1}
                  title="Move down"
                  className="rounded-md border border-stone-200 bg-white p-1 text-stone-600 hover:bg-stone-100 disabled:opacity-35"
                >
                  <ArrowDown className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => removeItem(item.id)}
                  title="Remove item"
                  className="rounded-md border border-stone-200 bg-white p-1 text-red-600 hover:bg-red-50"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-1.5">
              <select
                aria-label={`Status for ${item.title}`}
                value={item.status}
                onChange={(event) =>
                  updateItem(item.id, {
                    status: event.target.value as CultureStatus,
                  })
                }
                className="rounded-lg border border-stone-200 bg-white px-2 py-1 text-xs font-semibold text-stone-800"
              >
                {STATUS_OPTIONS.map((status) => (
                  <option key={status} value={status}>
                    {CULTURE_STATUS_LABELS[status]}
                  </option>
                ))}
              </select>

              <input
                type="text"
                maxLength={140}
                value={item.note ?? ""}
                onChange={(event) =>
                  updateItem(item.id, {
                    note: event.target.value ? event.target.value : undefined,
                  })
                }
                onBlur={() => {
                  const trimmed = (item.note ?? "").trim();
                  const next = trimmed || undefined;
                  if (next !== item.note) {
                    updateItem(item.id, { note: next });
                  }
                }}
                placeholder="Optional micro-note…"
                className="rounded-lg border border-stone-200 bg-white px-2 py-1 text-xs text-stone-800 outline-none focus:border-stone-500"
              />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
