import type { PieceMeta } from '../kit/meta.ts';
import { ChessClockToggle } from './chess-clock-toggle.tsx';

export const meta: PieceMeta = {
  title: 'Chess clock toggle',
  summary: 'Press your own plunger and a rocking bar lifts the other one, which starts the little hands on that side only.',
  play: 'click',
  mood: 'loud',
  tags: ['toggle', 'radio', 'chess', 'clock', 'turns'],
  controls: { legend: { type: 'text', value: 'Whose move' } },
  height: 340,
};

export default function Demo({ legend = 'Whose move' }: { legend?: string }) {
  return <ChessClockToggle legend={legend} players={['Maja', 'Aksel']} defaultValue="Aksel" />;
}
