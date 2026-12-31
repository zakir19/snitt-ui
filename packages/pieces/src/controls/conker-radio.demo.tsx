import type { PieceMeta } from '../kit/meta.ts';
import { ConkerRadio } from './conker-radio.tsx';

export const meta: PieceMeta = {
  title: 'Conker radio',
  summary: 'One conker hangs on a string above the group and swings across to the option you choose, rocking until it rests there.',
  play: 'click',
  mood: 'quiet',
  tags: ['radio', 'pendulum', 'conker', 'string', 'form'],
  controls: { legend: { type: 'text', value: 'Send it to' } },
  height: 280,
};

export default function Demo({ legend = 'Send it to' }: { legend?: string }) {
  return (
    <ConkerRadio
      legend={legend}
      defaultValue="store"
      options={[
        { value: 'door', label: 'My door' },
        { value: 'locker', label: 'A locker' },
        { value: 'store', label: 'The shop' },
      ]}
    />
  );
}
