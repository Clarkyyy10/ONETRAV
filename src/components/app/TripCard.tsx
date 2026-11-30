import Link from "next/link";
import Image from "next/image";
import { ProgressBar } from "@/components/ui/ProgressBar";
import type { Trip } from "@/lib/mock";
import { daysUntil } from "@/lib/format";
import { formatPeso, fundingPercent } from "@/lib/money";

/** A trip as a jeepney route ticket: ink signboard on top, cover print, fund bar. */
export function TripCard({ trip }: { trip: Trip }) {
  const pct = fundingPercent(trip.raised, trip.target);
  const stillNeeded = Math.max(0, trip.target - trip.raised);
  const isFunding = trip.target > 0;
  const days = daysUntil(trip.startDate);
  const place = trip.destination || trip.name;

  return (
    <Link
      href={`/app/trips/${trip.id}`}
      className="press group flex h-full flex-col overflow-hidden rounded-card border-[2.5px] border-line bg-surface shadow-soft-md"
    >
      <div className="flex items-start justify-between gap-3 bg-ink px-5 pb-4 pt-4 text-on-ink">
        <div className="min-w-0">
          <p className="truncate text-[11px] font-extrabold uppercase tracking-[0.2em] text-sun">
            {trip.status} · {trip.dateRange}
          </p>
          <h3 className="mt-1.5 truncate font-sign text-2xl uppercase leading-none">{place}</h3>
        </div>
        {days !== null && days >= 0 && (
          <span className="tnum shrink-0 rounded-md bg-sun px-2 py-1 text-center text-on-sun shadow-[inset_0_0_0_2px_var(--ink)]">
            <span className="block font-sign text-xl leading-none">{days === 0 ? "GO" : days}</span>
            <span className="block text-[9px] font-extrabold uppercase tracking-[0.16em]">
              {days === 0 ? "today" : "araw pa"}
            </span>
          </span>
        )}
      </div>

      <div className="relative h-32 w-full overflow-hidden border-y-[2.5px] border-line">
        <Image
          src={trip.coverImageUrl ?? `https://picsum.photos/seed/${trip.coverSeed}/720/320`}
          alt=""
          fill
          sizes="(min-width: 1280px) 30vw, (min-width: 640px) 45vw, 100vw"
          className="object-cover ease-fluid transition-transform duration-500 group-hover:scale-105"
        />
      </div>

      <div className="flex flex-1 flex-col gap-3 p-5">
        <div className="flex items-baseline justify-between gap-3">
          <p className="truncate text-lg font-extrabold">{trip.name}</p>
          <p className="shrink-0 text-sm font-bold text-text-secondary">
            {trip.members.length} pasahero
          </p>
        </div>

        {isFunding ? (
          <>
            <ProgressBar value={pct} label={`${trip.name} funding progress`} />
            <div className="tnum flex justify-between text-sm">
              <span>
                <strong>{formatPeso(trip.raised)}</strong> of {formatPeso(trip.target)}
              </span>
              <span className="font-extrabold text-accent">{pct}%</span>
            </div>
            <p className="tnum text-sm text-text-secondary">Kulang pa {formatPeso(stillNeeded)}</p>
          </>
        ) : (
          <p className="font-hand text-xl leading-snug text-text-secondary">
            Still planning. Add stops and costs to set the fund target.
          </p>
        )}
      </div>
    </Link>
  );
}
