"use client";

import { KeyRound, Mail, Sparkles } from "lucide-react";
import { useState, type FormEvent } from "react";
import type { OwnedPageSummary } from "@/lib/pages";

export interface AuthUserSummary {
  id: string;
  email: string;
  name: string | null;
}

interface AuthSignInCardProps {
  title?: string;
  subtitle?: string;
  redirectTo?: string;
  devAuthAvailable?: boolean;
  onAuthenticated?: (payload: {
    user: AuthUserSummary;
    pages: OwnedPageSummary[];
  }) => void;
}

export function AuthSignInCard({
  title = "Sign in to PaperCard",
  subtitle = "Sign in to claim a handle, publish live pages, and moderate your inbox.",
  redirectTo = "/editor",
  devAuthAvailable = true,
  onAuthenticated,
}: AuthSignInCardProps) {
  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [loadingMode, setLoadingMode] = useState<"dev" | "magic-link" | null>(
    null,
  );
  const [error, setError] = useState<string | null>(null);
  const [magicLinkInfo, setMagicLinkInfo] = useState<{
    message: string;
    devMagicLink?: string;
  } | null>(null);

  const submitLogin = async (mode: "dev" | "magic-link") => {
    setError(null);
    setMagicLinkInfo(null);

    if (!email.trim()) {
      setError("Enter your email address.");
      return;
    }

    setLoadingMode(mode);
    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: email.trim(),
          name: name.trim() || undefined,
          mode,
          redirect: redirectTo,
        }),
      });

      const data = (await response.json().catch(() => ({}))) as {
        ok?: boolean;
        error?: string;
        method?: string;
        message?: string;
        devMagicLink?: string;
        user?: AuthUserSummary;
        pages?: OwnedPageSummary[];
      };

      if (!response.ok) {
        setError(data.error ?? "Sign-in failed. Please try again.");
        return;
      }

      if (data.method === "dev" && data.user) {
        onAuthenticated?.({
          user: data.user,
          pages: data.pages ?? [],
        });
        return;
      }

      setMagicLinkInfo({
        message: data.message ?? "Check your email for a sign-in link.",
        devMagicLink: data.devMagicLink,
      });
    } catch {
      setError("Network error while signing in.");
    } finally {
      setLoadingMode(null);
    }
  };

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    void submitLogin(devAuthAvailable ? "dev" : "magic-link");
  };

  return (
    <div className="flex flex-col gap-4">
      <div>
        <h2 className="m-0 text-lg font-bold tracking-tight text-stone-900">
          {title}
        </h2>
        <p className="m-0 mt-1 text-xs leading-relaxed text-stone-600">
          {subtitle}
        </p>
      </div>

      <form onSubmit={handleSubmit} className="flex flex-col gap-3">
        <label className="flex flex-col gap-1">
          <span className="text-xs font-semibold text-stone-700">Email</span>
          <input
            type="email"
            required
            maxLength={180}
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            placeholder="you@example.com"
            className="rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-sm text-stone-900 outline-none focus:border-stone-500 focus:bg-white"
          />
        </label>

        <label className="flex flex-col gap-1">
          <span className="text-xs font-semibold text-stone-700">
            Display Name{" "}
            <span className="font-normal text-stone-400">(optional)</span>
          </span>
          <input
            type="text"
            maxLength={80}
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder="Mina Park"
            className="rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-sm text-stone-900 outline-none focus:border-stone-500 focus:bg-white"
          />
        </label>

        {error ? (
          <p className="m-0 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700">
            {error}
          </p>
        ) : null}

        {magicLinkInfo ? (
          <div className="flex flex-col gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-950">
            <p className="m-0 font-medium">{magicLinkInfo.message}</p>
            {magicLinkInfo.devMagicLink ? (
              <a
                href={magicLinkInfo.devMagicLink}
                className="inline-flex w-fit items-center gap-1.5 rounded-full bg-stone-900 px-3 py-1.5 text-xs font-semibold text-white no-underline hover:bg-stone-800"
              >
                <Sparkles className="h-3.5 w-3.5" />
                <span>Open Dev Magic Link</span>
              </a>
            ) : null}
          </div>
        ) : null}

        <div className="flex flex-wrap items-center gap-2 pt-1">
          {devAuthAvailable ? (
            <button
              type="submit"
              disabled={loadingMode !== null}
              className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-full bg-stone-900 px-4 py-2 text-xs font-semibold text-white hover:bg-stone-800 disabled:opacity-50"
            >
              <KeyRound className="h-3.5 w-3.5" />
              <span>
                {loadingMode === "dev"
                  ? "Signing in…"
                  : "Continue (Local Dev)"}
              </span>
            </button>
          ) : null}

          <button
            type={devAuthAvailable ? "button" : "submit"}
            disabled={loadingMode !== null}
            onClick={
              devAuthAvailable ? () => void submitLogin("magic-link") : undefined
            }
            className={`inline-flex items-center justify-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold disabled:opacity-50 ${
              devAuthAvailable
                ? "border border-stone-200 bg-white text-stone-800 hover:bg-stone-50"
                : "flex-1 bg-stone-900 text-white hover:bg-stone-800"
            }`}
          >
            <Mail className="h-3.5 w-3.5" />
            <span>
              {loadingMode === "magic-link"
                ? "Sending link…"
                : "Send Magic Link"}
            </span>
          </button>
        </div>

        {devAuthAvailable ? (
          <div className="flex items-center justify-between border-t border-stone-100 pt-2 text-[11px] text-stone-500">
            <span>Testing /demo moderation?</span>
            <button
              type="button"
              onClick={() => {
                setEmail("demo-owner@example.invalid");
                setName("Mina Park");
              }}
              className="font-semibold text-amber-700 hover:underline"
            >
              Fill demo owner
            </button>
          </div>
        ) : null}
      </form>
    </div>
  );
}
