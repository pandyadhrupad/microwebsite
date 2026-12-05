"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense } from "react";
import { AuthSignInCard } from "@/components/auth/AuthSignInCard";

function LoginClient() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const rawNext = searchParams.get("next") ?? "/editor";
  const nextPath =
    rawNext.startsWith("/") && !rawNext.startsWith("//") ? rawNext : "/editor";
  const errorParam = searchParams.get("error");

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#FAF6EE] px-4 py-12 text-stone-900">
      <div className="w-full max-w-md rounded-3xl border border-stone-200 bg-white p-6 shadow-sm sm:p-8">
        <div className="mb-4 flex items-center justify-between">
          <Link
            href="/"
            className="text-sm font-extrabold tracking-tight text-stone-900 no-underline"
          >
            PaperCard
          </Link>
          <Link
            href="/editor"
            className="text-xs font-medium text-stone-500 no-underline hover:text-stone-900"
          >
            Back to Editor
          </Link>
        </div>

        {errorParam ? (
          <div className="mb-4 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700">
            Your sign-in link was invalid or expired. Request a new one below.
          </div>
        ) : null}

        <AuthSignInCard
          redirectTo={nextPath}
          onAuthenticated={() => {
            router.push(nextPath);
            router.refresh();
          }}
        />
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[#FAF6EE] text-sm text-stone-600">
          Loading sign-in…
        </div>
      }
    >
      <LoginClient />
    </Suspense>
  );
}
