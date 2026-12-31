import type { PieceMeta } from '../kit/meta.ts';
import { DynamoWheelSwitch } from './dynamo-wheel-switch.tsx';

export const meta: PieceMeta = {
  title: 'Dynamo wheel switch',
  summary: 'A dynamo tips against a spinning bicycle tyre, its roller picks up speed, and the headlamp flickers once and holds.',
  play: 'click',
  mood: 'loud',
  tags: ['switch', 'toggle', 'bicycle', 'lamp', 'dynamo'],
  controls: { label: { type: 'text', value: 'Front light' } },
  height: 300,
};

export default function Demo({ label = 'Front light' }: { label?: string }) {
  return <DynamoWheelSwitch>{label}</DynamoWheelSwitch>;
}
