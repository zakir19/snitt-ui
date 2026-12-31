import type { PieceMeta } from '../kit/meta.ts';
import { DoorFrame } from './door-frame.tsx';

export const meta: PieceMeta = {
  title: 'Door frame',
  summary: 'Records are pencilled up a door frame with their dates, a new one draws itself higher, and the space below it shows how much it grew.',
  play: 'click',
  mood: 'quiet',
  tags: ['chart', 'records', 'milestones', 'growth', 'pencil'],
  height: 430,
};

const records = [
  { value: 118, date: '12 Feb 2022' },
  { value: 196, date: '25 Nov 2022' },
  { value: 241, date: '24 Nov 2023' },
  { value: 352, date: '29 Nov 2024' },
  { value: 428, date: '28 Nov 2025' },
  { value: 531, date: '27 Nov 2026' },
];

export default function Demo() {
  return (
    <div style={{ width: '100%', maxWidth: 380 }}>
      <DoorFrame label="Most orders in one day" records={records} ahead={1} unit="orders" />
    </div>
  );
}
