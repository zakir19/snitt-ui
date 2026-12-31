import type { PieceMeta } from '../kit/meta.ts';
import { NestingTiers } from './nesting-tiers.tsx';

export const meta: PieceMeta = {
  title: 'Nesting tiers',
  summary: 'Three plans sit inside one another like nesting dolls, and choosing one opens its shell and sets out the smaller plans it holds.',
  play: 'click',
  mood: 'loud',
  tags: ['pricing', 'plans', 'radio', 'cards', 'dolls'],
  height: 320,
};

export default function Demo() {
  return (
    <NestingTiers
      label="Choose a repair plan"
      plans={[
        { name: 'Expedition', price: '€79 a year', adds: 'plus a loan jacket' },
        { name: 'Crew', price: '€39 a year', adds: 'plus free pickup' },
        { name: 'Solo', price: '€19 a year', adds: 'one repair' },
      ]}
    />
  );
}
