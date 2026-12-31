import { Sparkline } from '@snitt-ui/react/sparkline';

const signups = [12, 18, 15, 22, 19, 26, 31, 28, 35, 33, 39, 44];
const returns = [9, 7, 8, 6, 7, 5, 6, 4, 5, 3, 4, 3];

export default function Example() {
  return (
    <div className="flex flex-wrap items-center gap-8">
      <Sparkline label="Signups per week" data={signups} />
      <Sparkline variant="area" label="Signups per week" data={signups} />
      <Sparkline variant="bar" label="Signups per week" data={signups} />
      <Sparkline label="Returns per week" data={returns} className="text-success-edge" />
    </div>
  );
}
