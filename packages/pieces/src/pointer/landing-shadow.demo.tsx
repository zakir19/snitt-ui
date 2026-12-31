import type { PieceMeta } from '../kit/meta.ts';
import { LandingShadow } from './landing-shadow.tsx';

export const meta: PieceMeta = {
  title: 'Landing shadow',
  summary: 'A dragged card casts its shadow on the place it will drop into. The shadow is wide and soft while you are far and tightens to a crisp outline as you come down.',
  play: 'drag',
  mood: 'quiet',
  film: ['pull:120,-46', 'wait:200', 'pull:210,-8', 'wait:200', 'up'],
  tags: ['drag and drop', 'board', 'kanban', 'shadow', 'card'],
  height: 290,
};

export default function Demo() {
  return (
    <LandingShadow label="Move order 1062" slots={['To pack', 'Packed', 'Sent']}>
      <strong>Noor Haddad</strong>
      <span>Kvist day pack</span>
    </LandingShadow>
  );
}
