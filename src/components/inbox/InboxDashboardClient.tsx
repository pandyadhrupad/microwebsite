"use client";

import {
  ArrowLeft,
  Ban,
  BookHeart,
  Check,
  ExternalLink,
  Inbox,
  LogOut,
  Mail,
  Pin,
  PinOff,
  RefreshCw,
  ShieldAlert,
  X,
} from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import {
  AuthSignInCard,
  type AuthUserSummary,
} from "@/components/auth/AuthSignInCard";
import { SafeDoodleSvg } from "@/components/shared/SafeDoodleSvg";
import type { SubmissionStatusValue } from "@/lib/dev-store";
import type { InboxSubmissionDto, ModerationAction } from "@/lib/submissions";
import { MediaRecommendationSchema } from "@/widgets/guestbook/schema";

type StatusFilter = SubmissionStatusValue | "ALL";

interface OwnedPageItem {
  id: string;
  handle: string;
  title: string;
  isPublished: boolean;
}

const STATUS_TABS: Array<{ id: StatusFilter; label: string }> = [
  { id: "PENDING", label: "Pending" },
  { id: "APPROVED", label: "Approved" },
  { id: "REJECTED", label: "Rejected" },
  { id: "ALL", label: "All" },
];

export function InboxDashboardClient({
  initialUser,
  devAuthAvailable,
}: {
  initialUser: AuthUserSummary | null;
  devAuthAvailable: boolean;
}) {
  const [user, setUser] = useState<AuthUserSummary | null>(initialUser);
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("PENDING");
  const [selectedPageId, setSelectedPageId] = useState<string>("");
  const [submissions, setSubmissions] = useState<InboxSubmissionDto[]>([]);
  const [pages, setPages] = useState<OwnedPageItem[]>([]);
  const [counts, setCounts] = useState<Record<StatusFilter, number>>({
    PENDING: 0,
    APPROVED: 0,
    REJECTED: 0,
    ALL: 0,
  });
  const [loading, setLoading] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadInbox = useCallback(async () => {
    if (!user) {
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams({ status: statusFilter });
      if (selectedPageId) {
        params.set("pageId", selectedPageId);
      }
      const response = await fetch(`/api/inbox?${params.toString()}`);
      if (response.status === 401) {
        setUser(null);
        return;
      }
      const data = (await response.json()) as {
        submissions?: InboxSubmissionDto[];
        pages?: OwnedPageItem[];
        counts?: Record<StatusFilter, number>;
        error?: string;
      };
      if (!response.ok) {
        setError(data.error ?? "Failed to load inbox.");
        return;
      }
      setSubmissions(data.submissions ?? []);
      setPages(data.pages ?? []);
      if (data.counts) {
        setCounts(data.counts);
      }
    } catch {
      setError("Network error while loading moderation inbox.");
    } finally {
      setLoading(false);
    }
  }, [user, statusFilter, selectedPageId]);

  useEffect(() => {
    void loadInbox();
  }, [loadInbox]);

  const handleAction = async (submissionId: string, action: ModerationAction) => {
    setBusyId(submissionId);
    setError(null);
    try {
      const response = await fetch(`/api/inbox/${encodeURIComponent(submissionId)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action }),
      });
      const data = (await response.json().catch(() => ({}))) as {
        error?: string;
      };
      if (!response.ok) {
        setError(data.error ?? "Could not update submission.");
        return;
      }
      await loadInbox();
    } catch {
      setError("Network error while updating submission.");
    } finally {
      setBusyId(null);
    }
  };

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    setUser(null);
    setSubmissions([]);
    setPages([]);
  };

  if (!user) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-[#FAF6EE] px-4 py-12 text-stone-900">
        <div className="w-full max-w-md rounded-3xl border border-stone-200 bg-white p-6 shadow-sm sm:p-8">
          <div className="mb-4 flex items-center justify-between">
            <Link
              href="/editor"
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-stone-600 no-underline hover:text-stone-900"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Back to Editor</span>
            </Link>
            <span className="rounded-full bg-stone-100 px-2.5 py-0.5 text-[11px] font-semibold text-stone-600">
              Owner Inbox
            </span>
          </div>

          <AuthSignInCard
            title="Sign in to view your Moderation Inbox"
            subtitle="Approve guestbook notes, inspect doodles, review direct messages, and block abusive IP hashes."
            redirectTo="/dashboard/inbox"
            devAuthAvailable={devAuthAvailable}
            onAuthenticated={({ user: signedInUser }) => {
              setUser(signedInUser);
            }}
          />
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#FAF6EE] text-stone-900">
      <header className="sticky top-0 z-30 border-b border-stone-200 bg-white/95 px-4 py-3 backdrop-blur-sm sm:px-6">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <Link
              href="/editor"
              className="inline-flex items-center gap-1.5 rounded-full border border-stone-200 bg-stone-50 px-3 py-1 text-xs font-semibold text-stone-800 no-underline hover:bg-stone-100"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Editor</span>
            </Link>
            <div className="flex items-center gap-2">
              <Inbox className="h-4 w-4 text-amber-700" />
              <h1 className="m-0 text-base font-bold tracking-tight">
                Moderation Inbox
              </h1>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-full border border-stone-200 bg-stone-50 px-3 py-1 text-xs font-medium text-stone-700">
              {user.name ? `${user.name} (${user.email})` : user.email}
            </span>
            <button
              type="button"
              onClick={() => void loadInbox()}
              className="inline-flex items-center gap-1 rounded-full border border-stone-200 bg-white px-3 py-1 text-xs font-semibold text-stone-700 hover:bg-stone-50"
            >
              <RefreshCw className={`h-3 w-3 ${loading ? "animate-spin" : ""}`} />
              <span>Refresh</span>
            </button>
            <button
              type="button"
              onClick={() => void handleLogout()}
              className="inline-flex items-center gap-1 rounded-full border border-stone-200 bg-white px-3 py-1 text-xs font-semibold text-stone-700 hover:bg-stone-50"
            >
              <LogOut className="h-3 w-3" />
              <span>Sign out</span>
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto flex max-w-5xl flex-col gap-5 px-4 py-6 sm:px-6">
        {/* Filter Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-stone-200 bg-white p-3">
          <div className="flex flex-wrap items-center gap-1.5">
            {STATUS_TABS.map((tab) => {
              const active = statusFilter === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setStatusFilter(tab.id)}
                  className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                    active
                      ? "bg-stone-900 text-white"
                      : "bg-stone-100 text-stone-700 hover:bg-stone-200"
                  }`}
                >
                  <span>{tab.label}</span>
                  <span
                    className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold ${
                      active
                        ? "bg-white/20 text-white"
                        : "bg-white text-stone-600"
                    }`}
                  >
                    {counts[tab.id]}
                  </span>
                </button>
              );
            })}
          </div>

          {pages.length > 0 ? (
            <div className="flex items-center gap-2">
              <select
                aria-label="Filter by page"
                value={selectedPageId}
                onChange={(event) => setSelectedPageId(event.target.value)}
                className="rounded-xl border border-stone-200 bg-stone-50 px-3 py-1.5 text-xs font-semibold text-stone-800"
              >
                <option value="">All owned pages ({pages.length})</option>
                {pages.map((page) => (
                  <option key={page.id} value={page.id}>
                    @{page.handle} — {page.title}
                  </option>
                ))}
              </select>

              {pages[0] ? (
                <Link
                  href={`/${pages[0].handle}`}
                  className="inline-flex items-center gap-1 rounded-full border border-stone-200 bg-white px-3 py-1.5 text-xs font-semibold text-stone-800 no-underline hover:bg-stone-50"
                >
                  <span>View @{pages[0].handle}</span>
                  <ExternalLink className="h-3 w-3" />
                </Link>
              ) : null}
            </div>
          ) : null}
        </div>

        {error ? (
          <div className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-800">
            {error}
          </div>
        ) : null}

        {/* Submissions List */}
        {pages.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-3 rounded-3xl border border-dashed border-stone-300 bg-white p-10 text-center">
            <Inbox className="h-8 w-8 text-stone-400" />
            <div>
              <h2 className="m-0 text-base font-bold text-stone-900">
                No published pages yet
              </h2>
              <p className="m-0 mt-1 text-xs text-stone-600">
                Publish a page from the Studio Editor to start receiving
                guestbook notes, doodles, and direct messages.
              </p>
            </div>
            <Link
              href="/editor"
              className="rounded-full bg-stone-900 px-4 py-2 text-xs font-semibold text-white no-underline hover:bg-stone-800"
            >
              Open Editor & Publish
            </Link>
          </div>
        ) : submissions.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-2 rounded-3xl border border-dashed border-stone-300 bg-white p-10 text-center">
            <p className="m-0 text-sm font-semibold text-stone-700">
              No {statusFilter === "ALL" ? "" : statusFilter.toLowerCase()}{" "}
              submissions found.
            </p>
            <p className="m-0 text-xs text-stone-500">
              Visitor notes, doodles, media picks, and direct emails appear here.
            </p>
          </div>
        ) : (
          <div className="flex flex-col gap-3">
            {submissions.map((item) => {
              const parsedMedia = item.mediaRec
                ? MediaRecommendationSchema.safeParse(item.mediaRec)
                : null;
              const isBusy = busyId === item.id;

              return (
                <article
                  key={item.id}
                  className="flex flex-col gap-3 rounded-2xl border border-stone-200 bg-white p-4 shadow-2xs sm:p-5"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                          item.kind === "DIRECT_EMAIL"
                            ? "bg-sky-50 text-sky-800 border border-sky-200"
                            : "bg-amber-50 text-amber-900 border border-amber-200"
                        }`}
                      >
                        {item.kind === "DIRECT_EMAIL" ? (
                          <Mail className="h-3 w-3" />
                        ) : (
                          <BookHeart className="h-3 w-3" />
                        )}
                        <span>
                          {item.kind === "DIRECT_EMAIL"
                            ? "Direct Email"
                            : "Guestbook"}
                        </span>
                      </span>

                      <span className="rounded-full border border-stone-200 bg-stone-50 px-2.5 py-0.5 text-[11px] font-semibold text-stone-700">
                        @{item.pageHandle}
                      </span>

                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                          item.status === "APPROVED"
                            ? "bg-emerald-50 text-emerald-800 border border-emerald-200"
                            : item.status === "REJECTED"
                              ? "bg-red-50 text-red-800 border border-red-200"
                              : "bg-stone-100 text-stone-700 border border-stone-200"
                        }`}
                      >
                        {item.status}
                      </span>

                      {item.pinned ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-stone-900 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white">
                          <Pin className="h-2.5 w-2.5" />
                          <span>Pinned</span>
                        </span>
                      ) : null}

                      {item.isIpBlocked ? (
                        <span className="inline-flex items-center gap-1 rounded-full border border-red-300 bg-red-100 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-red-900">
                          <ShieldAlert className="h-3 w-3" />
                          <span>IP Blocked</span>
                        </span>
                      ) : null}
                    </div>

                    <div className="flex items-center gap-2 text-[11px] text-stone-400">
                      <span className="font-mono">
                        ip:{item.ipHash.slice(0, 10)}…
                      </span>
                      <span>
                        {new Date(item.createdAt).toLocaleString()}
                      </span>
                    </div>
                  </div>

                  {/* Sender & Subject */}
                  <div className="flex flex-wrap items-center gap-2 text-xs text-stone-700">
                    {item.stamp ? (
                      <span className="text-base leading-none">{item.stamp}</span>
                    ) : null}
                    <span className="font-bold text-stone-900">
                      {item.senderName || "Anonymous"}
                    </span>
                    {item.replyToEmail ? (
                      <span className="rounded bg-stone-100 px-2 py-0.5 font-mono text-[11px] text-stone-600">
                        Reply-To: {item.replyToEmail}
                      </span>
                    ) : null}
                    {item.subject ? (
                      <span className="text-stone-500">
                        · {item.subject}
                      </span>
                    ) : null}
                  </div>

                  <p className="m-0 whitespace-pre-line break-words rounded-xl border border-stone-100 bg-stone-50 px-3.5 py-2.5 text-sm leading-relaxed text-stone-800">
                    {item.message}
                  </p>

                  {item.doodleStrokes ? (
                    <div className="max-w-sm">
                      <SafeDoodleSvg doodle={item.doodleStrokes} />
                    </div>
                  ) : null}

                  {parsedMedia?.success ? (
                    <div className="inline-flex w-fit items-center gap-1.5 rounded-full border border-stone-200 bg-stone-50 px-3 py-1 text-xs font-medium text-stone-800">
                      <span className="font-bold uppercase text-amber-800">
                        {parsedMedia.data.mediaType}
                      </span>
                      <span>{parsedMedia.data.title}</span>
                      {parsedMedia.data.creatorOrYear ? (
                        <span className="text-stone-500">
                          · {parsedMedia.data.creatorOrYear}
                        </span>
                      ) : null}
                    </div>
                  ) : null}

                  {/* Moderation Actions */}
                  <div className="flex flex-wrap items-center justify-between gap-2 border-t border-stone-100 pt-2.5">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <button
                        type="button"
                        disabled={isBusy || item.status === "APPROVED"}
                        onClick={() => void handleAction(item.id, "APPROVE")}
                        className="inline-flex items-center gap-1 rounded-full border border-emerald-300 bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-900 hover:bg-emerald-100 disabled:opacity-40"
                      >
                        <Check className="h-3.5 w-3.5" />
                        <span>Approve</span>
                      </button>

                      <button
                        type="button"
                        disabled={isBusy || item.status === "REJECTED"}
                        onClick={() => void handleAction(item.id, "REJECT")}
                        className="inline-flex items-center gap-1 rounded-full border border-stone-200 bg-white px-3 py-1 text-xs font-semibold text-stone-700 hover:bg-stone-100 disabled:opacity-40"
                      >
                        <X className="h-3.5 w-3.5" />
                        <span>Reject</span>
                      </button>

                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() =>
                          void handleAction(
                            item.id,
                            item.pinned ? "UNPIN" : "PIN",
                          )
                        }
                        className="inline-flex items-center gap-1 rounded-full border border-stone-200 bg-white px-3 py-1 text-xs font-semibold text-stone-700 hover:bg-stone-100 disabled:opacity-40"
                      >
                        {item.pinned ? (
                          <>
                            <PinOff className="h-3.5 w-3.5" />
                            <span>Unpin</span>
                          </>
                        ) : (
                          <>
                            <Pin className="h-3.5 w-3.5" />
                            <span>Pin</span>
                          </>
                        )}
                      </button>
                    </div>

                    <button
                      type="button"
                      disabled={isBusy || item.isIpBlocked}
                      onClick={() => void handleAction(item.id, "BLOCK_IP")}
                      className="inline-flex items-center gap-1 rounded-full border border-red-200 bg-red-50 px-3 py-1 text-xs font-semibold text-red-700 hover:bg-red-100 disabled:opacity-40"
                    >
                      <Ban className="h-3.5 w-3.5" />
                      <span>
                        {item.isIpBlocked ? "IP Hash Blocked" : "Block IP Hash"}
                      </span>
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
}
