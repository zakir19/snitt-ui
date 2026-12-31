import type { PieceMeta } from '../kit/meta.ts';
import { NoonShadow } from './noon-shadow.tsx';

export const meta: PieceMeta = {
  title: 'Noon shadow',
  summary: 'Long shadows lie on the ground, and as a sun climbs they swing and shorten while the letters stand up out of them.',
  play: 'load',
  mood: 'loud',
  tags: ['heading', 'shadow', 'sun', 'reveal', 'sundial'],
  controls: {
    text: { type: 'text', value: 'Solstice' },
    duration: { type: 'range', min: 1400, max: 5000, step: 200, value: 2600 },
  },
  height: 300,
};

export default function Demo({ text = 'Solstice', duration = 2600 }: { text?: string; duration?: number }) {
  return (
    <h2 style={{ fontSize: 'clamp(52px, 17vw, 76px)', fontWeight: 800, letterSpacing: '-0.01em', margin: 0, width: '100%', maxWidth: 460 }}>
      <NoonShadow key={text + duration} duration={duration}>
        {text}
      </NoonShadow>
    </h2>
  );
}
