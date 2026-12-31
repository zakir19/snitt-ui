import { Slider } from '@snitt-ui/react/slider';

export default function SliderVertical() {
  return (
    <div className="flex gap-10 pt-2">
      <Slider orientation="vertical" aria-label="Warmth" defaultValue={70} valueBubble />
      <Slider
        orientation="vertical"
        aria-label="Brightness"
        defaultValue={45}
        marks={[
          { value: 0, label: 'Off' },
          { value: 50, label: 'Half' },
          { value: 100, label: 'Full' },
        ]}
      />
    </div>
  );
}
