import { CompareSlider, CompareSliderAfter, CompareSliderBefore } from '@snitt-ui/react/compare-slider';

function Order() {
  return (
    <div className="grid h-full justify-items-center gap-1 bg-card px-6 py-8 text-card-foreground">
      <p className="text-sm text-muted-foreground">Order 10482</p>
      <p className="text-2xl font-semibold tracking-tight">1 249 kr</p>
      <p className="text-sm">Fjäll parka, size M</p>
    </div>
  );
}

export default function CompareSliderThemes() {
  return (
    <CompareSlider className="w-full max-w-sm" defaultValue={55}>
      <CompareSliderBefore className="light">
        <Order />
      </CompareSliderBefore>
      <CompareSliderAfter className="dark">
        <Order />
      </CompareSliderAfter>
    </CompareSlider>
  );
}
