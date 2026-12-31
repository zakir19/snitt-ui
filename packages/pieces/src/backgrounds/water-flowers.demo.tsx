import type { PieceMeta } from '../kit/meta.ts';
import { WaterFlowers } from './water-flowers.tsx';

export const meta: PieceMeta = {
  title: 'Water flowers',
  summary: 'Click still water and a paper pellet drops in, soaks, unfolds in jerks into a flower and nudges the others aside.',
  play: 'click',
  mood: 'loud',
  tags: ['background', 'flowers', 'water', 'paper', 'click'],
  height: 360,
  bleed: true,
};

export default function Demo() {
  return <WaterFlowers style={{ height: 360 }} />;
}
