"use client";

import { useEffect } from "react";
import { Logo } from "@/components/ui/Logo";

export default function ErrorPage({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <main className="flex min-h-dvh items-center justify-center bg-bg px-5 py-12 text-text">
      <section className="w-full max-w-md rounded-card bg-surface p-8 text-center shadow-soft-md ring-1 ring-border">
        <Logo className="mx-auto h-12 w-12" />
        <h1 className="mt-5 text-2xl font-extrabold tracking-tight">Something went off route</h1>
        <p className="mt-2 text-sm leading-6 text-text-secondary">
          We couldn&apos;t load this page. Your saved trip data has not been changed.
        </p>
        <div className="mt-6 flex flex-col justify-center gap-3 sm:flex-row">
          <button
            type="button"
            onClick={reset}
            className="rounded-pill bg-accent px-5 py-2.5 text-sm font-bold text-accent-fg transition-colors hover:bg-accent-hover"
          >
            Try again
          </button>
          <a
            href="/app"
            className="rounded-pill bg-surface-2 px-5 py-2.5 text-sm font-bold text-text ring-1 ring-border-strong"
          >
            Back to trips
          </a>
        </div>
      </section>
    </main>
  );
}
