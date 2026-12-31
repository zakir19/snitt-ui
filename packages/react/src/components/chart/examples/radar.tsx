import { RadarGraph } from '@snitt-ui/react/chart';

const scores = [
  { measure: 'Warmth', fjall: 62, vind: 84 },
  { measure: 'Rain', fjall: 92, vind: 35 },
  { measure: 'Wind', fjall: 88, vind: 61 },
  { measure: 'Weight', fjall: 54, vind: 79 },
  { measure: 'Wear', fjall: 81, vind: 58 },
  { measure: 'Price', fjall: 40, vind: 74 },
];

export default function Example() {
  return (
    <RadarGraph
      label="Test scores of two jackets"
      data={scores}
      index="measure"
      max={100}
      series={[
        { key: 'fjall', label: 'Fjäll shell' },
        { key: 'vind', label: 'Vind fleece' },
      ]}
    />
  );
}
