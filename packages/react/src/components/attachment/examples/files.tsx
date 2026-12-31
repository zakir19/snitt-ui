import { useState } from 'react';
import { AttachmentFile, AttachmentGroup } from '@snitt-ui/react/attachment';
import { Button } from '@snitt-ui/react/button';

const all = [
  { name: 'Invoice 2041.pdf', size: 84_000, mediaType: 'application/pdf' },
  { name: 'Stock count November, both warehouses.csv', size: 1_240_000, mediaType: 'text/csv' },
  { name: 'Lookbook photos.zip', size: 48_500_000, mediaType: 'application/zip' },
];

export default function AttachmentFiles() {
  const [files, setFiles] = useState(all);

  return (
    <div className="grid justify-items-start gap-3">
      <AttachmentGroup>
        {files.map((file) => (
          <AttachmentFile key={file.name} {...file} onRemove={() => setFiles(files.filter((other) => other !== file))} />
        ))}
      </AttachmentGroup>
      <Button variant="ghost" size="sm" disabled={files.length === all.length} focusableWhenDisabled onClick={() => setFiles(all)}>
        Put them back
      </Button>
    </div>
  );
}
