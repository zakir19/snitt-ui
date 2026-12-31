import { Slider, SliderLabel } from '@snitt-ui/react/slider';

const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'];

export default function SliderMarks() {
  return (
    <Slider
      className="max-w-sm"
      defaultValue={2}
      min={0}
      max={4}
      marks={days.map((label, value) => ({ value, label }))}
      getValueText={(_formatted, value) => days[value] ?? ''}
    >
      <SliderLabel>Ship the order on</SliderLabel>
    </Slider>
  );
}
