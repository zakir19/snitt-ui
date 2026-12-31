import { Progress, ProgressLabel } from '@snitt/react/progress';

export default function ProgressIndeterminate() {
  return (
    <Progress className="max-w-sm">
      <ProgressLabel>Connecting to the warehouse</ProgressLabel>
    </Progress>
  );
}
