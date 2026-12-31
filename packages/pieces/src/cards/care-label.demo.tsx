import type { PieceMeta } from '../kit/meta.ts';
import { CareLabel } from './care-label.tsx';

export const meta: PieceMeta = {
  title: 'Care label',
  summary: 'Drag the woven label out of a card’s side seam and its folded leaves drop open one at a time with fabric, size and washing notes.',
  play: 'drag',
  mood: 'quiet',
  tags: ['card', 'product', 'drag', 'textile', 'details'],
  controls: { brand: { type: 'text', value: 'N&C' } },
  height: 320,
};

/** Machine wash, no bleach, cool iron, no tumble dryer, drawn the way a label weaves them. */
function CareSymbols() {
  return (
    <svg role="img" aria-label="No bleach, cool iron, no tumble dryer" viewBox="0 0 80 18" width="80" height="18" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" strokeLinecap="round">
      <path d="M2 5l2 11h10l2-11M2 8q2.3 2 4.6 0t4.7 0 4.7 0M24 16l7-13 7 13ZM26 5l10 11M36 5 26 16M44 15h15V9c0-4-9-5-12-1h9M46 15q0-6 6-6h7M65 3h13v13H65ZM66 4l11 11M77 4 66 15" />
      <circle cx="52" cy="12" r=".6" />
      <circle cx="71.5" cy="9.5" r="4" />
    </svg>
  );
}

export default function Demo({ brand = 'N&C' }: { brand?: string }) {
  return (
    <CareLabel
      brand={brand}
      notes={[
        { title: 'Fabric', text: 'Recycled nylon shell' },
        { title: 'Size M', text: 'Chest 104 cm' },
        { title: 'Wash at 30°', text: <CareSymbols /> },
      ]}
    >
      <div className="sp-care-label-art">
        <svg viewBox="0 0 120 120" aria-hidden="true" fill="var(--sp-card)" stroke="var(--sp-ink)" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round">
          <path d="M45 22 27 31 14 82l15 4 7-30v50h48V56l7 30 15-4-13-51-18-9c-2 9-28 9-30 0Z" />
          <path d="M45 22c0-13 30-13 30 0M60 31v75M42 82h11M67 82h11M36 98h48" fill="none" />
          <circle cx="60" cy="44" r="2.5" fill="var(--sp-tone)" stroke="none" />
        </svg>
      </div>
      <div className="sp-care-label-text">
        <strong>Fjäll shell jacket</strong>
        <span>€289, moss grey</span>
      </div>
    </CareLabel>
  );
}
