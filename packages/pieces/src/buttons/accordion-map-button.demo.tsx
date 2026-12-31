import type { PieceMeta } from '../kit/meta.ts';
import { AccordionMapButton } from './accordion-map-button.tsx';

export const meta: PieceMeta = {
  title: 'Accordion map button',
  summary: 'A folded map at the end of the button opens crease by crease into the delivery day when you point at it, and folds up again in reverse.',
  play: 'hover',
  mood: 'quiet',
  tags: ['button', 'hover', 'fold', 'delivery', 'price'],
  controls: { label: { type: 'text', value: 'Order jacket' }, detail: { type: 'text', value: 'Thu 14 Jan' } },
  height: 200,
};

export default function Demo({ label = 'Order jacket', detail = 'Thu 14 Jan' }: { label?: string; detail?: string }) {
  return <AccordionMapButton detail={detail}>{label}</AccordionMapButton>;
}
