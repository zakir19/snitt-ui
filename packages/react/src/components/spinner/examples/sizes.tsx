import { Spinner } from '@snitt-ui/react/spinner';

export default function SpinnerSizes() {
  return (
    <div className="flex items-center gap-6">
      <Spinner label="Loading small" className="size-4" />
      <Spinner label="Loading medium" className="size-6 text-primary-ink" />
      <Spinner label="Loading large" className="size-10 text-muted-foreground" />
    </div>
  );
}
