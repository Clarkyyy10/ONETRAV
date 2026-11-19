"use client";

import { useEffect } from "react";

export default function GlobalError({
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
    <html lang="en">
      <body>
        <main className="flex min-h-dvh items-center justify-center bg-[#f7f5f2] px-5 py-12 text-[#1c1917]">
          <section className="w-full max-w-md rounded-3xl bg-white p-8 text-center shadow-lg">
            <h1 className="text-2xl font-extrabold">ONETRAVEL hit a detour</h1>
            <p className="mt-2 text-sm leading-6 text-[#57534e]">
              The app couldn&apos;t finish loading. Please try once more.
            </p>
            <button
              type="button"
              onClick={reset}
              className="mt-6 rounded-full bg-[#0e7c73] px-5 py-2.5 text-sm font-bold text-white"
            >
              Try again
            </button>
          </section>
        </main>
      </body>
    </html>
  );
}
