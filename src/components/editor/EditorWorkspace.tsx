"use client";

import {
  Check,
  Eye,
  Inbox,
  LayoutGrid,
  Monitor,
  Palette,
  Pencil,
  Plus,
  Redo2,
  Rocket,
  RotateCcw,
  SlidersHorizontal,
  Smartphone,
  Sparkles,
  SwatchBook,
  Undo2,
} from "lucide-react";
import Link from "next/link";
import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type CSSProperties,
} from "react";
import { BentoGrid } from "@/components/renderer/BentoGrid";
import { CanvasSurface } from "@/components/renderer/CanvasSurface";
import {
  cloneTemplateDocument,
  type StarterTemplateId,
} from "@/data/templates";
import { sanitizeAndScopeCustomCss } from "@/lib/css-sanitizer";
import {
  clearDraftStorage,
  loadDraftFromStorage,
  saveDraftToStorage,
} from "@/lib/editor-storage";
import {
  adjustWidgetZIndex,
  clampCanvasGeometry,
  reorderBentoWidgets,
  stepBentoWidgetOrder,
  updateWidgetBentoGeometry,
  type ZIndexAction,
} from "@/lib/geometry";
import {
  areSnapshotsEqual,
  createHistoryState,
  pushHistory,
  redoHistory,
  resetHistory,
  undoHistory,
  type HistoryState,
} from "@/lib/history";
import { getThemePreset } from "@/lib/themes";
import {
  PageDocumentSchema,
  createWidgetInstance,
  listWidgetDefinitions,
  type PageDocument,
  type WidgetInstance,
  type WidgetType,
} from "@/widgets/registry";
import type {
  BentoGeometry,
  CanvasGeometry,
  LayoutMode,
  PublicProfile,
  ThemeSettings,
  WidgetStyle,
} from "@/widgets/schema";
import type { AuthUserSummary } from "@/components/auth/AuthSignInCard";
import type { OwnedPageSummary } from "@/lib/pages";
import { EditorBentoSurface } from "./EditorBentoSurface";
import { EditorCanvasSurface } from "./EditorCanvasSurface";
import { PublishModal } from "./PublishModal";
import { TemplatesModal } from "./TemplatesModal";
import { ThemePanel } from "./ThemePanel";
import { WidgetInspectorPanel } from "./WidgetInspectorPanel";

const EDITOR_PAGE_ID = "editor-draft";

type SidebarTab = "inspector" | "theme";
type ViewportMode = "desktop" | "mobile";

function isEditableElement(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) {
    return false;
  }
  const tag = target.tagName;
  return (
    tag === "INPUT" ||
    tag === "TEXTAREA" ||
    tag === "SELECT" ||
    target.isContentEditable ||
    Boolean(target.closest('[contenteditable="true"], [contenteditable=""]'))
  );
}

export function EditorWorkspace() {
  const [history, setHistory] = useState<HistoryState<PageDocument>>(() =>
    createHistoryState(cloneTemplateDocument("scrapbook-collage")),
  );
  const [dragWidgets, setDragWidgets] = useState<WidgetInstance[] | null>(null);
  const [hydrated, setHydrated] = useState(false);
  const [activeTemplateId, setActiveTemplateId] = useState<string | undefined>(
    "scrapbook-collage",
  );
  const [storageNotice, setStorageNotice] = useState<string | null>(null);
  const [lastSavedAt, setLastSavedAt] = useState<string | null>(null);

  const [selectedWidgetId, setSelectedWidgetId] = useState<string | null>(null);
  const [sidebarTab, setSidebarTab] = useState<SidebarTab>("inspector");
  const [viewportMode, setViewportMode] = useState<ViewportMode>("desktop");
  const [isPreviewMode, setIsPreviewMode] = useState(false);
  const [templatesOpen, setTemplatesOpen] = useState(false);
  const [publishOpen, setPublishOpen] = useState(false);

  const [authUser, setAuthUser] = useState<AuthUserSummary | null>(null);
  const [ownedPages, setOwnedPages] = useState<OwnedPageSummary[]>([]);
  const [devAuthAvailable, setDevAuthAvailable] = useState(true);

  const widgetDefinitions = useMemo(() => listWidgetDefinitions(), []);

  useEffect(() => {
    const loaded = loadDraftFromStorage("scrapbook-collage");
    setHistory(resetHistory(loaded.document));
    setActiveTemplateId(loaded.templateId);
    setLastSavedAt(loaded.updatedAt);
    if (loaded.source === "recovered") {
      setStorageNotice(
        "Corrupted local draft was safely reset to Scrapbook Collage.",
      );
    }
    setHydrated(true);
  }, []);

  useEffect(() => {
    let active = true;
    fetch("/api/auth/session")
      .then((res) => (res.ok ? res.json() : null))
      .then(
        (
          data: {
            authenticated?: boolean;
            user?: AuthUserSummary | null;
            pages?: OwnedPageSummary[];
            devAuthAvailable?: boolean;
          } | null,
        ) => {
          if (!active || !data) {
            return;
          }
          setAuthUser(data.authenticated ? (data.user ?? null) : null);
          setOwnedPages(Array.isArray(data.pages) ? data.pages : []);
          if (typeof data.devAuthAvailable === "boolean") {
            setDevAuthAvailable(data.devAuthAvailable);
          }
        },
      )
      .catch(() => {
        // Ignore offline/network errors during initial session probe.
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!hydrated) {
      return;
    }
    const result = saveDraftToStorage(history.present, {
      templateId: activeTemplateId,
    });
    if (result.saved) {
      setLastSavedAt(result.updatedAt);
    }
  }, [history.present, activeTemplateId, hydrated]);

  const commitDocument = useCallback(
    (updater: (current: PageDocument) => PageDocument) => {
      setHistory((prev) => {
        const candidate = updater(prev.present);
        const parsed = PageDocumentSchema.safeParse(candidate);
        if (!parsed.success) {
          return prev;
        }
        return pushHistory(prev, parsed.data);
      });
    },
    [],
  );

  const handleUndo = useCallback(() => {
    setDragWidgets(null);
    setHistory((prev) => undoHistory(prev));
  }, []);

  const handleRedo = useCallback(() => {
    setDragWidgets(null);
    setHistory((prev) => redoHistory(prev));
  }, []);

  const handleDeleteWidget = useCallback(
    (widgetId: string) => {
      commitDocument((doc) => ({
        ...doc,
        widgets: doc.widgets.filter((w) => w.id !== widgetId),
      }));
      setSelectedWidgetId((prev) => (prev === widgetId ? null : prev));
    },
    [commitDocument],
  );

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (isEditableElement(event.target)) {
        return;
      }

      const mod = event.metaKey || event.ctrlKey;

      if (mod && event.key.toLowerCase() === "z") {
        event.preventDefault();
        if (event.shiftKey) {
          handleRedo();
        } else {
          handleUndo();
        }
        return;
      }

      if (mod && event.key.toLowerCase() === "y") {
        event.preventDefault();
        handleRedo();
        return;
      }

      if (event.key === "Escape") {
        setSelectedWidgetId(null);
        return;
      }

      if (!selectedWidgetId || isPreviewMode) {
        return;
      }

      if (event.key === "Delete" || event.key === "Backspace") {
        event.preventDefault();
        handleDeleteWidget(selectedWidgetId);
        return;
      }

      if (
        history.present.mode === "canvas" &&
        ["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(event.key)
      ) {
        event.preventDefault();
        const step = event.shiftKey ? 16 : 4;
        const dx =
          event.key === "ArrowLeft"
            ? -step
            : event.key === "ArrowRight"
              ? step
              : 0;
        const dy =
          event.key === "ArrowUp"
            ? -step
            : event.key === "ArrowDown"
              ? step
              : 0;

        commitDocument((doc) => ({
          ...doc,
          widgets: doc.widgets.map((widget) =>
            widget.id === selectedWidgetId
              ? {
                  ...widget,
                  canvas: clampCanvasGeometry(
                    {
                      ...widget.canvas,
                      x: widget.canvas.x + dx,
                      y: widget.canvas.y + dy,
                    },
                    doc.canvasConfig.width,
                  ),
                }
              : widget,
          ),
        }));
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [
    handleUndo,
    handleRedo,
    handleDeleteWidget,
    commitDocument,
    selectedWidgetId,
    isPreviewMode,
    history.present.mode,
  ]);

  const activeDoc: PageDocument = useMemo(() => {
    if (!dragWidgets) {
      return history.present;
    }
    return {
      ...history.present,
      widgets: dragWidgets,
    };
  }, [history.present, dragWidgets]);

  const selectedWidget = useMemo(
    () => activeDoc.widgets.find((w) => w.id === selectedWidgetId) ?? null,
    [activeDoc.widgets, selectedWidgetId],
  );

  const handleSelectWidget = useCallback((widgetId: string | null) => {
    setSelectedWidgetId(widgetId);
    if (widgetId) {
      setSidebarTab("inspector");
    }
  }, []);

  const handleModeChange = (nextMode: LayoutMode) => {
    if (activeDoc.mode === nextMode) {
      return;
    }
    setDragWidgets(null);
    commitDocument((doc) => ({
      ...doc,
      mode: nextMode,
    }));
  };

  const handleApplyTemplate = (templateId: StarterTemplateId) => {
    const templateDoc = cloneTemplateDocument(templateId);
    setActiveTemplateId(templateId);
    setSelectedWidgetId(null);
    setDragWidgets(null);
    setStorageNotice(null);
    setHistory((prev) => pushHistory(prev, templateDoc));
  };

  const handleResetDraft = () => {
    clearDraftStorage();
    const fresh = cloneTemplateDocument("scrapbook-collage");
    setActiveTemplateId("scrapbook-collage");
    setSelectedWidgetId(null);
    setDragWidgets(null);
    setStorageNotice("Draft reset to Scrapbook Collage.");
    setHistory((prev) => pushHistory(prev, fresh));
  };

  const handleAddWidget = (type: WidgetType) => {
    if (activeDoc.widgets.length >= 60) {
      return;
    }
    const definition = widgetDefinitions.find((def) => def.type === type);
    const maxZ = activeDoc.widgets.reduce(
      (max, w) => Math.max(max, w.canvas.zIndex),
      0,
    );
    const maxOrder = activeDoc.widgets.reduce(
      (max, w) => Math.max(max, w.bento.order),
      -1,
    );
    const offset = (activeDoc.widgets.length % 5) * 28;
    const defaultCanvas = definition?.defaultCanvas ?? {
      x: 48,
      y: 48,
      width: 280,
      height: 180,
      zIndex: 1,
      rotation: 0,
    };
    const defaultBento = definition?.defaultBento ?? {
      colSpan: 2,
      rowSpan: 1,
      order: 0,
      hidden: false,
    };

    const newWidget = createWidgetInstance(type, {
      canvas: clampCanvasGeometry(
        {
          ...defaultCanvas,
          x: 64 + offset,
          y: 64 + offset,
          zIndex: maxZ + 1,
        },
        activeDoc.canvasConfig.width,
      ),
      bento: {
        colSpan: defaultBento.colSpan,
        rowSpan: defaultBento.rowSpan,
        order: maxOrder + 1,
        hidden: false,
      },
    });

    commitDocument((doc) => ({
      ...doc,
      widgets: [...doc.widgets, newWidget],
    }));
    setSelectedWidgetId(newWidget.id);
    setSidebarTab("inspector");
    setIsPreviewMode(false);
  };

  const handleDuplicateWidget = (widgetId: string) => {
    if (activeDoc.widgets.length >= 60) {
      return;
    }
    const source = activeDoc.widgets.find((w) => w.id === widgetId);
    if (!source) {
      return;
    }
    const maxZ = activeDoc.widgets.reduce(
      (max, w) => Math.max(max, w.canvas.zIndex),
      0,
    );
    const maxOrder = activeDoc.widgets.reduce(
      (max, w) => Math.max(max, w.bento.order),
      -1,
    );

    const copy = createWidgetInstance(source.type, {
      canvas: clampCanvasGeometry(
        {
          ...source.canvas,
          x: source.canvas.x + 28,
          y: source.canvas.y + 28,
          zIndex: maxZ + 1,
        },
        activeDoc.canvasConfig.width,
      ),
      bento: {
        colSpan: source.bento.colSpan,
        rowSpan: source.bento.rowSpan,
        order: maxOrder + 1,
        hidden: source.bento.hidden ?? false,
      },
      style: { ...source.style },
      props: structuredClone(source.props) as never,
    });

    commitDocument((doc) => ({
      ...doc,
      widgets: [...doc.widgets, copy],
    }));
    setSelectedWidgetId(copy.id);
  };

  const handleLiveGeometryChange = useCallback(
    (widgetId: string, canvas: CanvasGeometry) => {
      setDragWidgets((prev) => {
        const base = prev ?? history.present.widgets;
        return base.map((widget) =>
          widget.id === widgetId ? { ...widget, canvas } : widget,
        );
      });
    },
    [history.present.widgets],
  );

  const handleCommitGeometryChange = useCallback(
    (beforeWidgets: WidgetInstance[], afterWidgets: WidgetInstance[]) => {
      setDragWidgets(null);
      if (areSnapshotsEqual(beforeWidgets, afterWidgets)) {
        return;
      }
      commitDocument((doc) => ({
        ...doc,
        widgets: afterWidgets,
      }));
    },
    [commitDocument],
  );

  const handleZIndexAction = useCallback(
    (widgetId: string, action: ZIndexAction) => {
      commitDocument((doc) => ({
        ...doc,
        widgets: adjustWidgetZIndex(doc.widgets, widgetId, action),
      }));
    },
    [commitDocument],
  );

  const handleReorderBento = useCallback(
    (draggedId: string, targetId: string) => {
      commitDocument((doc) => ({
        ...doc,
        widgets: reorderBentoWidgets(doc.widgets, draggedId, targetId),
      }));
    },
    [commitDocument],
  );

  const handleStepBentoOrder = useCallback(
    (widgetId: string, direction: -1 | 1) => {
      commitDocument((doc) => ({
        ...doc,
        widgets: stepBentoWidgetOrder(doc.widgets, widgetId, direction),
      }));
    },
    [commitDocument],
  );

  const handleUpdateBento = useCallback(
    (widgetId: string, patch: Partial<BentoGeometry>) => {
      commitDocument((doc) => ({
        ...doc,
        widgets: updateWidgetBentoGeometry(doc.widgets, widgetId, patch),
      }));
    },
    [commitDocument],
  );

  const handleChangeProfile = useCallback(
    (nextProfile: PublicProfile) => {
      commitDocument((doc) => ({
        ...doc,
        profile: nextProfile,
      }));
    },
    [commitDocument],
  );

  const handleChangeTheme = useCallback(
    (nextTheme: ThemeSettings) => {
      commitDocument((doc) => ({
        ...doc,
        theme: nextTheme,
      }));
    },
    [commitDocument],
  );

  const handleChangeWidgetProps = useCallback(
    (widgetId: string, nextProps: unknown) => {
      commitDocument((doc) => ({
        ...doc,
        widgets: doc.widgets.map((widget) =>
          widget.id === widgetId
            ? ({ ...widget, props: nextProps } as WidgetInstance)
            : widget,
        ),
      }));
    },
    [commitDocument],
  );

  const handleChangeWidgetStyle = useCallback(
    (widgetId: string, patch: Partial<WidgetStyle>) => {
      commitDocument((doc) => ({
        ...doc,
        widgets: doc.widgets.map((widget) =>
          widget.id === widgetId
            ? {
                ...widget,
                style: {
                  ...widget.style,
                  ...patch,
                },
              }
            : widget,
        ),
      }));
    },
    [commitDocument],
  );

  const handleChangeWidgetCanvas = useCallback(
    (widgetId: string, nextCanvas: CanvasGeometry) => {
      commitDocument((doc) => ({
        ...doc,
        widgets: doc.widgets.map((widget) =>
          widget.id === widgetId ? { ...widget, canvas: nextCanvas } : widget,
        ),
      }));
    },
    [commitDocument],
  );

  const preset = getThemePreset(activeDoc.theme.preset);
  const appUrl = (process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000").replace(
    /\/+$/,
    "",
  );
  const editorPreviewUrl = `${appUrl}/preview`;
  const { css: scopedCustomCss } = useMemo(
    () => sanitizeAndScopeCustomCss(activeDoc.theme.customCss, EDITOR_PAGE_ID),
    [activeDoc.theme.customCss],
  );

  const pageRootStyle = {
    "--mp-bg": activeDoc.theme.backgroundColor ?? preset.pageBackground,
    "--mp-fg": activeDoc.theme.textColor ?? preset.pageForeground,
    "--mp-surface-bg": preset.surfaceBackground,
    "--mp-surface-border": preset.surfaceBorder,
    "--mp-accent": activeDoc.theme.accentColor ?? preset.accentColor,
    "--mp-accent-fg": preset.accentForeground,
    "--mp-muted-fg": preset.mutedForeground,
    backgroundColor: "var(--mp-bg)",
    color: "var(--mp-fg)",
    backgroundImage: preset.backgroundPattern,
    backgroundSize:
      activeDoc.theme.preset === "brutalist-ink" ? "24px 24px" : "20px 20px",
  } as CSSProperties;

  const canUndo = history.past.length > 0;
  const canRedo = history.future.length > 0;

  return (
    <div className="flex min-h-screen flex-col bg-stone-100 text-stone-900">
      {/* Top Studio Bar */}
      <header className="sticky top-0 z-40 flex flex-wrap items-center justify-between gap-3 border-b border-stone-200 bg-white/95 px-4 py-2.5 backdrop-blur-sm">
        <div className="flex items-center gap-3">
          <Link
            href="/"
            className="text-sm font-extrabold tracking-tight text-stone-900 no-underline"
          >
            PaperCard
          </Link>
          <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-800">
            <Check className="h-3 w-3" />
            <span>{hydrated ? "Saved locally" : "Loading draft…"}</span>
          </span>
          {lastSavedAt ? (
            <span className="hidden text-[11px] text-stone-400 xl:inline">
              No account required
            </span>
          ) : null}
        </div>

        {/* Center Controls: Mode + Undo/Redo + Viewport */}
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center rounded-full border border-stone-200 bg-stone-50 p-0.5">
            <button
              type="button"
              onClick={() => handleModeChange("canvas")}
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold transition-colors ${
                activeDoc.mode === "canvas"
                  ? "bg-stone-900 text-white"
                  : "text-stone-600 hover:text-stone-900"
              }`}
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span>Canvas</span>
            </button>
            <button
              type="button"
              onClick={() => handleModeChange("bento")}
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold transition-colors ${
                activeDoc.mode === "bento"
                  ? "bg-stone-900 text-white"
                  : "text-stone-600 hover:text-stone-900"
              }`}
            >
              <LayoutGrid className="h-3.5 w-3.5" />
              <span>Bento Card</span>
            </button>
          </div>

          <div className="inline-flex items-center rounded-full border border-stone-200 bg-white p-0.5">
            <button
              type="button"
              onClick={handleUndo}
              disabled={!canUndo}
              title="Undo (Ctrl/Cmd+Z)"
              aria-label="Undo"
              className="rounded-full p-1.5 text-stone-700 hover:bg-stone-100 disabled:opacity-30"
            >
              <Undo2 className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={handleRedo}
              disabled={!canRedo}
              title="Redo (Ctrl/Cmd+Shift+Z)"
              aria-label="Redo"
              className="rounded-full p-1.5 text-stone-700 hover:bg-stone-100 disabled:opacity-30"
            >
              <Redo2 className="h-4 w-4" />
            </button>
          </div>

          <div className="inline-flex items-center rounded-full border border-stone-200 bg-stone-50 p-0.5">
            <button
              type="button"
              onClick={() => setViewportMode("desktop")}
              title="Desktop preview"
              aria-label="Desktop preview"
              className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold ${
                viewportMode === "desktop"
                  ? "bg-white text-stone-900 shadow-xs"
                  : "text-stone-500 hover:text-stone-900"
              }`}
            >
              <Monitor className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Desktop</span>
            </button>
            <button
              type="button"
              onClick={() => setViewportMode("mobile")}
              title="Mobile preview"
              aria-label="Mobile preview"
              className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold ${
                viewportMode === "mobile"
                  ? "bg-white text-stone-900 shadow-xs"
                  : "text-stone-500 hover:text-stone-900"
              }`}
            >
              <Smartphone className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Mobile</span>
            </button>
          </div>

          <button
            type="button"
            onClick={() => setIsPreviewMode((prev) => !prev)}
            className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold transition-colors ${
              isPreviewMode
                ? "border-amber-600 bg-amber-50 text-amber-900"
                : "border-stone-200 bg-white text-stone-700 hover:bg-stone-50"
            }`}
          >
            {isPreviewMode ? (
              <>
                <Pencil className="h-3.5 w-3.5" />
                <span>Back to Edit</span>
              </>
            ) : (
              <>
                <Eye className="h-3.5 w-3.5" />
                <span>Preview</span>
              </>
            )}
          </button>
        </div>

        {/* Right Actions */}
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setTemplatesOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-full border border-stone-200 bg-white px-3 py-1.5 text-xs font-semibold text-stone-800 hover:bg-stone-50"
          >
            <SwatchBook className="h-3.5 w-3.5" />
            <span>Templates</span>
          </button>

          <button
            type="button"
            onClick={handleResetDraft}
            title="Clear local draft and reset"
            className="inline-flex items-center gap-1 rounded-full border border-stone-200 bg-white px-2.5 py-1.5 text-xs font-medium text-stone-600 hover:bg-stone-50"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Reset</span>
          </button>

          <Link
            href="/demo"
            className="hidden rounded-full border border-stone-200 bg-white px-3 py-1.5 text-xs font-medium text-stone-600 no-underline hover:bg-stone-50 xl:inline-flex"
          >
            Static Demo
          </Link>

          <Link
            href={`/preview?mode=${activeDoc.mode}`}
            className="inline-flex rounded-full border border-stone-200 bg-white px-3 py-1.5 text-xs font-semibold text-stone-800 no-underline hover:bg-stone-50"
          >
            Full Preview
          </Link>

          {authUser ? (
            <Link
              href="/dashboard/inbox"
              className="inline-flex items-center gap-1.5 rounded-full border border-stone-200 bg-white px-3 py-1.5 text-xs font-semibold text-stone-800 no-underline hover:bg-stone-50"
            >
              <Inbox className="h-3.5 w-3.5 text-amber-700" />
              <span>Inbox</span>
            </Link>
          ) : null}

          <button
            type="button"
            onClick={() => setPublishOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-full border border-stone-900 bg-stone-900 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-stone-800"
          >
            <Rocket className="h-3.5 w-3.5" />
            <span>Publish</span>
          </button>
        </div>
      </header>

      {/* Widget Quick-Add Bar & Storage Notice */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-stone-200 bg-stone-50 px-4 py-2">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-[11px] font-bold uppercase tracking-wider text-stone-500">
            Add Widget:
          </span>
          {widgetDefinitions.map((def) => (
            <button
              key={def.type}
              type="button"
              onClick={() => handleAddWidget(def.type)}
              disabled={activeDoc.widgets.length >= 60}
              className="inline-flex items-center gap-1.5 rounded-full border border-stone-200 bg-white px-3 py-1 text-xs font-semibold text-stone-800 shadow-2xs hover:border-stone-400 hover:bg-stone-100 disabled:opacity-40"
            >
              <Plus className="h-3.5 w-3.5 text-amber-700" />
              <span>{def.label}</span>
            </button>
          ))}
        </div>

        {storageNotice ? (
          <div className="flex items-center gap-2 rounded-full border border-amber-300 bg-amber-50 px-3 py-0.5 text-xs text-amber-900">
            <span>{storageNotice}</span>
            <button
              type="button"
              onClick={() => setStorageNotice(null)}
              className="font-bold hover:underline"
            >
              Dismiss
            </button>
          </div>
        ) : (
          <span className="text-[11px] text-stone-500">
            {activeDoc.mode === "canvas"
              ? "Tip: Drag cards, pull corners to resize, top handle to rotate (Shift = 15° snap), Arrow keys to nudge."
              : "Tip: Drag cards to reorder Bento slots, or use W/H pills to resize spans."}
          </span>
        )}
      </div>

      {/* Main Split Studio */}
      <div className="grid flex-1 grid-cols-1 lg:grid-cols-[1fr_340px]">
        {/* Stage */}
        <main className="overflow-auto p-4 sm:p-6">
          <div
            className={`mx-auto transition-all ${
              viewportMode === "mobile"
                ? "max-w-[390px] rounded-[36px] border-[8px] border-stone-900 shadow-2xl"
                : "max-w-[1024px] rounded-3xl border border-stone-200 shadow-sm"
            } overflow-hidden`}
          >
            <div
              className="micro-page-root min-h-[680px] w-full p-4 sm:p-6"
              data-page-id={EDITOR_PAGE_ID}
              data-layout-mode={activeDoc.mode}
              data-theme-preset={activeDoc.theme.preset}
              style={pageRootStyle}
            >
              {scopedCustomCss ? <style>{scopedCustomCss}</style> : null}

              <div className="mx-auto flex w-full max-w-[960px] flex-col gap-5">
                {activeDoc.mode === "canvas" ? (
                  <header className="flex flex-col gap-1 px-1">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <h1 className="m-0 text-2xl font-bold tracking-tight sm:text-3xl">
                        {activeDoc.profile.displayName}
                      </h1>
                      {activeDoc.profile.badgeText ? (
                        <span
                          className="rounded-full px-2.5 py-0.5 text-xs font-semibold"
                          style={{
                            backgroundColor: "var(--mp-accent)",
                            color: "var(--mp-accent-fg)",
                          }}
                        >
                          {activeDoc.profile.badgeText}
                        </span>
                      ) : null}
                    </div>
                    {activeDoc.profile.tagline ? (
                      <p
                        className="m-0 text-sm sm:text-base"
                        style={{ color: "var(--mp-muted-fg)" }}
                      >
                        {activeDoc.profile.tagline}
                      </p>
                    ) : null}
                  </header>
                ) : null}

                {activeDoc.mode === "canvas" ? (
                  isPreviewMode || viewportMode === "mobile" ? (
                    <CanvasSurface
                      widgets={activeDoc.widgets}
                      canvasConfig={activeDoc.canvasConfig}
                      pageId={EDITOR_PAGE_ID}
                      handle="draft"
                      pageUrl={editorPreviewUrl}
                      forceMobile={viewportMode === "mobile"}
                      isPreview
                    />
                  ) : (
                    <EditorCanvasSurface
                      widgets={activeDoc.widgets}
                      canvasConfig={activeDoc.canvasConfig}
                      pageUrl={editorPreviewUrl}
                      selectedWidgetId={selectedWidgetId}
                      onSelectWidget={handleSelectWidget}
                      onLiveGeometryChange={handleLiveGeometryChange}
                      onCommitGeometryChange={handleCommitGeometryChange}
                      onZIndexAction={handleZIndexAction}
                      onDuplicateWidget={handleDuplicateWidget}
                      onDeleteWidget={handleDeleteWidget}
                    />
                  )
                ) : isPreviewMode || viewportMode === "mobile" ? (
                  <BentoGrid
                    pageId={EDITOR_PAGE_ID}
                    handle="draft"
                    profile={activeDoc.profile}
                    widgets={activeDoc.widgets}
                    pageUrl={editorPreviewUrl}
                    forceMobile={viewportMode === "mobile"}
                    isPreview
                  />
                ) : (
                  <EditorBentoSurface
                    profile={activeDoc.profile}
                    widgets={activeDoc.widgets}
                    pageUrl={editorPreviewUrl}
                    selectedWidgetId={selectedWidgetId}
                    onSelectWidget={handleSelectWidget}
                    onReorderWidgets={handleReorderBento}
                    onStepOrder={handleStepBentoOrder}
                    onUpdateBento={handleUpdateBento}
                    onDuplicateWidget={handleDuplicateWidget}
                    onDeleteWidget={handleDeleteWidget}
                  />
                )}
              </div>
            </div>
          </div>
        </main>

        {/* Right Inspector & Theme Sidebar */}
        <aside className="flex flex-col border-t border-stone-200 bg-white lg:border-l lg:border-t-0">
          <div className="grid grid-cols-2 border-b border-stone-200 p-1.5">
            <button
              type="button"
              onClick={() => setSidebarTab("inspector")}
              className={`inline-flex items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-bold transition-colors ${
                sidebarTab === "inspector"
                  ? "bg-stone-900 text-white"
                  : "text-stone-600 hover:bg-stone-100"
              }`}
            >
              <SlidersHorizontal className="h-3.5 w-3.5" />
              <span>{selectedWidget ? "Widget" : "Profile"}</span>
            </button>
            <button
              type="button"
              onClick={() => setSidebarTab("theme")}
              className={`inline-flex items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-bold transition-colors ${
                sidebarTab === "theme"
                  ? "bg-stone-900 text-white"
                  : "text-stone-600 hover:bg-stone-100"
              }`}
            >
              <Palette className="h-3.5 w-3.5" />
              <span>Theme & CSS</span>
            </button>
          </div>

          <div className="flex-1 overflow-y-auto p-4">
            {sidebarTab === "inspector" ? (
              <WidgetInspectorPanel
                mode={activeDoc.mode}
                artboardWidth={activeDoc.canvasConfig.width}
                profile={activeDoc.profile}
                selectedWidget={selectedWidget}
                onChangeProfile={handleChangeProfile}
                onChangeWidgetProps={handleChangeWidgetProps}
                onChangeWidgetStyle={handleChangeWidgetStyle}
                onChangeWidgetCanvas={handleChangeWidgetCanvas}
                onChangeWidgetBento={handleUpdateBento}
                onZIndexAction={handleZIndexAction}
                onDuplicateWidget={handleDuplicateWidget}
                onDeleteWidget={handleDeleteWidget}
              />
            ) : (
              <ThemePanel
                pageId={EDITOR_PAGE_ID}
                theme={activeDoc.theme}
                onChangeTheme={handleChangeTheme}
              />
            )}
          </div>
        </aside>
      </div>

      <TemplatesModal
        open={templatesOpen}
        activeTemplateId={activeTemplateId}
        onSelectTemplate={handleApplyTemplate}
        onClose={() => setTemplatesOpen(false)}
      />

      <PublishModal
        open={publishOpen}
        document={activeDoc}
        user={authUser}
        ownedPages={ownedPages}
        devAuthAvailable={devAuthAvailable}
        onAuthenticated={({ user, pages }) => {
          setAuthUser(user);
          setOwnedPages(pages);
        }}
        onPublished={(page) => {
          setOwnedPages((prev) => {
            const others = prev.filter((p) => p.id !== page.id);
            return [page, ...others];
          });
        }}
        onClose={() => setPublishOpen(false)}
      />
    </div>
  );
}
