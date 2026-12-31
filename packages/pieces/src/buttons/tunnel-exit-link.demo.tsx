import type { PieceMeta } from '../kit/meta.ts';
import { TunnelExitLink } from './tunnel-exit-link.tsx';

export const meta: PieceMeta = {
  title: 'Tunnel exit link',
  summary: 'The arrow after an outbound link drives into a tunnel mouth and comes out of a second one beyond, heading off the page.',
  play: 'hover',
  mood: 'quiet',
  tags: ['link', 'external', 'arrow', 'tunnel', 'hover'],
  controls: { label: { type: 'text', value: 'Care guide' } },
  height: 200,
};

export default function Demo({ label = 'Care guide' }: { label?: string }) {
  return (
    <p style={{ fontSize: 22, margin: 0, whiteSpace: 'nowrap' }}>
      <TunnelExitLink href="#care" rel="noreferrer">
        {label}
      </TunnelExitLink>
    </p>
  );
}
