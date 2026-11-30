import { AppHeader } from "@/components/app/AppHeader";
import { TripCard } from "@/components/app/TripCard";
import { ComingSoon } from "@/components/app/ComingSoon";
import { getDashboardTrips } from "@/lib/data/trips";

export default async function TripsPage() {
  const trips = await getDashboardTrips();

  return (
    <div className="px-5 py-6 sm:px-8 sm:py-8 lg:px-12">
      <AppHeader
        title="Trips"
      />
      {trips.length === 0 ? (
        <ComingSoon
          title="No trips yet"
          body="Create your first trip to start planning and saving together."
        />
      ) : (
        <div className="mt-8 grid gap-7 sm:grid-cols-2 xl:grid-cols-3">
          {trips.map((trip) => (
            <TripCard key={trip.id} trip={trip} />
          ))}
        </div>
      )}
    </div>
  );
}
