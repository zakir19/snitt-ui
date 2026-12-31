'use client';

import { Button } from '@snitt-ui/react/button';
import { FileUpload, FileUploadList, FileUploadTrigger, type FileUploadTools } from '@snitt-ui/react/file-upload';
import { useState } from 'react';

/** Stands in for your request. */
function send(_: File, { signal, onProgress }: FileUploadTools) {
  return new Promise<void>((resolve, reject) => {
    let done = 0;
    const timer = setInterval(() => {
      done += 0.25;
      onProgress(done);
      if (done < 1) return;
      clearInterval(timer);
      resolve();
    }, 300);
    signal.addEventListener('abort', () => {
      clearInterval(timer);
      reject(new Error('Stopped.'));
    });
  });
}

export default function ControlledFileUpload() {
  const [files, setFiles] = useState<File[]>([]);
  return (
    <FileUpload aria-label="Order documents" multiple value={files} onValueChange={setFiles} upload={send} className="max-w-sm">
      <div className="flex flex-wrap gap-2">
        <FileUploadTrigger />
        <Button
          variant="ghost"
          size="sm"
          onClick={() =>
            setFiles((current) => [
              ...current,
              new File(['Order summary'], `order-${1042 + current.length}-summary.pdf`, { type: 'application/pdf' }),
            ])
          }
        >
          Attach order summary
        </Button>
      </div>
      <FileUploadList />
    </FileUpload>
  );
}
