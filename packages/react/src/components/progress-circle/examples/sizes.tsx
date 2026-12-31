import { ProgressCircle } from '@snitt-ui/react/progress-circle';

export default function ProgressCircleSizes() {
  return (
    <div className="flex items-center gap-4">
      <ProgressCircle value={30} aria-label="Packing, small" className="size-4" />
      <ProgressCircle value={55} aria-label="Packing, medium" className="size-8" />
      <ProgressCircle value={80} aria-label="Packing, large" className="size-16" />
      <ProgressCircle value={100} aria-label="Packed" className="size-12" />
    </div>
  );
}
