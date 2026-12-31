import { Slider, SliderLabel, SliderValue } from '@snitt-ui/react/slider';

export default function SliderRange() {
  return (
    <Slider
      className="max-w-sm"
      defaultValue={[600, 2400]}
      min={0}
      max={4000}
      step={100}
      largeStep={500}
      minStepsBetweenValues={2}
      thumbLabels={['Lowest price', 'Highest price']}
      format={{ style: 'currency', currency: 'SEK', maximumFractionDigits: 0 }}
    >
      <SliderLabel>Price</SliderLabel>
      <SliderValue />
    </Slider>
  );
}
