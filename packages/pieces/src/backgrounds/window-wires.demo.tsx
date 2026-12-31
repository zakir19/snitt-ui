import type { PieceMeta } from '../kit/meta.ts';
import { Scroller } from '../kit/scroller.tsx';
import { WindowWires } from './window-wires.tsx';

export const meta: PieceMeta = {
  title: 'Window wires',
  summary: 'Scroll and you ride a train, with wires that swoop down and get flicked up again by each passing pole, faster the faster you go.',
  play: 'scroll',
  mood: 'quiet',
  tags: ['background', 'scroll', 'train', 'wires', 'journey'],
  controls: { sag: { type: 'range', min: 10, max: 90, step: 2, value: 46 } },
  height: 360,
  bleed: true,
};

const stops = [
  ['07:12', 'Stockholm C', 'Jonas boards with the new shell jackets.'],
  ['10:40', 'Sundsvall', 'Twelve minutes, coffee on the platform.'],
  ['14:05', 'Umeå', 'The fleece samples come aboard.'],
  ['19:30', 'Kiruna', 'Snow. The shop opens at nine.'],
];

export default function Demo({ sag = 46 }: { sag?: number }) {
  return (
    <Scroller label="The night train north" height={360} style={{ borderRadius: 0 }}>
      <WindowWires view={360} sag={sag}>
        <div style={{ paddingTop: 250, paddingBottom: 40, display: 'grid', gap: 210, justifyItems: 'center' }}>
          {stops.map(([time, place, note]) => (
            <div key={place} style={{ width: 'min(100% - 32px, 320px)', padding: '14px 18px', borderRadius: 14, background: 'var(--sp-card)' }}>
              <p style={{ display: 'flex', justifyContent: 'space-between', margin: 0, fontWeight: 700 }}>
                <span>{place}</span>
                <span>{time}</span>
              </p>
              <p style={{ margin: '4px 0 0', color: 'var(--sp-quiet)', fontSize: 14 }}>{note}</p>
            </div>
          ))}
        </div>
      </WindowWires>
    </Scroller>
  );
}
