import { ProgressCircle } from '@snitt/react/progress-circle';

export default function ProgressCircleIndeterminate() {
  return (
    <p className="flex items-center gap-3 text-sm">
      <ProgressCircle aria-label="Fetching orders" className="size-6" />
      Fetching orders
    </p>
  );
}
