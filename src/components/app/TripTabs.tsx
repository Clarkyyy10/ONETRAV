"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";

export function TripTabs({ tripId }: { tripId: string }) {
  const pathname = usePathname();
  const scroller = useRef<HTMLElement>(null);
  const base = `/app/trips/${tripId}`;
  const tabs = [
    { href: base, label: "Overview" },
    { href: `${base}/itinerary`, label: "Itinerary" },
    { href: `${base}/locations`, label: "Locations" },
    { href: `${base}/budget`, label: "Budget" },
    { href: `${base}/contributions`, label: "Contributions" },
    { href: `${base}/expenses`, label: "Expenses" },
    { href: `${base}/members`, label: "Members" },
    { href: `${base}/activity`, label: "Activity" },
  ];

  // On narrow screens the tab row scrolls sideways: keep the current tab in view.
  useEffect(() => {
    const el = scroller.current;
    const active = el?.querySelector<HTMLElement>('[aria-current="page"]');
    if (!el || !active) return;
    const target = active.offsetLeft - (el.clientWidth - active.offsetWidth) / 2;
    el.scrollTo({ left: Math.max(0, target), behavior: "auto" });
  }, [pathname]);

  return (
    <nav
      ref={scroller}
      aria-label="Trip sections"
      className="-mx-5 overflow-x-auto px-5 pb-2 [scrollbar-width:none] sm:mx-0 sm:px-0 [&::-webkit-scrollbar]:hidden"
    >
      <ul className="relative flex min-w-max gap-1 rounded-control border-[2.5px] border-line bg-surface p-1 shadow-soft-sm">
        {tabs.map((tab) => {
          const active = pathname === tab.href;
          return (
            <li key={tab.href}>
              <Link
                href={tab.href}
                aria-current={active ? "page" : undefined}
                className={`inline-flex min-h-10 items-center rounded-[0.55rem] px-4 text-sm font-bold transition-colors duration-200 ${
                  active ? "bg-ink text-sun" : "text-text-secondary hover:bg-surface-2 hover:text-text"
                }`}
              >
                {tab.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
