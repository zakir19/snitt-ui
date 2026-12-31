import { useEffect, useState } from 'react';
import type { PieceMeta } from '../kit/meta.ts';
import { ChasingMercury } from './chasing-mercury.tsx';

export const meta: PieceMeta = {
  title: 'Chasing mercury',
  summary: 'The clip that marks your target jumps at once, and the mercury for the real room creeps after it until they touch.',
  play: 'drag',
  mood: 'quiet',
  tags: ['slider', 'thermostat', 'temperature', 'mercury', 'progress'],
  controls: { label: { type: 'text', value: 'Drying room' } },
  height: 220,
};

export default function Demo({ label = 'Drying room' }: { label?: string }) {
  const [goal, setGoal] = useState(21);
  const [room, setRoom] = useState(16.5);

  // Stands in for a sensor: the room gains or loses a little every half second.
  useEffect(() => {
    if (room === goal) return;
    const next = setTimeout(() => setRoom(Math.abs(goal - room) <= 0.3 ? goal : room + Math.sign(goal - room) * 0.3), 500);
    return () => clearTimeout(next);
  }, [goal, room]);

  return <ChasingMercury label={label} current={room} defaultValue={21} onValueChange={setGoal} />;
}
