import Link from "next/link";
import { AppHeader } from "@/components/app/AppHeader";
import { TripCard } from "@/components/app/TripCard";
import { ButtonLink } from "@/components/ui/Button";
import { Money } from "@/components/ui/Money";
import { Stagger, StaggerItem } from "@/components/ui/Stagger";
import { getDashboardTrips, getSessionProfile } from "@/lib/data/trips";
import { seedSampleTripAction } from "./actions";

/** Greeting by the hour in the Philippines; the server itself may run in UTC. */
function greeting() {
  const h =
    Number(
      new Date().toLocaleString("en-US", {
        timeZone: "Asia/Manila",
        hour: "numeric",
        hour12: false,
      }),
    ) % 24;
  if (h < 12) return "Good morning";
  if (h < 18) return "Good afternoon";
  return "Good evening";
}

function todayLabel() {
  return new Date().toLocaleDateString("en-PH", {
    weekday: "long",
    month: "long",
    day: "numeric",
    timeZone: "Asia/Manila",
  });
}

export default async function DashboardPage() {
  const [profile, trips] = await Promise.all([
    getSessionProfile(),
    getDashboardTrips(),
  ]);
  const name = profile?.name ?? "there";
  const first = name.trim().split(/\s+/)[0] || name;
  const firstName = first.charAt(0).toUpperCase() + first.slice(1);

  if (trips.length === 0) {
    return (
      <div className="px-5 py-6 sm:px-8 sm:py-8 lg:px-12">
        <AppHeader eyebrow={`${greeting()}, ${firstName}`} title="Your trips" />
        <div className="mt-10 max-w-xl rounded-card border-[2.5px] border-line bg-surface p-8 shadow-soft-lg">
          <p className="font-hand text-3xl text-accent">Saan tayo next?</p>
          <h2 className="mt-1 font-sign text-2xl leading-tight">No trips yet</h2>
          <p className="mt-3 text-[15px] leading-relaxed text-text-secondary">
            Start planning something with your group. Create a trip from
            scratch, or drop in a sample trip to see how everything fits
            together.
          </p>
          <div className="mt-6 flex flex-wrap items-center gap-3">
            <ButtonLink href="/app/trips/new" size="lg" trailingIcon>
              Create your first trip
            </ButtonLink>
            <form action={seedSampleTripAction}>
              <button
                type="submit"
                className="rounded-control px-5 py-2.5 text-sm font-extrabold text-accent transition-colors hover:bg-accent-soft"
              >
                Add a sample trip
              </button>
            </form>
          </div>
        </div>
      </div>
    );
  }

  // Personal snapshot from the first trip the user participates in.
  const mine = trips.find((t) =>
    t.members.some(
      (m) => (profile?.id ? m.id === profile.id : m.name === name) && m.target > 0,
    ),
  );
  const me = mine?.members.find((m) =>
    profile?.id ? m.id === profile.id : m.name === name,
  );
  const myRemaining = me ? Math.max(0, me.target - me.paid) : 0;

  return (
    <div className="px-5 py-6 sm:px-8 sm:py-8 lg:px-12">
      <AppHeader eyebrow={`${greeting()}, ${firstName} · ${todayLabel()}`} title="Your trips" />

      {mine && me && (
        <Stagger className="mt-7 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          <StaggerItem className="rounded-card border-[2.5px] border-line bg-accent p-5 text-accent-fg shadow-soft-md">
            <p className="text-xs font-extrabold uppercase tracking-[0.16em] text-accent-fg/85">
              Your share left
            </p>
            <Money centavos={myRemaining} size="lg" className="mt-1 block" animate />
            <p className="mt-1 text-sm font-semibold text-accent-fg/85">for {mine.name}</p>
          </StaggerItem>
          <StaggerItem className="rounded-card border-[2.5px] border-line bg-surface p-5 shadow-soft-md">
            <p className="text-xs font-extrabold uppercase tracking-[0.16em] text-text-secondary">
              You&rsquo;ve put in
            </p>
            <Money centavos={me.paid} size="lg" className="mt-1 block" animate />
            <p className="mt-1 text-sm text-text-secondary">verified by the Treasurer</p>
          </StaggerItem>
          <StaggerItem className="rounded-card border-[2.5px] border-line bg-sun p-5 text-on-sun shadow-soft-md">
            <p className="text-xs font-extrabold uppercase tracking-[0.16em]">Biyahe</p>
            <p className="tnum mt-1 font-sign text-3xl">{trips.length}</p>
            <p className="mt-1 text-sm font-semibold">
              {trips.length === 1 ? "trip" : "trips"} you&rsquo;re on
            </p>
          </StaggerItem>
        </Stagger>
      )}

      <Stagger className="mt-9 grid gap-7 sm:grid-cols-2 xl:grid-cols-3">
        {trips.map((trip) => (
          <StaggerItem key={trip.id}>
            <TripCard trip={trip} />
          </StaggerItem>
        ))}
        <StaggerItem>
          <Link
            href="/app/trips/new"
            className="flex h-full min-h-64 flex-col items-center justify-center gap-2 rounded-card border-[2.5px] border-dashed border-line p-6 text-center transition-colors hover:bg-surface"
          >
            <span className="flex h-12 w-12 items-center justify-center rounded-full border-[2.5px] border-line bg-sun font-sign text-2xl text-on-sun">
              +
            </span>
            <span className="font-sign text-lg">New trip</span>
            <span className="font-hand text-xl text-text-secondary">Saan tayo next?</span>
          </Link>
        </StaggerItem>
      </Stagger>
    </div>
  );
}
