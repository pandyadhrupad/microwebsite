import { z } from "zod";
import { cloneTemplateDocument, type StarterTemplateId } from "@/data/templates";
import { PageDocumentSchema, type PageDocument } from "@/widgets/registry";

export const EDITOR_DRAFT_STORAGE_KEY = "papercard.editor.draft.v1";

const DraftEnvelopeSchema = z.object({
  version: z.literal(1),
  updatedAt: z.string(),
  templateId: z.string().optional(),
  document: PageDocumentSchema,
});

export interface LoadedDraftResult {
  document: PageDocument;
  source: "local-storage" | "template-seed" | "recovered";
  updatedAt: string | null;
  templateId?: string;
}

export interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

function getBrowserStorage(): StorageLike | null {
  if (typeof window === "undefined") {
    return null;
  }
  try {
    return window.localStorage;
  } catch {
    return null;
  }
}

export function loadDraftFromStorage(
  fallbackTemplateId: StarterTemplateId = "scrapbook-collage",
  storage: StorageLike | null = getBrowserStorage(),
): LoadedDraftResult {
  if (!storage) {
    return {
      document: cloneTemplateDocument(fallbackTemplateId),
      source: "template-seed",
      updatedAt: null,
      templateId: fallbackTemplateId,
    };
  }

  let raw: string | null = null;
  try {
    raw = storage.getItem(EDITOR_DRAFT_STORAGE_KEY);
  } catch {
    return {
      document: cloneTemplateDocument(fallbackTemplateId),
      source: "recovered",
      updatedAt: null,
      templateId: fallbackTemplateId,
    };
  }

  if (!raw) {
    return {
      document: cloneTemplateDocument(fallbackTemplateId),
      source: "template-seed",
      updatedAt: null,
      templateId: fallbackTemplateId,
    };
  }

  try {
    const parsedJson: unknown = JSON.parse(raw);

    // Support both the envelope format and a bare PageDocument payload.
    const envelopeResult = DraftEnvelopeSchema.safeParse(parsedJson);
    if (envelopeResult.success) {
      return {
        document: envelopeResult.data.document,
        source: "local-storage",
        updatedAt: envelopeResult.data.updatedAt,
        templateId: envelopeResult.data.templateId,
      };
    }

    const directResult = PageDocumentSchema.safeParse(parsedJson);
    if (directResult.success) {
      return {
        document: directResult.data,
        source: "local-storage",
        updatedAt: null,
      };
    }

    return {
      document: cloneTemplateDocument(fallbackTemplateId),
      source: "recovered",
      updatedAt: null,
      templateId: fallbackTemplateId,
    };
  } catch {
    return {
      document: cloneTemplateDocument(fallbackTemplateId),
      source: "recovered",
      updatedAt: null,
      templateId: fallbackTemplateId,
    };
  }
}

export function saveDraftToStorage(
  document: PageDocument,
  options?: {
    templateId?: string;
    storage?: StorageLike | null;
  },
): { saved: boolean; updatedAt: string | null } {
  const storage = options?.storage ?? getBrowserStorage();
  if (!storage) {
    return { saved: false, updatedAt: null };
  }

  const parsed = PageDocumentSchema.safeParse(document);
  if (!parsed.success) {
    return { saved: false, updatedAt: null };
  }

  const updatedAt = new Date().toISOString();
  const payload = {
    version: 1 as const,
    updatedAt,
    templateId: options?.templateId,
    document: parsed.data,
  };

  try {
    storage.setItem(EDITOR_DRAFT_STORAGE_KEY, JSON.stringify(payload));
    return { saved: true, updatedAt };
  } catch {
    return { saved: false, updatedAt: null };
  }
}

export function clearDraftStorage(
  storage: StorageLike | null = getBrowserStorage(),
): void {
  if (!storage) {
    return;
  }
  try {
    storage.removeItem(EDITOR_DRAFT_STORAGE_KEY);
  } catch {
    // Ignore storage access errors in restricted contexts.
  }
}
