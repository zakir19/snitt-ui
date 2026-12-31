import type { PieceMeta } from '../kit/meta.ts';
import { SequinDraw } from './sequin-draw.tsx';

export const meta: PieceMeta = {
  title: 'Sequin draw',
  summary: 'A word sewn in two-sided sequins flips to colour where you stroke it one way, and lies dark again when you stroke back.',
  play: 'pointer',
  mood: 'loud',
  tags: ['heading', 'sequins', 'draw', 'pointer', 'textile'],
  controls: {
    text: { type: 'text', value: 'GLOW' },
    grain: { type: 'range', min: 5, max: 12, step: 1, value: 7 },
  },
  height: 260,
};

export default function Demo({ text = 'GLOW', grain = 7 }: { text?: string; grain?: number }) {
  return (
    <h2 style={{ fontSize: 'clamp(100px, 32vw, 150px)', fontWeight: 900, margin: 0, width: '100%', maxWidth: 480 }}>
      <SequinDraw grain={grain}>{text}</SequinDraw>
    </h2>
  );
}
