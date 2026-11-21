import { Skeleton } from "@/components/ui/primitives";

export default function Loading() {
  return (
    <div className="w-full max-w-lg space-y-4" aria-busy="true">
      <Skeleton className="h-9 w-56" />
      <Skeleton className="h-11 w-full" />
      <Skeleton className="h-11 w-full" />
      <Skeleton className="h-11 w-full" />
    </div>
  );
}
