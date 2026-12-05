"use client";

import { LayoutGrid, Sparkles, X } from "lucide-react";
import {
  STARTER_TEMPLATES,
  type StarterTemplateId,
} from "@/data/templates";

interface TemplatesModalProps {
  open: boolean;
  activeTemplateId?: string;
  onSelectTemplate: (templateId: StarterTemplateId) => void;
  onClose: () => void;
}

export function TemplatesModal({
  open,
  activeTemplateId,
  onSelectTemplate,
  onClose,
}: TemplatesModalProps) {
  if (!open) {
    return null;
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Starter templates"
      className="fixed inset-0 z-50 flex items-center justify-center bg-stone-950/50 p-4 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="flex max-h-[90vh] w-full max-w-2xl flex-col gap-4 overflow-y-auto rounded-3xl border border-stone-200 bg-white p-6 shadow-2xl"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 className="m-0 text-lg font-bold text-stone-900">
              Starter Templates
            </h2>
            <p className="m-0 mt-1 text-xs text-stone-500">
              Pick a Canvas collage or Bento visiting card layout. Applying a
              template is undoable with Ctrl/Cmd+Z.
            </p>
          </div>
          <button
            type="button"
            aria-label="Close templates"
            onClick={onClose}
            className="rounded-full border border-stone-200 p-1.5 text-stone-600 hover:bg-stone-100"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          {STARTER_TEMPLATES.map((template) => {
            const isCurrent = activeTemplateId === template.id;
            return (
              <button
                key={template.id}
                type="button"
                onClick={() => {
                  onSelectTemplate(template.id);
                  onClose();
                }}
                className={`flex flex-col justify-between gap-3 rounded-2xl border p-4 text-left transition-all hover:-translate-y-0.5 hover:shadow-md ${
                  isCurrent
                    ? "border-stone-900 bg-stone-50 ring-1 ring-stone-900"
                    : "border-stone-200 bg-white hover:border-stone-400"
                }`}
              >
                <div className="flex flex-col gap-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1 rounded-full bg-stone-100 px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wider text-stone-700">
                      {template.mode === "canvas" ? (
                        <Sparkles className="h-3 w-3" />
                      ) : (
                        <LayoutGrid className="h-3 w-3" />
                      )}
                      <span>{template.mode}</span>
                    </span>
                    <span
                      className="h-4 w-4 rounded-full border border-stone-300"
                      style={{ backgroundColor: template.accentSwatch }}
                    />
                  </div>
                  <div className="text-sm font-bold text-stone-900">
                    {template.name}
                  </div>
                  <p className="m-0 text-xs leading-relaxed text-stone-600">
                    {template.description}
                  </p>
                </div>

                <div className="flex items-center justify-between border-t border-stone-100 pt-2 text-[11px] font-semibold text-stone-500">
                  <span>{template.document.widgets.length} widgets</span>
                  <span className="text-stone-900">
                    {isCurrent ? "Active template →" : "Use template →"}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
