import { PageSkeleton } from "@/components/ui/Skeleton";

export default function AppLoading() {
  return (
    <div className="px-5 sm:px-8">
      <PageSkeleton label="Loading your trips" />
    </div>
  );
}
