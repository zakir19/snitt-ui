import { useEffect, useState } from 'react';
import { AttachmentFile, AttachmentGroup } from '@snitt-ui/react/attachment';

export default function AttachmentUpload() {
  const [sent, setSent] = useState(20);
  const [failed, setFailed] = useState(true);

  useEffect(() => {
    if (sent >= 100) return;
    const timer = setTimeout(() => setSent((value) => Math.min(100, value + 8)), 300);
    return () => clearTimeout(timer);
  }, [sent]);

  return (
    <AttachmentGroup>
      <AttachmentFile
        name="Delivery note.pdf"
        size={2_300_000}
        mediaType="application/pdf"
        state={sent < 100 ? 'uploading' : 'done'}
        progress={sent}
        onRemove={() => {}}
      />
      <AttachmentFile
        name="Returns.xlsx"
        size={640_000}
        state={failed ? 'error' : 'processing'}
        error="The connection dropped."
        onRetry={() => setFailed(false)}
        onRemove={() => {}}
      />
    </AttachmentGroup>
  );
}
