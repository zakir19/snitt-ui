import type { PieceMeta } from '../kit/meta.ts';
import { PunchClockIn } from './punch-clock-in.tsx';

export const meta: PieceMeta = {
  title: 'Punch clock in',
  summary: 'The time card drops into the button, gets a thump and rises again with the hour printed in its next free row.',
  play: 'click',
  mood: 'quiet',
  tags: ['button', 'time', 'attendance', 'stamp', 'card'],
  controls: { name: { type: 'text', value: 'Aksel Berg' } },
  height: 280,
};

export default function Demo({ name = 'Aksel Berg' }: { name?: string }) {
  return (
    <PunchClockIn
      name={name}
      defaultPunches={[
        { kind: 'in', time: '07:58' },
        { kind: 'out', time: '12:01' },
      ]}
    />
  );
}
