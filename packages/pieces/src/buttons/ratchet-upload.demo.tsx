import { useEffect, useState } from 'react';
import type { PieceMeta } from '../kit/meta.ts';
import { RatchetUpload } from './ratchet-upload.tsx';

export const meta: PieceMeta = {
  title: 'Ratchet upload',
  summary: 'A toothed wheel winds the file in tooth by tooth, and when the connection drops a pawl holds it there so a retry carries on.',
  play: 'click',
  mood: 'quiet',
  tags: ['upload', 'progress', 'retry', 'gear', 'button'],
  controls: { file: { type: 'text', value: 'parka-pattern.pdf' } },
  height: 200,
};

export default function Demo({ file = 'parka-pattern.pdf' }: { file?: string }) {
  const [upload, setUpload] = useState({ status: 'idle' as 'idle' | 'sending' | 'failed' | 'done', sent: 0, dropped: false });
  const { status, sent } = upload;

  // A pretend line that drops once, a little over halfway.
  useEffect(() => {
    if (status !== 'sending') return;
    const timer = setTimeout(() => {
      setUpload((old) => {
        const next = Math.min(24, old.sent + 1);
        if (next === 14 && !old.dropped) return { status: 'failed', sent: next, dropped: true };
        return { ...old, sent: next, status: next === 24 ? 'done' : 'sending' };
      });
    }, 110);
    return () => clearTimeout(timer);
  }, [status, sent]);

  return (
    <RatchetUpload
      file={file}
      status={status}
      progress={sent / 24}
      onClick={() => {
        if (status === 'done') setUpload({ status: 'idle', sent: 0, dropped: false });
        else if (status !== 'sending') setUpload({ ...upload, status: 'sending' });
      }}
    />
  );
}
