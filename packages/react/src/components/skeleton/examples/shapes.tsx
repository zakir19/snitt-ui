import { Skeleton } from '@snitt-ui/react/skeleton';

export default function SkeletonShapes() {
  return (
    <div className="grid w-full max-w-sm gap-3">
      <Skeleton className="h-32 rounded-xl" />
      <div className="flex items-center gap-3">
        <Skeleton className="size-9 rounded-full" />
        <Skeleton className="h-9 flex-1 rounded-lg" />
        <Skeleton className="h-9 w-20 rounded-lg" />
      </div>
    </div>
  );
}
