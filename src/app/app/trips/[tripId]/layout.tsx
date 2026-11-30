import Link from "next/link";
import Image from "next/image";
import { notFound } from "next/navigation";
import { ArrowLeft, GearSix } from "@phosphor-icons/react/dist/ssr";
import { TripTabs } from "@/components/app/TripTabs";
import { getTripView } from "@/lib/data/trips";
import { daysUntil } from "@/lib/format";

function CountdownPlate({ days }: { days: number | null }) {
  if (days === null || days < 0) return null;
  const big = days === 0 ? "GO" : String(days);
  const label = days === 0 ? "Ngayon na" : "Araw pa";
  return (
    <div
      className="flex shrink-0 flex-col items-center rounded-[0.6rem] bg-sun px-4 pb-2 pt-2.5 text-on-sun sm:px-5 sm:pt-3"
      style={{
        boxShadow:
          "inset 0 0 0 3px var(--ink), inset 0 0 0 6px var(--sun), inset 0 0 0 7.5px var(--ink)",
      }}
    >
      <span className="tnum font-sign text-4xl leading-none sm:text-6xl">{big}</span>
      <span className="mt-1 text-[11px] font-extrabold uppercase tracking-[0.22em]">
        {label}
      </span>
    </div>
  );
}

export default async function TripLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ tripId: string }>;
}) {
  const { tripId } = await params;
  const trip = await getTripView(tripId);
  if (!trip) notFound();

  const days = daysUntil(trip.startDate);
  const place = trip.destination || trip.name;
  const cover =
    trip.coverImageUrl ?? `https://picsum.photos/seed/${trip.coverSeed}/720/540`;

  return (
    <div className="px-5 pb-12 pt-2 sm:px-8 lg:px-12">
      {/* Signboard + cover print */}
      <div className="flex flex-wrap items-center gap-x-10 gap-y-8">
        <section
          aria-label={`${trip.name} trip`}
          className="min-w-0 flex-[999_1_600px] rounded-card border-[3px] border-ink bg-ink px-5 pb-5 pt-4 text-on-ink sm:px-9 sm:pb-6 sm:pt-5"
          style={{ boxShadow: "10px 10px 0 var(--accent)" }}
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <Link
              href="/app/trips"
              className="inline-flex min-h-10 items-center gap-1.5 rounded-md px-2 py-2 text-sm font-bold text-on-ink/80 transition-colors hover:bg-white/10 hover:text-on-ink"
            >
              <ArrowLeft size={16} weight="bold" />
              Trips
            </Link>
            <div className="flex items-center gap-2">
              <span className="rounded-md border-2 border-sun px-2.5 py-0.5 text-xs font-extrabold uppercase tracking-[0.14em] text-sun">
                {trip.status}
              </span>
              <Link
                href={`/app/trips/${trip.id}/settings`}
                className="inline-flex min-h-10 items-center gap-1.5 rounded-md px-2 py-2 text-sm font-bold text-on-ink/80 transition-colors hover:bg-white/10 hover:text-on-ink"
              >
                <GearSix size={16} weight="bold" />
                Settings
              </Link>
            </div>
          </div>

          <div className="mt-3 flex flex-wrap items-end justify-between gap-4 sm:mt-4 sm:gap-6">
            <h1 className="min-w-0">
              <span className="block text-xs font-extrabold uppercase tracking-[0.22em] text-sun sm:text-sm">
                {trip.name} · {trip.dateRange}
              </span>
              <span className="mt-2 block break-words font-sign text-4xl uppercase leading-[0.92] sm:text-6xl xl:text-7xl">
                {place}
              </span>
            </h1>
            <CountdownPlate days={days} />
          </div>

          <ul className="mt-4 flex flex-wrap gap-2 text-[13px] font-semibold sm:mt-5">
            <li className="rounded-full bg-white/10 px-3 py-1.5">{trip.dateRange}</li>
            <li className="rounded-full bg-white/10 px-3 py-1.5">
              {trip.members.length} pasahero
            </li>
            {trip.itinerary.length > 0 && (
              <li className="rounded-full bg-white/10 px-3 py-1.5">
                {trip.itinerary.length} {trip.itinerary.length === 1 ? "day" : "days"} planned
              </li>
            )}
          </ul>
        </section>

        <figure className="relative mx-auto hidden w-full max-w-[19rem] flex-[1_1_240px] rotate-[2.5deg] lg:block bg-white p-3 pb-4 shadow-[0_22px_40px_-20px_rgb(0_0_0/0.5)]">
          <span
            aria-hidden
            className="absolute -top-3.5 left-1/2 h-7 w-24 -translate-x-1/2 -rotate-[4deg] bg-tape"
          />
          <div className="relative aspect-[4/3] w-full overflow-hidden bg-surface-inset">
            <Image
              src={cover}
              alt={`Cover photo for ${trip.name}`}
              fill
              priority
              sizes="(min-width: 1024px) 304px, 80vw"
              className="object-cover"
            />
          </div>
          <figcaption className="mt-2.5 font-hand text-2xl leading-tight text-[#15171a]">
            {place}
          </figcaption>
        </figure>
      </div>

      <div className="mt-6 sm:mt-10">
        <TripTabs tripId={trip.id} />
      </div>

      <div className="pt-6 sm:pt-8">{children}</div>
    </div>
  );
}
