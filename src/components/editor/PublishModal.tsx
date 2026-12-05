"use client";

import {
  CheckCircle2,
  ExternalLink,
  Globe,
  Inbox,
  Rocket,
  X,
} from "lucide-react";
import Link from "next/link";
import { useEffect, useState, type FormEvent } from "react";
import {
  AuthSignInCard,
  type AuthUserSummary,
} from "@/components/auth/AuthSignInCard";
import type { OwnedPageSummary } from "@/lib/pages";
import type { PageDocument } from "@/widgets/registry";

interface PublishModalProps {
  open: boolean;
  document: PageDocument;
  user: AuthUserSummary | null;
  ownedPages: OwnedPageSummary[];
  devAuthAvailable: boolean;
  onAuthenticated: (payload: {
    user: AuthUserSummary;
    pages: OwnedPageSummary[];
  }) => void;
  onPublished: (page: OwnedPageSummary) => void;
  onClose: () => void;
}

function suggestHandle(displayName: string): string {
  const slug = displayName
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 28);
  return slug.length >= 3 ? slug : "my-card";
}

export function PublishModal({
  open,
  document,
  user,
  ownedPages,
  devAuthAvailable,
  onAuthenticated,
  onPublished,
  onClose,
}: PublishModalProps) {
  const [handleInput, setHandleInput] = useState("");
  const [availability, setAvailability] = useState<{
    checkedHandle: string;
    available: boolean;
    ownedByCurrentUser: boolean;
    reason?: string;
  } | null>(null);
  const [checking, setChecking] = useState(false);
  const [publishing, setPublishing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [publishedPage, setPublishedPage] = useState<OwnedPageSummary | null>(
    null,
  );

  useEffect(() => {
    if (!open) {
      return;
    }
    setError(null);
    setPublishedPage(null);
    if (ownedPages[0]?.handle) {
      setHandleInput(ownedPages[0].handle);
    } else if (!handleInput) {
      setHandleInput(suggestHandle(document.profile.displayName));
    }
  }, [open, ownedPages, document.profile.displayName, handleInput]);

  useEffect(() => {
    if (!open || !user) {
      return;
    }
    const clean = handleInput.trim().toLowerCase();
    if (!clean) {
      setAvailability(null);
      return;
    }

    const timer = window.setTimeout(async () => {
      setChecking(true);
      try {
        const res = await fetch(
          `/api/pages/check-handle?handle=${encodeURIComponent(clean)}`,
        );
        if (!res.ok) {
          return;
        }
        const data = (await res.json()) as {
          handle: string;
          available: boolean;
          ownedByCurrentUser: boolean;
          reason?: string;
        };
        setAvailability({
          checkedHandle: data.handle,
          available: data.available,
          ownedByCurrentUser: data.ownedByCurrentUser,
          reason: data.reason,
        });
      } catch {
        // Ignore transient check failure.
      } finally {
        setChecking(false);
      }
    }, 220);

    return () => window.clearTimeout(timer);
  }, [open, user, handleInput]);

  if (!open) {
    return null;
  }

  const handlePublishSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setError(null);
    setPublishing(true);

    try {
      const response = await fetch("/api/pages/publish", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          handle: handleInput.trim().toLowerCase(),
          title: document.profile.displayName,
          document,
        }),
      });
      const data = (await response.json().catch(() => ({}))) as {
        ok?: boolean;
        page?: OwnedPageSummary;
        error?: string;
      };
      if (!response.ok || !data.page) {
        setError(data.error ?? "Could not publish page.");
        return;
      }

      setPublishedPage(data.page);
      onPublished(data.page);
    } catch {
      setError("Network error while publishing page.");
    } finally {
      setPublishing(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="publish-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        onClick={(event) => event.stopPropagation()}
        className="w-full max-w-md rounded-3xl border border-stone-200 bg-white p-6 text-stone-900 shadow-2xl"
      >
        <div className="mb-4 flex items-start justify-between gap-3">
          <div className="flex items-center gap-2">
            <Rocket className="h-4 w-4 text-amber-700" />
            <h2
              id="publish-modal-title"
              className="m-0 text-base font-bold tracking-tight text-stone-900"
            >
              Publish Micro-Website
            </h2>
          </div>
          <button
            type="button"
            aria-label="Close publish dialog"
            onClick={onClose}
            className="rounded-full p-1 text-stone-500 hover:bg-stone-100"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {!user ? (
          <AuthSignInCard
            title="Sign in to claim your handle"
            subtitle="Your localStorage draft stays intact. Sign in once to publish it live and unlock your moderation inbox."
            redirectTo="/editor"
            devAuthAvailable={devAuthAvailable}
            onAuthenticated={(payload) => {
              onAuthenticated(payload);
              if (payload.pages[0]?.handle) {
                setHandleInput(payload.pages[0].handle);
              }
            }}
          />
        ) : publishedPage ? (
          <div className="flex flex-col gap-4 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-emerald-950">
            <div className="flex items-start gap-2.5">
              <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
              <div>
                <p className="m-0 text-sm font-bold">
                  Published live at /{publishedPage.handle}
                </p>
                <p className="m-0 mt-1 text-xs text-emerald-800">
                  Your Canvas and Bento Card modes are now public, and visitor
                  submissions will appear in your Moderation Inbox.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Link
                href={`/${publishedPage.handle}`}
                className="inline-flex items-center gap-1.5 rounded-full bg-stone-900 px-4 py-2 text-xs font-semibold text-white no-underline hover:bg-stone-800"
              >
                <ExternalLink className="h-3.5 w-3.5" />
                <span>Open /{publishedPage.handle}</span>
              </Link>
              <Link
                href="/dashboard/inbox"
                className="inline-flex items-center gap-1.5 rounded-full border border-emerald-300 bg-white px-4 py-2 text-xs font-semibold text-emerald-950 no-underline hover:bg-emerald-100"
              >
                <Inbox className="h-3.5 w-3.5" />
                <span>Moderation Inbox</span>
              </Link>
            </div>
          </div>
        ) : (
          <form onSubmit={handlePublishSubmit} className="flex flex-col gap-3.5">
            <div className="flex items-center justify-between rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-xs text-stone-700">
              <span>
                Signed in as <strong>{user.name || user.email}</strong>
              </span>
              <Link
                href="/dashboard/inbox"
                className="inline-flex items-center gap-1 font-semibold text-amber-800 no-underline hover:underline"
              >
                <Inbox className="h-3 w-3" />
                <span>Inbox</span>
              </Link>
            </div>

            {ownedPages.length > 0 ? (
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-[11px] font-semibold text-stone-500">
                  Your handles:
                </span>
                {ownedPages.map((page) => (
                  <button
                    key={page.id}
                    type="button"
                    onClick={() => setHandleInput(page.handle)}
                    className={`rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
                      handleInput.trim().toLowerCase() === page.handle
                        ? "border-stone-900 bg-stone-900 text-white"
                        : "border-stone-200 bg-white text-stone-700 hover:bg-stone-100"
                    }`}
                  >
                    @{page.handle}
                  </button>
                ))}
              </div>
            ) : null}

            <label className="flex flex-col gap-1">
              <span className="text-xs font-semibold text-stone-700">
                Public Handle
              </span>
              <div className="flex items-center rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 focus-within:border-stone-500 focus-within:bg-white">
                <Globe className="mr-2 h-4 w-4 shrink-0 text-stone-400" />
                <span className="text-xs font-mono text-stone-400">
                  papercard /
                </span>
                <input
                  type="text"
                  required
                  maxLength={32}
                  value={handleInput}
                  onChange={(event) =>
                    setHandleInput(
                      event.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ""),
                    )
                  }
                  placeholder="your-handle"
                  className="ml-1 min-w-0 flex-1 bg-transparent font-mono text-sm font-semibold text-stone-900 outline-none"
                />
              </div>
              {checking ? (
                <span className="text-[11px] text-stone-400">
                  Checking availability…
                </span>
              ) : availability ? (
                <span
                  className={`text-[11px] font-medium ${
                    availability.available ? "text-emerald-700" : "text-red-600"
                  }`}
                >
                  {availability.available
                    ? availability.ownedByCurrentUser
                      ? `Updates your existing page /${availability.checkedHandle}`
                      : `/${availability.checkedHandle} is available!`
                    : availability.reason}
                </span>
              ) : null}
            </label>

            {error ? (
              <p className="m-0 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700">
                {error}
              </p>
            ) : null}

            <div className="flex items-center justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={onClose}
                className="rounded-full border border-stone-200 bg-white px-4 py-2 text-xs font-semibold text-stone-700 hover:bg-stone-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={
                  publishing ||
                  !handleInput.trim() ||
                  (availability !== null && !availability.available)
                }
                className="inline-flex items-center gap-1.5 rounded-full bg-stone-900 px-5 py-2 text-xs font-semibold text-white hover:bg-stone-800 disabled:opacity-40"
              >
                <Rocket className="h-3.5 w-3.5" />
                <span>{publishing ? "Publishing…" : "Publish Live"}</span>
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
