import type { PieceMeta } from '../kit/meta.ts';
import { KelvinWake } from './kelvin-wake.tsx';

export const meta: PieceMeta = {
  title: 'Kelvin wake',
  summary: 'A small boat follows the pointer and drags a V of feathered waves, which run on ahead and flatten out when it stops.',
  play: 'pointer',
  mood: 'loud',
  tags: ['background', 'water', 'boat', 'waves', 'pointer'],
  controls: {
    wavelength: { type: 'range', min: 20, max: 70, step: 1, value: 42 },
    speed: { type: 'range', min: 60, max: 260, step: 10, value: 150 },
    color: { type: 'color', value: '#d9482b' },
  },
  height: 360,
  bleed: true,
};

export default function Demo({ wavelength = 42, speed = 150, color = '#d9482b' }: { wavelength?: number; speed?: number; color?: string }) {
  return <KelvinWake wavelength={wavelength} speed={speed} color={color} style={{ height: 360 }} />;
}
