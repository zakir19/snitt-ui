import { StatusDot } from '@snitt-ui/react/status-dot';

export default function StatusDotAlone() {
  return (
    <div className="flex items-center gap-6">
      <StatusDot status="online" />
      <StatusDot status="away" />
      <StatusDot status="busy" />
      <StatusDot status="offline" />
      <StatusDot status="online" label="Warehouse system is running" className="size-4" />
    </div>
  );
}
