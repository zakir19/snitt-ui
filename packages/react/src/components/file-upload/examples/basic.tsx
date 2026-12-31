'use client';

import { FileUploader, type FileUploadTools } from '@snitt-ui/react/file-upload';

/** Stands in for your request. Use `XMLHttpRequest` or your storage client to report real progress. */
function send(file: File, { signal, onProgress }: FileUploadTools) {
  return new Promise<void>((resolve, reject) => {
    let done = 0;
    const timer = setInterval(() => {
      done += Math.min(0.2, 200_000 / Math.max(file.size, 1));
      onProgress(done);
      if (done < 1) return;
      clearInterval(timer);
      resolve();
    }, 250);
    signal.addEventListener('abort', () => {
      clearInterval(timer);
      reject(new Error('Stopped.'));
    });
  });
}

export default function BasicFileUpload() {
  return (
    <div className="w-full max-w-sm">
      <FileUploader
        aria-label="Product photos"
        multiple
        accept="image/png,image/jpeg"
        maxSize={5_000_000}
        maxFiles={6}
        upload={send}
        hint="PNG or JPG, up to 5 MB each"
      />
    </div>
  );
}
