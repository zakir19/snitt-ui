import { Slider } from '@snitt-ui/react/slider';

export default function SliderBubble() {
  return (
    <div className="max-w-sm pt-8">
      <Slider aria-label="Discount" defaultValue={0.2} min={0} max={0.5} step={0.01} largeStep={0.1} format={{ style: 'percent' }} valueBubble />
    </div>
  );
}
