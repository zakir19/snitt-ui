import type { PieceMeta } from '../kit/meta.ts';
import { SnapFrame } from './snap-frame.tsx';

export const meta: PieceMeta = {
  title: 'Snap frame',
  summary: 'Editing a card springs open the four rails of its frame one after another, and saving snaps them shut again in turn.',
  play: 'click',
  mood: 'quiet',
  tags: ['card', 'edit', 'form', 'frame', 'poster'],
  height: 340,
};

export default function Demo() {
  return (
    <SnapFrame
      title="Winter hours"
      edit="Change the hours"
      save="Save the hours"
      fields={[
        { label: 'Weekdays', value: '10 to 18' },
        { label: 'Saturday', value: '10 to 16' },
        { label: 'Sunday', value: 'Closed' },
      ]}
    />
  );
}
