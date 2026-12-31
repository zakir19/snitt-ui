import { useEffect, useState } from 'react';
import type { PieceMeta } from '../kit/meta.ts';
import { CrystalDownload } from './crystal-download.tsx';

export const meta: PieceMeta = {
  title: 'Crystal download',
  summary: 'Pointed crystals grow in from the edges as the file arrives, the last one closes the centre and a glint runs across the face.',
  play: 'click',
  mood: 'loud',
  tags: ['button', 'download', 'progress', 'crystal', 'quartz'],
  controls: { label: { type: 'text', value: 'Winter catalogue' } },
  height: 220,
};

export default function Demo({ label = 'Winter catalogue' }: { label?: string }) {
  const [step, setStep] = useState(-1);
  const status = step < 0 ? 'idle' : step < 20 ? 'loading' : 'done';

  // A pretend download of two seconds.
  useEffect(() => {
    if (step < 0 || step >= 20) return;
    const timer = setTimeout(() => setStep(step + 1), 100);
    return () => clearTimeout(timer);
  }, [step]);

  return (
    <CrystalDownload detail="PDF, 4.2 MB" status={status} progress={Math.max(0, step) / 20} onClick={() => setStep(status === 'idle' ? 0 : -1)}>
      {label}
    </CrystalDownload>
  );
}
