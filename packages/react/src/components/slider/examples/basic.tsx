import { Slider, SliderLabel, SliderValue } from '@snitt-ui/react/slider';

export default function SliderBasic() {
  return (
    <Slider className="max-w-sm" defaultValue={40}>
      <SliderLabel>Notification volume</SliderLabel>
      <SliderValue />
    </Slider>
  );
}
