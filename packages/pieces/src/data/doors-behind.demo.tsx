import type { PieceMeta } from '../kit/meta.ts';
import { DoorsBehind } from './doors-behind.tsx';

export const meta: PieceMeta = {
  title: 'Doors behind doors',
  summary: 'Each real gain in password strength swings another barred door shut behind the last one, and deleting opens them from the back.',
  play: 'type',
  mood: 'loud',
  tags: ['password', 'strength', 'meter', 'vault', 'form'],
  controls: { label: { type: 'text', value: 'New password' } },
  height: 480,
};

export default function Demo({ label = 'New password' }: { label?: string }) {
  return <DoorsBehind label={label} />;
}
