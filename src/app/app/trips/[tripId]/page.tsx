import Link from "next/link";
import { notFound } from "next/navigation";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { getTripView } from "@/lib/data/trips";
import type { ActivityEntry, BudgetCategory, Member } from "@/lib/mock";
import { formatPeso, fundingPercent } from "@/lib/money";

/* ---------- Small building blocks in the Sakay style ---------- */

function Plate({
  title,
  aside,
  tone,
  children,
  className = "",
}: {
  title: string;
  aside?: React.ReactNode;
  tone: "sun" | "sky" | "ink";
  children: React.ReactNode;
  className?: string;
}) {
  const head = {
    sun: "bg-sun text-on-sun",
    sky: "bg-sky text-on-sky",
    ink: "bg-ink text-on-ink",
  }[tone];
  return (
    <section className={`overflow-hidden rounded-card border-[2.5px] border-line bg-surface shadow-soft-md ${className}`}>
      <div className={`flex items-center justify-between gap-3 border-b-[2.5px] border-line px-5 py-3 ${head}`}>
        <h2 className="font-sign text-lg leading-none">{title}</h2>
        {aside && <span className="text-[13px] font-extrabold">{aside}</span>}
      </div>
      {children}
    </section>
  );
}

function Stamp({ tone, children }: { tone: "success" | "warning" | "neutral"; children: React.ReactNode }) {
  const cls = {
    success: "border-success text-success -rotate-[4deg]",
    warning: "border-warning text-warning rotate-[3deg]",
    neutral: "border-text-secondary text-text-secondary -rotate-[2deg]",
  }[tone];
  return (
    <span className={`tnum inline-block shrink-0 rounded-md border-2 px-2 py-0.5 text-xs font-extrabold tracking-wide ${cls}`}>
      {children}
    </span>
  );
}

function Avatar({ initials, index }: { initials: string; index: number }) {
  const fills = ["bg-sun text-on-sun", "bg-accent-soft text-accent", "bg-sky text-on-sky", "bg-success-soft text-success"];
  return (
    <span
      className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full border-[2.5px] border-line text-xs font-extrabold ${fills[index % fills.length]}`}
    >
      {initials}
    </span>
  );
}

function memberStamp(m: Member) {
  const pending = m.pending ?? 0;
  if (m.target > 0 && m.paid >= m.target) return <Stamp tone="success">Bayad ✓</Stamp>;
  if (pending > 0) return <Stamp tone="warning">{formatPeso(pending)} to check</Stamp>;
  if (m.paid > 0) return <Stamp tone="neutral">{formatPeso(m.paid)} in</Stamp>;
  return <Stamp tone="neutral">Wala pa</Stamp>;
}

const activityColor: Record<ActivityEntry["kind"], string> = {
  contribution: "bg-sun",
  verified: "bg-success",
  budget: "bg-sky",
  expense: "bg-accent",
  member: "bg-surface",
};

const stopTints = ["bg-sky/15", "bg-sun/20", "bg-accent/12", "bg-success/15"];
const barColors = ["bg-success", "bg-sun", "bg-sky", "bg-accent"];

/* ---------- Page ---------- */

export default async function TripOverviewPage({
  params,
}: {
  params: Promise<{ tripId: string }>;
}) {
  const { tripId } = await params;
  const trip = await getTripView(tripId);
  if (!trip) notFound();

  const base = `/app/trips/${trip.id}`;
  const pct = fundingPercent(trip.raised, trip.target);
  const stillNeeded = Math.max(0, trip.target - trip.raised);
  const pendingTotal = trip.members.reduce((s, m) => s + (m.pending ?? 0), 0);
  const headcount = Math.max(1, trip.members.length);
  const perPerson = Math.round(trip.target / headcount);

  const byCategory = new Map<BudgetCategory, number>();
  for (const line of trip.budget) {
    byCategory.set(line.category, (byCategory.get(line.category) ?? 0) + line.estimated);
  }
  const categories = [...byCategory.entries()].sort((a, b) => b[1] - a[1]);
  const estimatedTotal = trip.budget.reduce((sum, l) => sum + l.estimated, 0);
  const biggest = categories[0]?.[1] ?? 0;

  const stopCount = trip.itinerary.reduce((n, d) => n + d.items.length, 0);
  const itineraryTotal = trip.itinerary.reduce(
    (sum, d) => sum + d.items.reduce((s, it) => s + it.amount, 0),
    0,
  );
  const hasTarget = trip.target > 0;

  const firstPending = trip.members.find((m) => (m.pending ?? 0) > 0);
  const nextStep = !hasTarget
    ? { text: "Set a fund target so everyone knows their share.", href: `${base}/settings`, cta: "Set the target" }
    : firstPending
      ? { text: `Check ${firstPending.name.split(" ")[0]}'s ${formatPeso(firstPending.pending ?? 0)} so it counts toward the fund.`, href: `${base}/contributions`, cta: "Review payment" }
      : stillNeeded > 0
        ? { text: `Kulang pa ${formatPeso(stillNeeded)}. Add a contribution when you can.`, href: `${base}/contributions`, cta: "Add contribution" }
        : { text: "Fully funded. Sakay na!", href: `${base}/itinerary`, cta: "See the plan" };

  // Stops are numbered across the whole trip, continuing from day to day.
  const dayOffsets = trip.itinerary.map((_, i) =>
    trip.itinerary.slice(0, i).reduce((n, d) => n + d.items.length, 0),
  );

  /* Nothing planned yet: a route of first steps instead of empty panels */
  if (trip.target === 0 && trip.itinerary.length === 0) {
    const steps = [
      { done: trip.itinerary.length > 0, title: "Build the itinerary", body: "Add days and stops, with what each one costs.", href: `${base}/itinerary` },
      { done: trip.budget.length > 0, title: "Add the budget", body: "Cabin, gas, food, pasalubong. The total becomes the fund target.", href: `${base}/budget` },
      { done: trip.members.length > 1, title: "Invite your pasahero", body: "Share your SAM-ID or invite friends from the Members tab.", href: `${base}/members` },
    ];
    return (
      <div className="flex flex-wrap items-start gap-8">
        <Plate title="Saan tayo pupunta?" tone="ink" className="min-w-0 flex-[999_1_560px]">
          <ol className="grid gap-4 p-5 sm:grid-cols-3">
            {steps.map((s, i) => (
              <li key={s.title}>
                <Link
                  href={s.href}
                  className="press flex h-full flex-col gap-2 rounded-control border-[2.5px] border-line bg-surface-2 p-4 shadow-soft-sm"
                >
                  <span className="flex h-8 w-8 items-center justify-center rounded-full bg-ink text-sm font-extrabold text-sun">
                    {s.done ? "✓" : i + 1}
                  </span>
                  <span className="text-base font-extrabold">{s.title}</span>
                  <span className="text-sm text-text-secondary">{s.body}</span>
                </Link>
              </li>
            ))}
          </ol>
        </Plate>
        <aside className="relative max-w-sm flex-[1_1_280px] -rotate-[1.5deg] bg-note p-6 font-hand text-text shadow-[0_18px_30px_-18px_rgb(0_0_0/0.55)]">
          <span aria-hidden className="absolute -top-3 left-8 h-6 w-20 rotate-3 bg-sky/30" />
          <p className="text-3xl font-bold">Paalala</p>
          <p className="mt-2 text-xl leading-snug">
            Once the itinerary has costs, ONETRAVEL totals everything and works out each person&rsquo;s share.
          </p>
        </aside>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-8">
      {/* Money, people, note */}
      <div className="grid items-start gap-7 [grid-template-columns:repeat(auto-fit,minmax(min(300px,100%),1fr))]">
        <Plate title="Pamasahe" aside={hasTarget ? `${pct}% in` : "No target yet"} tone="sun">
          {!hasTarget ? (
            <div className="flex flex-col gap-4 p-5">
              <p className="font-hand text-2xl leading-snug">Magkano ang kailangan?</p>
              <p className="text-[15px] text-text-secondary">
                {itineraryTotal > 0
                  ? `Your stops add up to ${formatPeso(itineraryTotal)} so far. Set a fund target and ONETRAVEL works out each person's share.`
                  : "Set a fund target and ONETRAVEL works out each person's share."}
              </p>
              <Link
                href={`${base}/settings`}
                className="press flex items-center justify-center rounded-control border-[2.5px] border-line bg-sun py-3.5 text-sm font-extrabold uppercase tracking-[0.06em] text-on-sun shadow-soft-sm"
              >
                Set the fund target
              </Link>
            </div>
          ) : (
          <div className="flex flex-col gap-4 p-5">
            <div className="flex items-end justify-between gap-3">
              <div>
                <p className="text-[13px] font-bold text-text-secondary">Each person pays</p>
                <p className="tnum font-sign text-4xl leading-none">{formatPeso(perPerson)}</p>
              </div>
              <p className="text-right text-[13px] text-text-secondary">
                of {formatPeso(trip.target)}
                <br />
                for {trip.members.length} {trip.members.length === 1 ? "person" : "people"}
              </p>
            </div>
            <ProgressBar value={pct} label="Trip funding progress" />
            <div className="tnum flex justify-between text-sm">
              <span>
                Collected <strong>{formatPeso(trip.raised)}</strong>
              </span>
              <span>
                Kulang <strong>{formatPeso(stillNeeded)}</strong>
              </span>
            </div>
            {pendingTotal > 0 && (
              <p className="tnum rounded-md bg-warning-soft px-3 py-2 text-[13px] font-semibold text-warning">
                {formatPeso(pendingTotal)} waiting for the Treasurer to check
              </p>
            )}
            <Link
              href={`${base}/contributions`}
              className="press flex h-13 items-center justify-center rounded-control border-[2.5px] border-line bg-accent py-3.5 text-sm font-extrabold uppercase tracking-[0.06em] text-accent-fg shadow-soft-sm"
            >
              Bayad po · Add contribution
            </Link>
          </div>
          )}
        </Plate>

        <Plate title={`Pasahero · ${trip.members.length}`} tone="sky">
          <ul className="px-5 pt-1">
            {trip.members.map((m, i) => (
              <li
                key={m.id}
                className="flex items-center gap-3 border-b-2 border-dashed border-border py-3.5 last:border-b-0"
              >
                <Avatar initials={m.initials} index={i} />
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-extrabold">{m.name}</span>
                  <span className="tnum block text-[13px] text-text-secondary">
                    {m.target > 0 ? `${formatPeso(Math.max(0, m.target - m.paid))} left of ${formatPeso(m.target)}` : "No share set yet"}
                  </span>
                </span>
                {memberStamp(m)}
              </li>
            ))}
          </ul>
          <div className="p-5 pt-2">
            <Link
              href={`${base}/members`}
              className="flex items-center justify-center rounded-control border-[2.5px] border-dashed border-line py-3 text-sm font-extrabold transition-colors hover:bg-surface-2"
            >
              + Invite with link or SAM-ID
            </Link>
          </div>
        </Plate>

        <aside
          aria-label="Split note"
          className="relative mt-2 -rotate-[1.5deg] bg-note p-6 pt-7 font-hand text-text shadow-[0_18px_30px_-18px_rgb(0_0_0/0.55)]"
        >
          <span aria-hidden className="absolute -top-3 left-8 h-6 w-20 rotate-3 bg-sky/30" />
          <p className="text-3xl font-bold">Hati-hati</p>
          {hasTarget ? (
            <>
              <p className="tnum mt-1 text-xl leading-snug">
                {formatPeso(trip.target)} ÷ {headcount} = <strong>{formatPeso(perPerson)} each</strong>
              </p>
              <ul className="tnum mt-2 space-y-0.5 text-xl leading-snug">
                {trip.members.slice(0, 4).map((m) => (
                  <li key={m.id}>
                    {m.name.split(" ")[0]}: {formatPeso(m.paid)} in, {formatPeso(Math.max(0, m.target - m.paid))} pa
                  </li>
                ))}
              </ul>
            </>
          ) : (
            <p className="mt-1 text-xl leading-snug">
              {trip.members.length} {trip.members.length === 1 ? "person" : "people"} going. Hati-hati once there&rsquo;s a target.
            </p>
          )}
          <p className="mt-3 text-xl leading-snug text-accent">Next: {nextStep.text}</p>
          <Link href={nextStep.href} className="mt-1 inline-block py-2 font-sans text-sm font-extrabold">
            {nextStep.cta} →
          </Link>
        </aside>
      </div>

      {/* Route strip */}
      <Plate
        title="Mga hintuan"
        tone="ink"
        aside={
          <span className="text-sun">
            {stopCount} {stopCount === 1 ? "stop" : "stops"} · {formatPeso(itineraryTotal)} planned
          </span>
        }
      >
        {trip.itinerary.length === 0 ? (
          <div className="flex flex-wrap items-center justify-between gap-4 p-5">
            <p className="text-[15px] text-text-secondary">No stops yet. Add the places you&rsquo;ll visit, day by day.</p>
            <Link href={`${base}/itinerary`} className="press rounded-control border-[2.5px] border-line bg-sun px-4 py-2.5 text-sm font-extrabold text-on-sun shadow-soft-sm">
              Build the itinerary
            </Link>
          </div>
        ) : (
          <div className="flex flex-col gap-6 p-5 sm:p-6">
            {trip.itinerary.map((day, dayIndex) => {
              const total = day.items.reduce((s, it) => s + it.amount, 0);
              return (
                <div key={day.id} className="flex flex-wrap items-stretch gap-4">
                  <div className="flex w-full shrink-0 flex-row flex-wrap items-baseline gap-x-3 border-b-[2.5px] border-line pb-2 sm:w-32 sm:flex-col sm:items-start sm:justify-center sm:border-b-0 sm:border-r-[2.5px] sm:pb-0 sm:pr-3">
                    <span className="font-sign text-xl leading-tight">{day.label}</span>
                    {day.date && <span className="text-[13px] font-bold text-text-secondary">{day.date}</span>}
                    <span className="tnum text-[13px] font-extrabold">{formatPeso(total)}</span>
                  </div>
                  {day.items.length === 0 ? (
                    <p className="self-center text-sm text-text-muted">No stops on this day yet.</p>
                  ) : (
                    <ol className="grid min-w-0 flex-[1_1_600px] gap-3 [grid-template-columns:repeat(auto-fill,minmax(min(170px,100%),1fr))]">
                      {day.items.map((it, itemIndex) => {
                        const stopNumber = dayOffsets[dayIndex] + itemIndex + 1;
                        return (
                          <li
                            key={it.id}
                            className={`flex flex-col gap-1.5 rounded-[0.6rem] p-3.5 ${stopTints[stopNumber % stopTints.length]}`}
                          >
                            <span className="flex items-center justify-between gap-2">
                              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-ink text-[11px] font-extrabold text-sun">
                                {stopNumber}
                              </span>
                              {it.time && <span className="text-[13px] font-extrabold text-accent">{it.time}</span>}
                            </span>
                            <span className="text-[15px] font-bold leading-snug">{it.title}</span>
                            {it.amount > 0 && (
                              <span className="tnum text-[13px] text-text-secondary">{formatPeso(it.amount)}</span>
                            )}
                          </li>
                        );
                      })}
                    </ol>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </Plate>

      {/* Receipt + stories */}
      <div className="grid items-start gap-7 [grid-template-columns:repeat(auto-fit,minmax(min(340px,100%),1fr))]">
        <section className="rounded-card border-[2.5px] border-line bg-surface p-5 shadow-soft-md sm:p-6">
          <div className="flex items-center justify-between">
            <h2 className="font-sign text-lg leading-none">Resibo · budget</h2>
            <Link href={`${base}/budget`} className="inline-block py-2 text-sm font-extrabold">
              View all →
            </Link>
          </div>
          {categories.length === 0 ? (
            <p className="mt-4 text-sm text-text-secondary">No budget items yet.</p>
          ) : (
            <div className="mt-4 flex flex-col gap-3">
              {categories.map(([cat, amount], i) => (
                <div key={cat} className="grid grid-cols-[minmax(0,8rem)_minmax(0,1fr)_auto] items-center gap-3 text-sm">
                  <span className="truncate font-semibold">{cat}</span>
                  <span className="h-3 overflow-hidden rounded-full border-2 border-line bg-surface-2">
                    <span
                      className={`block h-full ${barColors[i % barColors.length]}`}
                      style={{ width: `${biggest > 0 ? (amount / biggest) * 100 : 0}%` }}
                    />
                  </span>
                  <span className="tnum text-right font-extrabold">{formatPeso(amount)}</span>
                </div>
              ))}
            </div>
          )}
          <div className="tnum mt-4 flex justify-between border-t-[2.5px] border-dashed border-line pt-3 text-base font-extrabold">
            <span>Kabuuan</span>
            <span>{formatPeso(estimatedTotal)}</span>
          </div>
        </section>

        <section className="rounded-card border-[2.5px] border-line bg-surface p-5 shadow-soft-md sm:p-6">
          <div className="flex items-center justify-between">
            <h2 className="font-sign text-lg leading-none">Kwento · activity</h2>
            <Link href={`${base}/activity`} className="inline-block py-2 text-sm font-extrabold">
              All →
            </Link>
          </div>
          {trip.activity.length === 0 ? (
            <p className="mt-4 text-sm text-text-secondary">Nothing has happened yet.</p>
          ) : (
            <ul className="mt-4 flex flex-col gap-3.5">
              {trip.activity.map((a) => (
                <li key={a.id} className="grid grid-cols-[0.75rem_minmax(0,1fr)_auto] items-baseline gap-3">
                  <span className={`h-3 w-3 rounded-[3px] border-2 border-line ${activityColor[a.kind] ?? "bg-surface"}`} />
                  <span className="text-sm leading-snug">{a.text}</span>
                  <span className="whitespace-nowrap text-xs text-text-muted">{a.when}</span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
