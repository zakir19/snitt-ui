import type { PieceMeta } from '../kit/meta.ts';
import { PolarizerThemeDial } from './polarizer-theme-dial.tsx';

export const meta: PieceMeta = {
  title: 'Polarizer theme dial',
  summary: 'Two striped filters overlap on a theme button. Each click turns one of them further, until the light is shut out where they cross.',
  play: 'click',
  mood: 'quiet',
  times: 2,
  tags: ['theme', 'dark mode', 'toggle', 'light', 'button'],
  height: 200,
};

export default function Demo() {
  return <PolarizerThemeDial />;
}
