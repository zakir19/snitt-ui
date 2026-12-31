import type { PieceMeta } from '../kit/meta.ts';
import { BastedPlan } from './basted-plan.tsx';

export const meta: PieceMeta = {
  title: 'Basted plan',
  summary: 'The plan is tacked on in loose stitches, and each day that arrives pulls its stitch tight or leaves it hanging where the plan was missed.',
  play: 'loop',
  mood: 'quiet',
  tags: ['chart', 'plan', 'actual', 'target', 'sewing'],
  height: 360,
};

const plan = [12, 14, 14, 16, 10, 8, 14, 16, 18];
const made = [13, 15, 8, 18, 11, 3, 15, 10, 19];
const days = plan.map((value, index) => ({ name: `${index + 7} Dec`, plan: value, actual: made[index] ?? 0 }));

export default function Demo() {
  return (
    <div style={{ width: '100%', maxWidth: 560 }}>
      <BastedPlan label="Jackets repaired per day against the plan" days={days} unit="repairs" />
    </div>
  );
}
