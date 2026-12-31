import { Gauge } from '@snitt-ui/react/gauge';

export default function GaugeSizes() {
  return (
    <div className="flex flex-wrap items-end justify-center gap-6">
      <Gauge size="sm" label="Returns desk" value={32} />
      <Gauge size="default" label="Packing bench" value={68} />
      <Gauge size="lg" label="Loading dock" value={91} />
    </div>
  );
}
