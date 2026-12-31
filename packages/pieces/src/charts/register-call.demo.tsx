import type { PieceMeta } from '../kit/meta.ts';
import { RegisterCall } from './register-call.tsx';

export const meta: PieceMeta = {
  title: 'Register call',
  summary: 'Drag an upright rule across the shifts of one day, and each shift it touches calls its name into a register with a head count.',
  play: 'drag',
  mood: 'quiet',
  tags: ['chart', 'schedule', 'gantt', 'shifts', 'drag'],
  height: 390,
};

const shifts = [
  { name: 'Maja', from: '07:00', to: '14:00' },
  { name: 'Aksel', from: '08:00', to: '16:00' },
  { name: 'Ingrid', from: '09:00', to: '13:00' },
  { name: 'Noor', from: '10:30', to: '18:00' },
  { name: 'Elias', from: '12:00', to: '17:00' },
  { name: 'Jonas', from: '13:00', to: '20:00' },
  { name: 'Sara', from: '15:00', to: '20:00' },
];

export default function Demo() {
  return (
    <div style={{ width: '100%', maxWidth: 480 }}>
      <RegisterCall label="Shop shifts on Friday 5 June" shifts={shifts} />
    </div>
  );
}
