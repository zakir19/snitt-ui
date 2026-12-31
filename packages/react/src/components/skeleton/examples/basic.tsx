import { Button } from '@snitt-ui/react/button';
import { Skeleton, SkeletonReveal, SkeletonText } from '@snitt-ui/react/skeleton';
import { useEffect, useState } from 'react';

const placeholder = (
  <div className="flex gap-3">
    <Skeleton className="size-10 shrink-0 rounded-full" />
    <SkeletonText lines={2} className="min-w-0 flex-1" />
  </div>
);

export default function SkeletonBasic() {
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!loading) return;
    const timer = setTimeout(() => setLoading(false), 2000);
    return () => clearTimeout(timer);
  }, [loading]);

  return (
    <div className="grid w-full max-w-sm gap-3">
      <div className="rounded-xl bg-card p-4 text-card-foreground">
        <SkeletonReveal loading={loading} fallback={placeholder} labels={{ loading: 'Loading customer', loaded: 'Customer loaded' }}>
          <div className="flex gap-3">
            <span aria-hidden="true" className="grid size-10 shrink-0 place-items-center rounded-full bg-secondary text-sm font-medium">
              ML
            </span>
            <p className="min-w-0 text-sm leading-5">
              <span className="block font-medium">Maja Lindqvist</span>
              <span className="block text-muted-foreground">12 orders, last on Tuesday</span>
            </p>
          </div>
        </SkeletonReveal>
      </div>
      <Button variant="outline" size="sm" className="justify-self-start" disabled={loading} focusableWhenDisabled onClick={() => setLoading(true)}>
        Load again
      </Button>
    </div>
  );
}
