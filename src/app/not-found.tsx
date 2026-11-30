import Link from "next/link";
import { Logo } from "@/components/ui/Logo";

export default function NotFound() {
  return (
    <main className="flex min-h-dvh items-center justify-center bg-bg px-5 py-12 text-text">
      <section className="w-full max-w-md rounded-card bg-surface p-8 text-center shadow-soft-md ring-1 ring-border">
        <Logo className="mx-auto h-12 w-12" />
        <p className="mt-5 text-sm font-bold uppercase tracking-[0.18em] text-accent">404</p>
        <h1 className="mt-2 text-2xl font-extrabold tracking-tight">This stop isn&apos;t on the itinerary</h1>
        <p className="mt-2 text-sm leading-6 text-text-secondary">
          The page may have moved, or the trip is no longer available.
        </p>
        <Link
          href="/app"
          className="mt-6 inline-flex rounded-pill bg-accent px-5 py-2.5 text-sm font-bold text-accent-fg transition-colors hover:bg-accent-hover"
        >
          Back to trips
        </Link>
      </section>
    </main>
  );
}
