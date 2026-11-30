"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  House,
  SuitcaseRolling,
  EnvelopeSimple,
  Bell,
  User,
} from "@phosphor-icons/react";
import { PageTransition } from "@/components/ui/PageTransition";

const nav = [
  { href: "/app", label: "Home", icon: House, exact: true },
  { href: "/app/trips", label: "Trips", icon: SuitcaseRolling },
  { href: "/app/invitations", label: "Invites", icon: EnvelopeSimple, badge: true },
  { href: "/app/activity", label: "Activity", icon: Bell },
  { href: "/app/profile", label: "Profile", icon: User },
];

function isActive(pathname: string, href: string, exact?: boolean) {
  if (exact) return pathname === href;
  return pathname === href || pathname.startsWith(href + "/");
}

function Count({ n }: { n: number }) {
  if (n <= 0) return null;
  return (
    <span className="tnum inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-accent px-1.5 text-[11px] font-extrabold text-accent-fg">
      {n > 9 ? "9+" : n}
    </span>
  );
}

export function Wordmark({ className = "" }: { className?: string }) {
  return (
    <span className={`font-sign text-2xl leading-none ${className}`}>
      ONE<span className="text-accent">TRAVEL</span>
    </span>
  );
}

export function AppShell({
  children,
  invitationCount = 0,
}: {
  children: React.ReactNode;
  invitationCount?: number;
}) {
  const pathname = usePathname();

  return (
    <div className="flex min-h-[100dvh] w-full flex-col">
      <div className="stripe-band" aria-hidden />

      {/* Top bar */}
      <header className="flex items-center justify-between gap-4 px-5 py-4 sm:px-8 lg:px-12">
        <Link href="/app" aria-label="ONETRAVEL home">
          <Wordmark />
        </Link>

        <nav
          aria-label="Primary"
          className="hidden items-center gap-1 rounded-control border-[2.5px] border-line bg-surface p-1 lg:flex"
        >
          {nav.map((item) => {
            const active = isActive(pathname, item.href, item.exact);
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={`flex items-center gap-2 rounded-[0.55rem] px-4 py-2 text-sm font-bold transition-colors duration-200 ${
                  active
                    ? "bg-ink text-sun"
                    : "text-text hover:bg-surface-2"
                }`}
              >
                {item.label}
                {item.badge && <Count n={invitationCount} />}
              </Link>
            );
          })}
        </nav>

        <Link
          href="/app/trips/new"
          className="press inline-flex min-h-10 items-center gap-2 rounded-control border-[2.5px] border-line bg-sun px-4 py-2 text-sm font-extrabold text-on-sun shadow-soft-sm"
        >
          <span className="sm:hidden">+ New</span>
          <span className="hidden sm:inline">+ New trip</span>
        </Link>
      </header>

      {/* Main content: full width, no centered box */}
      <div className="flex min-w-0 flex-1 flex-col pb-24 lg:pb-0">
        <PageTransition>{children}</PageTransition>
      </div>

      {/* Mobile bottom nav */}
      <nav
        aria-label="Primary"
        className="fixed inset-x-0 bottom-0 z-40 border-t-[2.5px] border-line bg-surface lg:hidden"
        style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
      >
        <ul className="mx-auto flex max-w-md items-stretch justify-around">
          {nav.map((item) => {
            const active = isActive(pathname, item.href, item.exact);
            return (
              <li key={item.href} className="flex-1">
                <Link
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  className={`relative flex flex-col items-center gap-1 py-2.5 text-[11px] font-bold transition-colors duration-200 ${
                    active ? "text-accent" : "text-text-muted hover:text-text"
                  }`}
                >
                  {active && (
                    <span className="absolute inset-x-5 top-0 h-1 rounded-b bg-accent" />
                  )}
                  <item.icon size={24} weight={active ? "fill" : "regular"} />
                  {item.label}
                  {item.badge && invitationCount > 0 && (
                    <span className="absolute right-1/2 top-1.5 -mr-4 h-2.5 w-2.5 rounded-full border-2 border-surface bg-accent" />
                  )}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </div>
  );
}
